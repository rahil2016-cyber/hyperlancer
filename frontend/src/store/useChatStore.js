import { create } from 'zustand';
import api from '../services/api';
import { normalizeMessageShape } from '../utils/chatIdentity';

const useChatStore = create((set, get) => ({
  chats: [],
  selectedChat: null,
  messages: [],
  onlineUsers: [],
  loading: false,

  fetchChats: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get('/chat');
      set({ chats: data, loading: false });
    } catch (error) {
      set({ loading: false });
    }
  },

  setSelectedChat: (chat) => set({ selectedChat: chat }),

  fetchMessages: async (chatId) => {
    try {
      const { data } = await api.get(`/chat/${chatId}`);
      const list = Array.isArray(data) ? data.map(normalizeMessageShape) : [];
      set({ messages: list });
    } catch (error) {
      console.error("Error fetching messages", error);
    }
  },

  sendMessage: async (content, conversationId) => {
    try {
      const { data } = await api.post('/chat/message', { content, conversationId });
      const normalized = normalizeMessageShape(data);
      const cid = String(conversationId);
      set((state) => ({
        messages: [...state.messages, normalized],
        chats: state.chats.map((c) => (String(c._id) === cid ? { ...c, lastMessage: normalized } : c))
      }));
      return normalized;
    } catch (error) {
      console.error("Error sending message", error);
    }
  },

  addMessage: (message) => {
    const m = normalizeMessageShape(message);
    set((state) => {
      const convId =
        m?.conversation && typeof m.conversation === "object"
          ? m.conversation._id
          : m?.conversation;
      const convKey = convId != null ? String(convId) : "";
      const selectedKey = state.selectedChat?._id != null ? String(state.selectedChat._id) : "";
      const msgId = m?._id != null ? String(m._id) : "";

      const bumpChats = state.chats.map((c) =>
        String(c._id) === convKey ? { ...c, lastMessage: m } : c
      );

      if (!convKey || selectedKey !== convKey) {
        return { chats: bumpChats };
      }

      const exists = msgId && state.messages.some((x) => String(x._id) === msgId);
      const nextMessages = exists ? state.messages : [...state.messages, m];
      return { messages: nextMessages, chats: bumpChats };
    });
  },

  setOnlineUsers: (users) => set({ onlineUsers: users })
}));

export default useChatStore;
