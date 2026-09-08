import express, { Request, Response } from 'express';
import axios from 'axios';
// import { authenticateToken } from '../middleware/auth.middleware';

export const powerRouter = express.Router();

powerRouter.post('/fetch', async (req: Request, res: Response): Promise<void> => {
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
        console.error('[PowerProxy] Error fetching power data:', error.message);
        if (error.response) {
            console.error('[PowerProxy] Error response:', error.response.status, error.response.data);
        }
        res.status(500).json({ message: 'Failed to fetch power data', error: error.message });
    }
});
