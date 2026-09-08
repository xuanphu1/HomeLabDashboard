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
    const { deviceId } = req.params;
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
