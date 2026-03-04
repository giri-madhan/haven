import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';

export const setupSocket = (server: HttpServer) => {
    const io = new Server(server, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:3000',
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    io.on('connection', (socket: Socket) => {
        console.log(`[Socket] Client connected: ${socket.id}`);

        // Join room based on role or specific visit if needed
        socket.on('join_role_room', (role: string) => {
            socket.join(`role_${role}`);
            console.log(`[Socket] ${socket.id} joined room role_${role}`);
        });

        socket.on('disconnect', () => {
            console.log(`[Socket] Client disconnected: ${socket.id}`);
        });
    });

    // Attach io instance to global object to be accessible in routes later
    (global as any).io = io;

    return io;
};
