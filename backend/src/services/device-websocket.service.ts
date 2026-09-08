import fs from 'fs';
import path from 'path';
import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

export interface DeviceScheduleInfo {
    startTime: string; // "HH:mm" (e.g. "08:00")
    endTime: string;   // "HH:mm" (e.g. "18:00")
    active: boolean;
}

export interface DeviceChannelInfo {
    state: boolean;
    timerActive?: boolean;
    timerRemaining?: number;
    timerEndsAt?: number;
    schedule?: DeviceScheduleInfo;
}

export interface ConnectedDevice {
    deviceId: string;
    isOnline: boolean;
    ip?: string;
    lastSeen: Date;
    channels: Record<string, DeviceChannelInfo>;
}

export class DeviceWebSocketService {
    private static instance: DeviceWebSocketService;
    private wss: WebSocketServer | null = null;

    // deviceId -> { ws, info }
    private devices: Map<string, { ws: WebSocket; info: ConnectedDevice }> = new Map();

    // Sockets of browsers/dashboards listening for real-time updates
    private dashboardClients: Set<WebSocket> = new Set();

    // deviceId -> { [channelKey]: DeviceScheduleInfo }
    private savedSchedules: Record<string, Record<string, DeviceScheduleInfo>> = {};
    private scheduleCheckInterval: NodeJS.Timeout | null = null;
    private static readonly SCHEDULES_FILE = path.join(__dirname, '../config/device_schedules.json');

    private constructor() {}

    private loadSchedules(): void {
        try {
            const filePath = DeviceWebSocketService.SCHEDULES_FILE;
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            if (fs.existsSync(filePath)) {
                const data = fs.readFileSync(filePath, 'utf8');
                this.savedSchedules = JSON.parse(data);
                console.log('[Schedule] Loaded schedules from config:', Object.keys(this.savedSchedules));
            }
        } catch (e: any) {
            console.error('[Schedule] Failed to load schedules:', e.message);
        }
    }

