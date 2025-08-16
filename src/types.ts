
import type { Request } from 'express';

export interface Bot {
  id: string;
  userId: string;
  name: string;
  status?: 'starting' | 'running' | 'stopped' | 'error';
  createdAt?: Date;
  updatedAt?: Date;
}

export interface User {
  id: string;
  email?: string;
}

export interface AuthenticatedRequest extends Request {
  user: User;
}

export interface QREvent {
  type: 'qr';
  qr: string;
}

export interface PairCodeEvent {
  type: 'pair_code';
  code: string;
}

export interface ReadyEvent {
  type: 'ready';
  result: {
    sessionId: string;
    megaLink?: string;
  };
}

export interface ClosedEvent {
  type: 'closed';
  code: number;
}

export type BotEvent = QREvent | PairCodeEvent | ReadyEvent | ClosedEvent;

export interface ApiResponse<T = any> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface StartBotJobData {
  botId: string;
}

export interface StopBotJobData {
  botId: string;
}
