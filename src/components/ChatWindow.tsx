import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User as UserIcon, Loader2, Mic, MicOff, Volume2, UserPlus, X } from 'lucide-react';
import Markdown from 'react-markdown';
import { Message, Chat, UserProfile, OperationType } from '../types';
import { db, doc, getDoc, setDoc, query, collection, where, getDocs, updateDoc, arrayUnion, serverTimestamp } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { handleFirestoreError } from '../lib/error-handler';

interface ChatWindowProps {
  chat: Chat | null;
  messages: Message[];
  onSendMessage: (content: string) => void;
  isLoading: boolean;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ chat, messages, onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isCollaborating, setIsCollaborating] = useState(false);
  const [searchUsername, setSearchUsername] = useState('');
  const [searchResult, setSearchResult] = useState<UserProfile | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleSearchUser = async () => {
    if (!searchUsername) return;
    setIsSearching(true);
    try {
      const q = query(collection(db, 'users'), where('username', '==', searchUsername));
      const snap = await getDocs(q);
      if (!snap.empty) {
        setSearchResult({ id: snap.docs[0].id, ...snap.docs[0].data() } as any);
      } else {
        setSearchResult(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleInviteUser = async () => {
    if (!searchResult || !chat) return;
    try {
      await updateDoc(doc(db, 'chats', chat.id), {
        members: arrayUnion(searchResult.uid)
      });
      setIsCollaborating(false);
      setSearchUsername('');
      setSearchResult(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `chats/${chat?.id}`);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d0d0d] relative overflow-hidden">
      {/* Header with Collaboration Button */}
      <div className="h-14 border-b border-white/10 flex items-center justify-between px-6 bg-black/50 backdrop-blur-md relative z-20">
        <div className="flex items-center gap-3">
          <Bot size={18} className="text-zinc-500" />
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
            {chat?.title || 'Hanu AI'}
          </span>
          {chat && chat.members.length > 1 && (
            <span className="bg-blue-500/10 text-blue-400 text-[10px] px-2 py-0.5 rounded-full border border-blue-500/20">
              {chat.members.length} Members
            </span>
          )}
        </div>
        
        {chat && (
          <button 
            onClick={() => setIsCollaborating(true)}
            className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-white transition-colors"
          >
            <UserPlus size={14} />
            Invite
          </button>
        )}
      </div>

      <div className="absolute inset-0 pointer-events-none opacity-20 overflow-hidden">
        <div className="absolute -top-1/4 -right-1/4 w-[500px] h-[500px] bg-blue-500/20 rounded-full blur-[100px]" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[500px] h-[500px] bg-purple-500/10 rounded-full blur-[100px]" />
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 relative z-10">
        {messages.length === 0 && !isLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center mb-4">
              <Bot size={32} className="text-zinc-500" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Hanu AI</h2>
            <p className="text-zinc-500 max-w-sm text-sm">
              Your personal assistant built by AmithaShree Sharma. Ask me anything to get started.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 md:gap-6 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'model' && (
                <div className="shrink-0 flex flex-col gap-2">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center">
                    <Bot size={16} className="text-zinc-400" />
                  </div>
                  <button 
                    onClick={() => speak(message.content)}
                    className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center text-zinc-500 hover:text-white transition-colors"
                  >
                    <Volume2 size={14} />
                  </button>
                </div>
              )}
              
              <div className={`max-w-[85%] md:max-w-[70%] px-4 py-3 rounded-2xl ${
                message.role === 'user' 
                  ? 'bg-zinc-800 text-white rounded-tr-none border border-white/5 shadow-xl' 
                  : 'bg-transparent text-zinc-200'
              }`}>
                <div className="markdown-body">
                  <Markdown>{message.content}</Markdown>
                </div>
              </div>

              {message.role === 'user' && (
                <div className="shrink-0 w-8 h-8 rounded-lg bg-zinc-800 border border-white/10 flex items-center justify-center">
                  <UserIcon size={16} className="text-zinc-400" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-4 md:gap-6 justify-start"
          >
            <div className="shrink-0 w-8 h-8 rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center">
              <Bot size={16} className="text-zinc-400" />
            </div>
            <div className="px-4 py-3 text-zinc-500 italic text-sm flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" />
              Hanu AI is thinking...
            </div>
          </motion.div>
        )}
      </div>

      <div className="p-4 md:p-8 pt-0 relative z-10">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto relative group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message Hanu AI..."
            disabled={isLoading}
            className="w-full bg-zinc-900/80 backdrop-blur-md border border-white/10 rounded-2xl px-6 py-4 pr-24 focus:outline-none focus:ring-1 focus:ring-white/20 transition-all placeholder:text-zinc-600 shadow-2xl"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleListening}
              className={`p-2 rounded-xl border border-white/5 transition-all ${
                isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-2 rounded-xl bg-white text-black hover:bg-zinc-200 disabled:opacity-50 disabled:hover:bg-white transition-all shadow-lg"
            >
              <Send size={18} />
            </button>
          </div>
        </form>
        <p className="text-[10px] text-center text-zinc-600 mt-4 uppercase tracking-[0.2em] font-medium">
          Built by AmithaShree Sharma • The Amith Labs
        </p>
      </div>

      {/* Collaboration Modal */}
      <AnimatePresence>
        {isCollaborating && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-8 relative"
            >
              <button 
                onClick={() => setIsCollaborating(false)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-white"
              >
                <X size={20} />
              </button>
              
              <h3 className="text-xl font-bold mb-2">Collaborative Chat</h3>
              <p className="text-zinc-500 text-sm mb-6">Invite others to join this conversation by their username.</p>
              
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input 
                    type="text"
                    value={searchUsername}
                    onChange={(e) => setSearchUsername(e.target.value)}
                    placeholder="Search username..."
                    className="flex-1 bg-black border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                  />
                  <button 
                    onClick={handleSearchUser}
                    disabled={isSearching || !searchUsername}
                    className="bg-white text-black px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all disabled:opacity-50"
                  >
                    {isSearching ? <Loader2 size={14} className="animate-spin" /> : 'Search'}
                  </button>
                </div>

                {searchResult && (
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
                    <div className="flex items-center gap-3">
                      <img src={searchResult.photoURL} className="w-8 h-8 rounded-full" />
                      <div>
                        <p className="text-sm font-medium">{searchResult.displayName}</p>
                        <p className="text-[10px] text-zinc-500">@{searchResult.username}</p>
                      </div>
                    </div>
                    <button 
                      onClick={handleInviteUser}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold"
                    >
                      Invite
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
