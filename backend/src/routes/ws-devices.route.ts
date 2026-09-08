import express, { Request, Response } from 'express';
import { DeviceWebSocketService } from '../services/device-websocket.service';

export const wsDevicesRouter = express.Router();

// List all connected devices
wsDevicesRouter.get('/list', (_req: Request, res: Response): void => {
    const wsService = DeviceWebSocketService.getInstance();
    res.json({ devices: wsService.getAllDevices() });
});

// Get specific device status
wsDevicesRouter.get('/:deviceId', (req: Request, res: Response): void => {
    const deviceId = req.params.deviceId as string;
    const wsService = DeviceWebSocketService.getInstance();
    const device = wsService.getDevice(deviceId);

    if (!device) {
        res.json({ device: { deviceId, isOnline: false, channels: {} } });
        return;
    }

    res.json({ device });
});

// Control device channel (ON/OFF)
wsDevicesRouter.post('/control', (req: Request, res: Response): void => {
    const { deviceId, channel, state } = req.body;

    if (!deviceId || !channel || state === undefined) {
        res.status(400).json({ message: 'deviceId, channel, and state are required' });
        return;
    }

    const wsService = DeviceWebSocketService.getInstance();
    const success = wsService.sendControl(deviceId, channel, !!state);

    if (!success) {
        res.status(503).json({ message: `Device ${deviceId} is currently OFFLINE or unreachable` });
        return;
    }

    res.json({ message: 'Command sent successfully', deviceId, channel, state });
});

// Set timer on device channel
wsDevicesRouter.post('/timer', (req: Request, res: Response): void => {
    const { deviceId, channel, minutes } = req.body;

    if (!deviceId || !channel || !minutes) {
        res.status(400).json({ message: 'deviceId, channel, and minutes are required' });
        return;
    }

    const wsService = DeviceWebSocketService.getInstance();
    const success = wsService.sendTimer(deviceId, channel, Number(minutes));

    if (!success) {
        res.status(503).json({ message: `Device ${deviceId} is currently OFFLINE or unreachable` });
        return;
    }

    res.json({ message: 'Timer set successfully', deviceId, channel, minutes });
});

// Cancel timer on device channel
wsDevicesRouter.post('/timer/cancel', (req: Request, res: Response): void => {
    const { deviceId, channel } = req.body;

    if (!deviceId || !channel) {
        res.status(400).json({ message: 'deviceId and channel are required' });
        return;
    }

    const wsService = DeviceWebSocketService.getInstance();
    const success = wsService.cancelTimer(deviceId, channel);

    if (!success) {
        res.status(503).json({ message: `Device ${deviceId} is currently OFFLINE or unreachable` });
        return;
    }

    res.json({ message: 'Timer canceled successfully', deviceId, channel });
});

// Set schedule on device channel (Time range: e.g. 08:00 - 18:00)
wsDevicesRouter.post('/schedule', (req: Request, res: Response): void => {
    const { deviceId, channel, startTime, endTime } = req.body;

    if (!deviceId || !channel || !startTime || !endTime) {
        res.status(400).json({ message: 'deviceId, channel, startTime, and endTime are required' });
        return;
    }

    const wsService = DeviceWebSocketService.getInstance();
    wsService.setSchedule(deviceId, channel, startTime, endTime);

    res.json({ message: 'Schedule set successfully', deviceId, channel, startTime, endTime });
});

// Cancel schedule on device channel
wsDevicesRouter.delete('/schedule', (req: Request, res: Response): void => {
    const { deviceId, channel } = req.body;

    if (!deviceId || !channel) {
        res.status(400).json({ message: 'deviceId and channel are required' });
        return;
    }

    const wsService = DeviceWebSocketService.getInstance();
    wsService.cancelSchedule(deviceId, channel);

    res.json({ message: 'Schedule canceled successfully', deviceId, channel });
});

