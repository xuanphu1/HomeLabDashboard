import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

export interface DeviceChannelInfo {
    state: boolean;
    timerActive?: boolean;
    timerRemaining?: number;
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

    private constructor() {}

    public static getInstance(): DeviceWebSocketService {
        if (!DeviceWebSocketService.instance) {
            DeviceWebSocketService.instance = new DeviceWebSocketService();
        }
        return DeviceWebSocketService.instance;
    }

    public initialize(server: HttpServer): void {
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
                        const { channel, state, timerActive } = data;

                        if (deviceId && this.devices.has(deviceId)) {
                            const dev = this.devices.get(deviceId)!;
                            dev.info.lastSeen = new Date();
                            if (channel) {
                                if (!dev.info.channels[channel]) {
                                    dev.info.channels[channel] = { state: false };
                                }
                                if (state !== undefined) dev.info.channels[channel].state = !!state;
                                if (timerActive !== undefined) dev.info.channels[channel].timerActive = !!timerActive;
                            }

                            // Broadcast update to dashboards
                            this.broadcastToDashboards({
                                type: 'device_state_updated',
                                deviceId,
                                channel,
                                state: dev.info.channels[channel]?.state,
                                timerActive: dev.info.channels[channel]?.timerActive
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

        if (dev.info.channels[channel]) {
            dev.info.channels[channel].timerActive = true;
        }

        this.broadcastToDashboards({
            type: 'device_state_updated',
            deviceId,
            channel,
            timerActive: true
        });

        return true;
    }
}
