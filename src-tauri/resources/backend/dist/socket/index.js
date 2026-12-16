"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.broadcastNotification = exports.initSocket = void 0;
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = require("jsonwebtoken");
let io;
const initSocket = (server) => {
    io = new socket_io_1.Server(server, {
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
            const decoded = (0, jsonwebtoken_1.verify)(token, process.env.JWT_SECRET);
            socket.data.user = decoded;
            next();
        }
        catch (err) {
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
exports.initSocket = initSocket;
const broadcastNotification = (notification) => {
    if (io) {
        io.emit('new_notification', notification);
        console.log(`📨 Notificación emitida en tiempo real`);
    }
};
exports.broadcastNotification = broadcastNotification;
