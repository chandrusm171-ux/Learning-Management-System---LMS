import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';
import { Server } from 'socket.io';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try { const { id } = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET); const user = await User.findById(id); if (!user || user.isBanned || !user.isActive) throw new Error(); socket.data.userId = String(user._id); next(); } catch { next(new Error('Unauthorized')); }
  });
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);
    socket.join(`user-${socket.data.userId}`);
    socket.on('disconnect', () => console.log(`❌ Disconnected: ${socket.id}`));
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};