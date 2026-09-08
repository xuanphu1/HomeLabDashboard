import express, { Request, Response } from 'express';
import axios from 'axios';

export const httpControlRouter = express.Router();

// Fetch status via GET
httpControlRouter.post('/fetch', async (req: Request, res: Response): Promise<void> => {
    try {
        const { apiUrl, apiToken } = req.body;

        if (!apiUrl) {
            res.status(400).json({ message: 'API URL is required' });
            return;
        }

        const headers: Record<string, string> = {};
        if (apiToken) {
            headers['Authorization'] = `Bearer ${apiToken}`;
        }

        const response = await axios.get(apiUrl, { headers, timeout: 10000 });
        
        res.json({ data: response.data });
    } catch (error: any) {
        console.error('[HttpControlProxy] Error fetching data:', error.message);
        res.status(500).json({ message: 'Failed to fetch data', error: error.message });
    }
});

// Execute action via POST
httpControlRouter.post('/execute', async (req: Request, res: Response): Promise<void> => {
    try {
        const { apiUrl, apiToken, payload } = req.body;

        if (!apiUrl) {
            res.status(400).json({ message: 'API URL is required' });
            return;
        }

        const headers: Record<string, string> = {
            'Content-Type': 'application/json'
        };
        
        if (apiToken) {
            headers['Authorization'] = `Bearer ${apiToken}`;
        }

        let parsedPayload = payload;
        if (typeof payload === 'string') {
            try {
                parsedPayload = JSON.parse(payload);
            } catch (e) {
                // If it can't be parsed as JSON, send it as is (might be raw string)
                parsedPayload = payload;
            }
        }

        const response = await axios.post(apiUrl, parsedPayload, { headers, timeout: 10000 });
        
        res.json({ data: response.data });
    } catch (error: any) {
        console.error('[HttpControlProxy] Error executing action:', error.message);
        res.status(500).json({ message: 'Failed to execute action', error: error.message });
    }
});
