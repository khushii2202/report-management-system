import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import config from "../config/db";

let io: Server | null = null;

export function initSocketServer(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: config.clientUrl,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.on("connection", (socket: Socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Clients will emit "join" with their userId to receive targeted notifications
    socket.on("join", (userId: string) => {
      socket.join(`user:${userId}`);
      console.log(`Socket ${socket.id} joined room user:${userId}`);
    });

    // Worker will emit this to relay to the specific user's room
    socket.on("worker:fileProcessed", (data) => {
      console.log(`Relaying file processed event for user ${data.userId}`);
      io?.to(`user:${data.userId}`).emit("file:statusChanged", data);
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function getIO(): Server {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
}

export default initSocketServer;
