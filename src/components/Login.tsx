import React from 'react';
import { Bot, LogIn } from 'lucide-react';
import { auth, googleProvider, signInWithPopup } from '../lib/firebase';
import { motion } from 'motion/react';

export const Login: React.FC = () => {
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-hidden">
      {/* Immersive background decoration */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,#1a1a1a,transparent_70%)]" />
        <div className="absolute bottom-0 right-0 w-[800px] h-[800px] bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-purple-500/10 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-8 md:p-12 shadow-2xl text-center">
          <div className="w-20 h-20 bg-black rounded-3xl border border-white/10 flex items-center justify-center mx-auto mb-8 shadow-inner">
            <Bot size={40} className="text-zinc-400" />
          </div>
          
          <h1 className="text-4xl font-bold tracking-tight mb-2">Hanu AI</h1>
          <p className="text-zinc-500 mb-8 text-sm uppercase tracking-[0.2em] font-medium">By AmithaShree Sharma</p>
          
          <div className="space-y-6">
            <p className="text-zinc-400 text-sm leading-relaxed">
              Experience the next generation of AI assistance. <br />
              Secure, fast, and remarkably intelligent.
            </p>
            
            <button 
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-3 bg-white text-black font-semibold py-4 px-6 rounded-2xl hover:bg-zinc-200 transition-all active:scale-[0.98] shadow-xl"
            >
              <LogIn size={20} />
              Sign in with Google
            </button>
          </div>
          
          <div className="mt-12 pt-8 border-t border-white/5">
            <p className="text-[10px] text-zinc-600 uppercase tracking-widest font-bold">
              Powered by Gemini 3 Flash • The Amith Labs
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
