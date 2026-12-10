import { Server as SocketServer } from 'socket.io';
import { Server } from 'http';
import { verify } from 'jsonwebtoken';

let io: SocketServer;

export const initSocket = (server: Server) => {
  io = new SocketServer(server, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error'));
    }
    
    try {
      const decoded = verify(token, process.env.JWT_SECRET!);
      socket.data.user = decoded;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log('🔌 Cliente conectado:', socket.id);
    
    const userId = socket.data.user?.id;
    if (userId) {
      socket.join(`user_${userId}`);
    }
    
    socket.on('disconnect', () => {
      console.log('🔌 Cliente desconectado:', socket.id);
    });
  });
  
  return io;
};

export const broadcastNotification = (notification: any) => {
  if (io) {
    io.emit('new_notification', notification);
    console.log(`📨 Notificación emitida en tiempo real`);
  }
};