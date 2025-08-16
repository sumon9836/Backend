import { io } from './index.js';
export function ioEmit(botId: string, payload: any) {
  io.to(`bot:${botId}`).emit('status', payload);
}
import { io } from './index.js';

export function ioEmit(botId: string, data: any) {
  io.to(`bot:${botId}`).emit('bot-update', data);
}
