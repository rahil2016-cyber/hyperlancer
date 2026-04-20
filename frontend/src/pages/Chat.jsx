import React, { useEffect, useState, useRef } from 'react';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import { getSocket } from '../socket/socket';
import { Search, Send, User, ChevronLeft, MoreVertical, Paperclip, Smile } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { resolveUploadUrl } from '../utils/resolveUploadUrl';
import { getSessionUserId, isMessageMine, idsEqual } from '../utils/chatIdentity';

function formatMessageTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

const isUserOnline = (onlineUsers, userId) =>
  Array.isArray(onlineUsers) && onlineUsers.some((id) => idsEqual(id, userId));

const Chat = () => {
  const { user } = useAuthStore();
  const { 
    chats, 
    fetchChats, 
    selectedChat, 
    setSelectedChat, 
    messages, 
    fetchMessages, 
    sendMessage,
    onlineUsers 
  } = useChatStore();
  
  const [newMessage, setNewMessage] = useState('');
  const [typing, setTyping] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingDebounceRef = useRef(null);
  const socket = getSocket();

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    if (!selectedChat) return undefined;
    const room = String(selectedChat._id);
    fetchMessages(selectedChat._id);
    socket?.emit("join_chat", room);
    return () => {
      socket?.emit("leave_chat", room);
    };
  }, [selectedChat, fetchMessages, socket]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!socket) return undefined;

    const onTyping = (payload) => {
      if (String(payload?.room) === String(selectedChat?._id)) setIsTyping(true);
    };
    const onStop = (payload) => {
      if (String(payload?.room) === String(selectedChat?._id)) setIsTyping(false);
    };

    socket.on("typing", onTyping);
    socket.on("stop_typing", onStop);

    return () => {
      socket.off("typing", onTyping);
      socket.off("stop_typing", onStop);
    };
  }, [socket, selectedChat?._id]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedChat) return;

    const room = String(selectedChat._id);
    socket?.emit("stop_typing", room);
    if (typingDebounceRef.current) {
      clearTimeout(typingDebounceRef.current);
      typingDebounceRef.current = null;
    }
    setTyping(false);

    await sendMessage(newMessage, selectedChat._id);
    setNewMessage('');
  };

  const typingHandler = (e) => {
    setNewMessage(e.target.value);
    if (!socket || !selectedChat) return;

    const room = String(selectedChat._id);
    if (!typing) {
      setTyping(true);
      socket.emit("typing", room);
    }
    if (typingDebounceRef.current) clearTimeout(typingDebounceRef.current);
    typingDebounceRef.current = setTimeout(() => {
      socket.emit("stop_typing", room);
      setTyping(false);
      typingDebounceRef.current = null;
    }, 2000);
  };

  const getSender = (participants) => {
    if (!participants?.length) return { name: 'User', _id: '' };
    const me = getSessionUserId(user);
    return idsEqual(participants[0]?._id, me) ? participants[1] : participants[0];
  };

  return (
    <div className="max-w-7xl mx-auto px-4 h-[calc(100vh-80px)] py-4">
      <div className="flex bg-white rounded-3xl border border-slate-200 shadow-xl shadow-indigo-100/20 h-full overflow-hidden">
        
        {/* Sidebar */}
        <div className={`w-full md:w-80 lg:w-96 border-r border-slate-100 flex flex-col ${selectedChat ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-6 border-b border-slate-50">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">Messages</h1>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search conversations..." 
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {chats.map((chat) => {
              const sender = getSender(chat.participants);
              const isOnline = isUserOnline(onlineUsers, sender._id);
              
              return (
                <div 
                  key={chat._id} 
                  onClick={() => setSelectedChat(chat)}
                  className={`p-4 mx-2 my-1 rounded-2xl flex items-center gap-4 cursor-pointer transition-all ${
                    selectedChat?._id === chat._id ? 'bg-indigo-50 shadow-sm' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden font-bold text-indigo-600">
                      {sender.avatarUrl ? <img src={resolveUploadUrl(sender.avatarUrl)} alt={sender.name} /> : sender.name.charAt(0)}
                    </div>
                    {isOnline && (
                      <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-0.5">
                      <p className={`font-bold transition-colors ${selectedChat?._id === chat._id ? 'text-indigo-900' : 'text-slate-900'}`}>
                        {sender.name}
                      </p>
                      <span className="text-[10px] text-slate-400">
                        {formatMessageTime(chat.lastMessage?.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {chat.lastMessage?.content || "No messages yet"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chat Window */}
        <div className={`flex-1 flex flex-col ${!selectedChat ? 'hidden md:flex' : 'flex'}`}>
          {selectedChat ? (
            <>
              <div className="p-4 lg:p-6 border-b border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button onClick={() => setSelectedChat(null)} className="md:hidden p-2 text-slate-400 hover:text-indigo-600">
                    <ChevronLeft />
                  </button>
                  <div className="relative">
                    <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden font-bold text-indigo-600">
                      {getSender(selectedChat.participants).avatarUrl ? 
                        <img src={resolveUploadUrl(getSender(selectedChat.participants).avatarUrl)} alt={getSender(selectedChat.participants).name} /> : 
                        getSender(selectedChat.participants).name.charAt(0)
                      }
                    </div>
                    {isUserOnline(onlineUsers, getSender(selectedChat.participants)._id) && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
                    )}
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900 leading-tight">{getSender(selectedChat.participants).name}</h2>
                    <p className="text-xs text-emerald-500 font-medium">
                      {isUserOnline(onlineUsers, getSender(selectedChat.participants)._id) ? 'Online Now' : 'Offline'}
                    </p>
                  </div>
                </div>
                <button className="p-2 text-slate-400 hover:text-indigo-600">
                  <MoreVertical size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-slate-50/50 flex flex-col">
                <AnimatePresence>
                  {messages.map((m) => {
                    const own = isMessageMine(m, user);
                    return (
                      <motion.div
                        key={m._id}
                        role="article"
                        aria-label={own ? 'Message you sent' : 'Message you received'}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex w-full shrink-0 flex-row ${own ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[78%] sm:max-w-[62%] px-4 py-3 rounded-2xl text-sm shadow-md ${
                            own
                              ? 'bg-blue-600 text-white rounded-br-md rounded-tr-2xl rounded-tl-2xl rounded-bl-2xl ring-1 ring-blue-700/30'
                              : 'bg-white text-slate-800 border border-slate-200 rounded-bl-md rounded-tl-2xl rounded-tr-2xl rounded-br-2xl shadow-sm'
                          }`}
                        >
                          <p className="leading-relaxed break-words">{m.content}</p>
                          <div
                            className={`text-[10px] mt-1.5 font-medium tabular-nums ${
                              own ? 'text-blue-100' : 'text-slate-400'
                            }`}
                          >
                            {formatMessageTime(m.createdAt)}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="bg-slate-200/50 px-4 py-3 rounded-2xl rounded-tl-none flex gap-1 items-baseline">
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 lg:p-6 bg-white border-t border-slate-50">
                <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                  <button type="button" className="p-2 text-slate-400 hover:text-indigo-600">
                    <Paperclip size={20} />
                  </button>
                  <div className="flex-1 relative">
                    <input 
                      type="text" 
                      placeholder="Type your message..." 
                      className="w-full pl-4 pr-12 py-3.5 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none transition-all"
                      value={newMessage}
                      onChange={typingHandler}
                    />
                    <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-600">
                      <Smile size={18} />
                    </button>
                  </div>
                  <button 
                    type="submit" 
                    disabled={!newMessage.trim()}
                    className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 transition-all"
                  >
                    <Send size={20} />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-slate-50/30">
              <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mb-6 text-indigo-500">
                <Smile size={48} />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Select a conversation</h2>
              <p className="text-slate-500 max-w-xs">Pick someone from your messages to start chatting real-time.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