    private saveSchedules(): void {
        try {
            const filePath = DeviceWebSocketService.SCHEDULES_FILE;
            const dir = path.dirname(filePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(filePath, JSON.stringify(this.savedSchedules, null, 2));
        } catch (e: any) {
            console.error('[Schedule] Failed to save schedules:', e.message);
        }
    }

    private checkSchedules(): void {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const currentHHmm = `${hours}:${minutes}`;

        Object.keys(this.savedSchedules).forEach(deviceId => {
            const devEntry = this.devices.get(deviceId);
            if (!devEntry || devEntry.ws.readyState !== WebSocket.OPEN) return;

            const devSchedules = this.savedSchedules[deviceId] || {};
            Object.keys(devSchedules).forEach(channelKey => {
                const sched = devSchedules[channelKey];
                if (!sched || !sched.active || !sched.startTime || !sched.endTime) return;

                const { startTime, endTime } = sched;
                let shouldBeOn = false;

                if (startTime <= endTime) {
                    shouldBeOn = currentHHmm >= startTime && currentHHmm < endTime;
                } else {
                    // Overnight range (e.g. 22:00 -> 06:00)
                    shouldBeOn = currentHHmm >= startTime || currentHHmm < endTime;
                }

                const currentChannel = devEntry.info.channels[channelKey];
                const currentState = currentChannel ? currentChannel.state : false;

                if (shouldBeOn && !currentState) {
                    console.log(`[Schedule] Auto-turning ON ${deviceId}/${channelKey} (Schedule: ${startTime}-${endTime}, Now: ${currentHHmm})`);
                    this.sendControl(deviceId, channelKey, true);
                } else if (!shouldBeOn && currentState) {
                    console.log(`[Schedule] Auto-turning OFF ${deviceId}/${channelKey} (Schedule: ${startTime}-${endTime}, Now: ${currentHHmm})`);
                    this.sendControl(deviceId, channelKey, false);
                }
            });
        });

        // Check expired timers and clean up
        const nowMs = Date.now();
        this.devices.forEach((devEntry, devId) => {
            Object.keys(devEntry.info.channels).forEach(channelKey => {
                const ch = devEntry.info.channels[channelKey];
                if (ch.timerActive && ch.timerEndsAt && nowMs >= ch.timerEndsAt) {
                    ch.timerActive = false;
                    ch.timerRemaining = 0;
                    delete ch.timerEndsAt;
                    this.broadcastToDashboards({
                        type: 'device_state_updated',
                        deviceId: devId,
                        channel: channelKey,
                        timerActive: false,
                        timerRemaining: 0,
                        timerEndsAt: null
                    });
                }
            });
        });
    }

    public static getInstance(): DeviceWebSocketService {
        if (!DeviceWebSocketService.instance) {
            DeviceWebSocketService.instance = new DeviceWebSocketService();
        }
        return DeviceWebSocketService.instance;
    }

    public initialize(server: HttpServer): void {
        this.loadSchedules();

        if (!this.scheduleCheckInterval) {
            this.scheduleCheckInterval = setInterval(() => {
                this.checkSchedules();
            }, 10000);
        }

        this.wss = new WebSocketServer({ server, path: '/ws/devices' });

        this.wss.on('connection', (ws: WebSocket, req) => {
            const clientIp = req.socket.remoteAddress || 'unknown';
            let clientType: 'device' | 'dashboard' | 'unknown' = 'unknown';
            let registeredDeviceId: string | null = null;

            console.log(`[WebSocket] New incoming connection from ${clientIp}`);

            ws.on('message', (message: Buffer | string) => {
                try {
                    const data = JSON.parse(message.toString());

                    // Handle dashboard subscription
                    if (data.type === 'dashboard_subscribe') {
                        clientType = 'dashboard';
                        this.dashboardClients.add(ws);
                        console.log(`[WebSocket] Dashboard client subscribed from ${clientIp}`);
                        // Send current devices snapshot to the dashboard
                        ws.send(JSON.stringify({
                            type: 'devices_snapshot',
                            devices: this.getAllDevices()
                        }));
                        return;
                    }

                    // Handle ESP32 device registration
                    if (data.type === 'register') {
                        const { deviceId, channels } = data;
                        if (!deviceId) {
                            ws.send(JSON.stringify({ type: 'error', message: 'deviceId is required' }));
                            return;
                        }

                        clientType = 'device';
                        registeredDeviceId = deviceId;

                        const channelMap: Record<string, DeviceChannelInfo> = {};
                        if (Array.isArray(channels)) {
                            channels.forEach((ch: any) => {
                                if (typeof ch === 'string') {
                                    channelMap[ch] = { state: false };
                                } else if (ch && ch.id) {
                                    channelMap[ch.id] = { 
                                        state: !!ch.state, 
                                        timerActive: !!ch.timerActive 
                                    };
                                }
                            });
                        } else if (typeof channels === 'object' && channels !== null) {
                            Object.keys(channels).forEach(key => {
                                const val = channels[key];
                                channelMap[key] = typeof val === 'boolean' 
                                    ? { state: val } 
                                    : { state: !!val?.state, timerActive: !!val?.timerActive };
                            });
                        }

                        // Attach any saved schedules for this device's channels
                        const devSavedSchedules = this.savedSchedules[deviceId] || {};
                        Object.keys(channelMap).forEach(key => {
                            if (devSavedSchedules[key]) {
                                channelMap[key].schedule = devSavedSchedules[key];
                            }
                        });

                        const devInfo: ConnectedDevice = {
                            deviceId,
                            isOnline: true,
                            ip: clientIp,
                            lastSeen: new Date(),
                            channels: channelMap
                        };

                        this.devices.set(deviceId, { ws, info: devInfo });
                        console.log(`[WebSocket] Device registered: "${deviceId}" (${clientIp}) with channels:`, Object.keys(channelMap));

                        // Confirm registration to device
                        ws.send(JSON.stringify({
                            type: 'register_ack',
                            status: 'success',
                            deviceId
                        }));

                        // Notify all dashboards of the online device
                        this.broadcastToDashboards({
                            type: 'device_status_change',
                            device: devInfo
                        });
                        return;
                    }

                    // Handle state update from ESP32
                    if (data.type === 'state_update') {
                        const deviceId = data.deviceId || registeredDeviceId;
                        const { channel, state, timerActive, timerRemaining, timerEndsAt } = data;

                        if (deviceId && this.devices.has(deviceId)) {
                            const dev = this.devices.get(deviceId)!;
                            dev.info.lastSeen = new Date();
                            if (channel) {
                                if (!dev.info.channels[channel]) {
                                    dev.info.channels[channel] = { state: false };
                                }
                                if (state !== undefined) dev.info.channels[channel].state = !!state;
                                if (timerActive !== undefined) dev.info.channels[channel].timerActive = !!timerActive;
                                
                                if (timerEndsAt !== undefined) {
                                    dev.info.channels[channel].timerEndsAt = timerEndsAt;
                                } else if (timerRemaining !== undefined && timerActive) {
                                    dev.info.channels[channel].timerEndsAt = Date.now() + Math.round(timerRemaining * 1000);
                                    dev.info.channels[channel].timerRemaining = timerRemaining;
                                } else if (timerActive === false || state === false) {
                                    delete dev.info.channels[channel].timerEndsAt;
                                    dev.info.channels[channel].timerRemaining = 0;
                                }
                            }

                            // Broadcast update to dashboards
                            this.broadcastToDashboards({
                                type: 'device_state_updated',
                                deviceId,
                                channel,
                                state: dev.info.channels[channel]?.state,
                                timerActive: dev.info.channels[channel]?.timerActive,
                                timerRemaining: dev.info.channels[channel]?.timerRemaining,
                                timerEndsAt: dev.info.channels[channel]?.timerEndsAt
                            });
                        }
                        return;
                    }

                    // Handle heartbeat ping
                    if (data.type === 'ping') {
                        if (registeredDeviceId && this.devices.has(registeredDeviceId)) {
                            this.devices.get(registeredDeviceId)!.info.lastSeen = new Date();
                        }
                        ws.send(JSON.stringify({ type: 'pong' }));
                        return;
                    }

                } catch (err: any) {
                    console.error('[WebSocket] Error processing message:', err.message);
                }
            });

            ws.on('close', () => {
                if (clientType === 'dashboard') {
                    this.dashboardClients.delete(ws);
                    console.log(`[WebSocket] Dashboard client disconnected (${clientIp})`);
                } else if (registeredDeviceId && this.devices.has(registeredDeviceId)) {
                    const dev = this.devices.get(registeredDeviceId)!;
                    dev.info.isOnline = false;
                    dev.info.lastSeen = new Date();
                    console.log(`[WebSocket] Device disconnected: "${registeredDeviceId}"`);

                    // Notify dashboards that device went offline
                    this.broadcastToDashboards({
                        type: 'device_status_change',
                        device: dev.info
                    });

                    this.devices.delete(registeredDeviceId);
                }
            });

            ws.on('error', (err) => {
                console.error(`[WebSocket] Error on socket (${clientIp}):`, err.message);
            });
        });

        console.log('[WebSocket] Device WebSocket server initialized on path /ws/devices');
    }

    public broadcastToDashboards(payload: any): void {
        const message = JSON.stringify(payload);
        this.dashboardClients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(message);
            }
        });
    }

    public getAllDevices(): ConnectedDevice[] {
        const result: ConnectedDevice[] = [];
        this.devices.forEach(({ info }) => {
            result.push(info);
        });
        return result;
    }

    public getDevice(deviceId: string): ConnectedDevice | null {
        return this.devices.get(deviceId)?.info || null;
    }

    public sendControl(deviceId: string, channel: string, state: boolean): boolean {
        const dev = this.devices.get(deviceId);
        if (!dev || dev.ws.readyState !== WebSocket.OPEN) {
            return false;
        }

        const message = JSON.stringify({
            type: 'control',
            channel,
            state
        });

        dev.ws.send(message);

        // Optimistically update local cache
        if (dev.info.channels[channel]) {
            dev.info.channels[channel].state = state;
        }

        // Notify dashboards
        this.broadcastToDashboards({
            type: 'device_state_updated',
            deviceId,
            channel,
            state
        });

        return true;
    }

    public sendTimer(deviceId: string, channel: string, minutes: number): boolean {
        const dev = this.devices.get(deviceId);
        if (!dev || dev.ws.readyState !== WebSocket.OPEN) {
            return false;
        }

        const message = JSON.stringify({
            type: 'timer',
            channel,
            minutes
        });

        dev.ws.send(message);

        const timerEndsAt = Date.now() + Math.round(minutes * 60 * 1000);
        const timerRemaining = Math.round(minutes * 60);

        if (dev.info.channels[channel]) {
            dev.info.channels[channel].timerActive = true;
            dev.info.channels[channel].timerEndsAt = timerEndsAt;
            dev.info.channels[channel].timerRemaining = timerRemaining;
            dev.info.channels[channel].state = true; // Timer turns channel ON
        }

        this.broadcastToDashboards({
            type: 'device_state_updated',
            deviceId,
            channel,
            state: true,
            timerActive: true,
            timerEndsAt,
            timerRemaining
        });

        return true;
    }

    public cancelTimer(deviceId: string, channel: string): boolean {
        const dev = this.devices.get(deviceId);
        if (!dev || dev.ws.readyState !== WebSocket.OPEN) {
            return false;
        }

        const message = JSON.stringify({
            type: 'cancel_timer',
            channel
        });

        dev.ws.send(message);

        if (dev.info.channels[channel]) {
            dev.info.channels[channel].timerActive = false;
            dev.info.channels[channel].timerRemaining = 0;
            delete dev.info.channels[channel].timerEndsAt;
        }

        this.broadcastToDashboards({
            type: 'device_state_updated',
            deviceId,
            channel,
            timerActive: false,
            timerRemaining: 0,
            timerEndsAt: null
        });

        return true;
    }

    public setSchedule(deviceId: string, channel: string, startTime: string, endTime: string): boolean {
        if (!this.savedSchedules[deviceId]) {
            this.savedSchedules[deviceId] = {};
        }

        const schedule: DeviceScheduleInfo = {
            startTime,
            endTime,
            active: true
        };

        this.savedSchedules[deviceId][channel] = schedule;
        this.saveSchedules();

        const dev = this.devices.get(deviceId);
        if (dev && dev.info.channels[channel]) {
            dev.info.channels[channel].schedule = schedule;
        }

        // Notify device via WS if it supports scheduling
        if (dev && dev.ws.readyState === WebSocket.OPEN) {
            dev.ws.send(JSON.stringify({
                type: 'schedule_set',
                channel,
                startTime,
                endTime
            }));
        }

        // Immediately evaluate schedule
        this.checkSchedules();

        // Broadcast to all dashboard clients
        this.broadcastToDashboards({
            type: 'device_schedule_updated',
            deviceId,
            channel,
            schedule
        });

        return true;
    }

    public cancelSchedule(deviceId: string, channel: string): boolean {
        if (this.savedSchedules[deviceId] && this.savedSchedules[deviceId][channel]) {
            delete this.savedSchedules[deviceId][channel];
            this.saveSchedules();
        }

        const dev = this.devices.get(deviceId);
        if (dev && dev.info.channels[channel]) {
            delete dev.info.channels[channel].schedule;
        }

        if (dev && dev.ws.readyState === WebSocket.OPEN) {
            dev.ws.send(JSON.stringify({
                type: 'schedule_cancel',
                channel
            }));
        }

        this.broadcastToDashboards({
            type: 'device_schedule_updated',
            deviceId,
            channel,
            schedule: null
        });

        return true;
    }
}
