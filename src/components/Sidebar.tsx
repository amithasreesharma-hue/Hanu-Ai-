import React from 'react';
import { Plus, MessageSquare, LogOut, Trash2 } from 'lucide-react';
import { Chat } from '../types';
import { auth, signOut } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';

interface SidebarProps {
  chats: Chat[];
  currentChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  userName: string | null;
  userPhoto: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  chats, 
  currentChatId, 
  onSelectChat, 
  onNewChat, 
  onDeleteChat,
  userName,
  userPhoto
}) => {
  return (
    <div className="w-64 bg-black border-r border-white/10 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-white/5">
        <h1 className="text-xl font-bold tracking-tight mb-4">Hanu AI</h1>
        <button 
          onClick={onNewChat}
          className="w-full flex items-center gap-2 px-3 py-2 bg-zinc-900 border border-white/10 rounded-lg hover:bg-zinc-800 transition-colors text-sm font-medium"
        >
          <Plus size={16} />
          New Chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        <AnimatePresence>
          {chats.map((chat) => (
            <motion.div
              key={chat.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all ${
                currentChatId === chat.id 
                  ? 'bg-zinc-800 text-white' 
                  : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
              }`}
              onClick={() => onSelectChat(chat.id)}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <MessageSquare size={16} className="shrink-0" />
                <span className="truncate text-sm">{chat.title}</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="p-4 border-t border-white/5 space-y-4">
        <div className="flex items-center gap-3 px-1">
          {userPhoto ? (
            <img src={userPhoto} alt={userName || ''} className="w-8 h-8 rounded-full border border-white/10" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-xs">
              {userName?.charAt(0)}
            </div>
          )}
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate">{userName}</p>
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider">The Amith Labs</p>
          </div>
        </div>
        <button 
          onClick={() => signOut(auth)}
          className="w-full flex items-center gap-2 px-3 py-2 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors text-sm"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );
};
