import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useAuthStore } from "../store/authStore";

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace("/api/v1", "")
  : "http://localhost:3000";

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!user?.id) return;

    // Connect to the Socket.io server
    socketRef.current = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    // Handle connection
    socketRef.current.on("connect", () => {
      console.log("Connected to socket server");
      // Join the user-specific room to receive targeted notifications
      socketRef.current?.emit("join", user.id);
    });

    socketRef.current.on("disconnect", () => {
      console.log("Disconnected from socket server");
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?.id]);

  return socketRef.current;
};
