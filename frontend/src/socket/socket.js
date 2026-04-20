import { io } from "socket.io-client";

const ENDPOINT = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket;

export const initiateSocketConnection = (userData) => {
  if (socket?.connected) {
    socket.emit("setup", { ...userData, _id: String(userData._id) });
    return socket;
  }
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = undefined;
  }

  const u = { ...userData, _id: String(userData._id) };
  socket = io(ENDPOINT, {
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionDelay: 800,
    reconnectionAttempts: 12
  });
  socket.on("connect", () => {
    socket.emit("setup", u);
  });
  if (socket.connected) {
    socket.emit("setup", u);
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = undefined;
  }
};

export const getSocket = () => socket;
