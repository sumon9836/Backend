
import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import botsRouter from './routes/bots.js';
import pairRouter from './routes/pair.js';
import { jwtVerify } from './auth.js';
import { validateEnvironmentVars } from './utils/validation.js';

// Validate environment variables
const envValidation = validateEnvironmentVars();
if (!envValidation.isValid) {
  console.error('Missing required environment variables:', envValidation.missing.join(', '));
  process.exit(1);
}

const app = express();

// Security and parsing middleware
app.use(cors({ 
  origin: process.env.ORIGIN?.split(',') || true, 
  credentials: true 
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (_, res) => {
  res.json({ 
    ok: true, 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes with authentication
app.use('/api', jwtVerify);
app.use('/api/bots', botsRouter);
app.use('/api/pair', pairRouter);

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    ok: false,
    error: 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    ok: false,
    error: 'Endpoint not found'
  });
});

const server = http.createServer(app);
export const io = new Server(server, {
  cors: { 
    origin: process.env.ORIGIN?.split(',') || true, 
    credentials: true 
  },
  pingTimeout: 60000,
  pingInterval: 25000
});

io.on('connection', socket => {
  console.log('Client connected:', socket.id);
  
  socket.on('join', (roomId: string) => {
    if (typeof roomId === 'string' && roomId.length > 0) {
      socket.join(`bot:${roomId}`);
      console.log(`Socket ${socket.id} joined room: bot:${roomId}`);
    }
  });
  
  socket.on('disconnect', (reason) => {
    console.log('Client disconnected:', socket.id, 'reason:', reason);
  });
  
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

const port = process.env.PORT || 3000;
server.listen(port, '0.0.0.0', () => {
  console.log(`🚀 API listening on port ${port}`);
  console.log(`📱 WebSocket server ready`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Queue workers would be started here if needed
console.log('Server started successfully');
