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
    try { const { id, version, exp } = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET); const user = await User.findById(id); if (!user || user.isBanned || !user.isActive || (version||0)!==(user.tokenVersion||0)) throw new Error(); socket.data.userId = String(user._id); socket.data.expiresAt=exp*1000; next(); } catch { next(new Error('Unauthorized')); }
  });
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);
    socket.join(`user-${socket.data.userId}`);
    const expiry=setTimeout(()=>socket.disconnect(true),Math.min(2147483647,Math.max(0,socket.data.expiresAt-Date.now())));
    socket.once('disconnect',()=>clearTimeout(expiry));
    socket.on('disconnect', () => console.log(`❌ Disconnected: ${socket.id}`));
  });

  return io;
};

export const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};