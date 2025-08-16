
import type { Request, Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from './types.js';
import jwt from 'jsonwebtoken';

export function jwtVerify(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  
  // Development mode: accept any request if JWT_SECRET is missing
  if (!process.env.JWT_SECRET) {
    console.warn('JWT_SECRET not set - using development mode');
    (req as AuthenticatedRequest).user = { id: 'dev-user' };
    return next();
  }
  
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return res.status(401).json({ 
      ok: false, 
      error: 'Authorization token required' 
    });
  }
  
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET) as any;
    (req as AuthenticatedRequest).user = { 
      id: payload.sub || payload.id || payload.userId || 'user',
      email: payload.email 
    };
    return next();
  } catch (error) {
    console.error('JWT verification failed:', error);
    return res.status(401).json({ 
      ok: false, 
      error: 'Invalid or expired token' 
    });
  }
}

export function generateToken(userId: string, email?: string): string {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET not configured');
  }
  
  return jwt.sign(
    { sub: userId, email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}
