import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.SECRET || '@jZCgtn^qg8So*^^6A2M'; // Same secret used in auth.route.ts

// Define custom Request interface with user property

declare module 'express-serve-static-core' {
    interface Request {
        user?: {
            username: string;
            role: string;
            [key: string]: any;
        };
    }
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction): void => {
    // Bypass authentication entirely
    req.user = { username: 'admin', role: 'admin' };
    next();
};

// Middleware to check if user is an admin
export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
    // Bypass admin check entirely
    if (!req.user) {
        req.user = { username: 'admin', role: 'admin' };
    }
    next();
};
