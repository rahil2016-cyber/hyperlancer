const onlineUsers = new Map(); // userId -> socketId

export const registerSocketHandlers = (io) => {
  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    socket.on("setup", (userData) => {
      if (!userData?._id) return;
      const userId = String(userData._id);
      socket.join(userId);
      onlineUsers.set(userId, socket.id);
      io.emit("online_users", Array.from(onlineUsers.keys()));
      console.log(`User ${userId} setup complete`);
    });

    socket.on("join_chat", (room) => {
      if (room == null || room === "") return;
      socket.join(String(room));
      console.log(`User joined room: ${room}`);
    });

    socket.on("leave_chat", (room) => {
      if (room == null || room === "") return;
      socket.leave(String(room));
    });

    socket.on("typing", (room) => {
      if (room == null || room === "") return;
      socket.to(String(room)).emit("typing", { room: String(room) });
    });

    socket.on("stop_typing", (room) => {
      if (room == null || room === "") return;
      socket.to(String(room)).emit("stop_typing", { room: String(room) });
    });

    /** @deprecated Prefer server emit from REST sendMessage; kept for older clients */
    socket.on("new_message", (newMessageReceived) => {
      const chat = newMessageReceived?.conversation;
      if (!chat?.participants) {
        console.log("Chat participants not defined");
        return;
      }
      const senderId = String(newMessageReceived?.sender?._id ?? "");
      for (const p of chat.participants) {
        const pid =
          typeof p === "object" && p !== null ? String(p._id ?? "") : String(p ?? "");
        if (!pid || pid === senderId) continue;
        io.to(pid).emit("message_received", newMessageReceived);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");
      for (const [userId, socketId] of onlineUsers.entries()) {
        if (socketId === socket.id) {
          onlineUsers.delete(userId);
          break;
        }
      }
      io.emit("online_users", Array.from(onlineUsers.keys()));
    });
  });
};
