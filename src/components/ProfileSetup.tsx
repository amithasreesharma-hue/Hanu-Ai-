import React, { useState } from 'react';
import { User as UserIcon, Check, AlertCircle, Loader2 } from 'lucide-react';
import { db, doc, getDoc, setDoc, serverTimestamp, auth } from '../lib/firebase';
import { motion } from 'motion/react';
import { OperationType } from '../types';
import { handleFirestoreError } from '../lib/error-handler';

interface ProfileSetupProps {
  onComplete: () => void;
}

export const ProfileSetup: React.FC<ProfileSetupProps> = ({ onComplete }) => {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.match(/^[a-z0-9_]{3,30}$/)) {
      setError('Username must be 3-30 characters and only contain lowercase letters, numbers, and underscores.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Not authenticated');

      // Check if username is taken
      const usernameRef = doc(db, 'usernames', username);
      const usernameSnap = await getDoc(usernameRef).catch(e => {
        handleFirestoreError(e, OperationType.GET, `usernames/${username}`);
        return null;
      });

      if (usernameSnap?.exists()) {
        setError('This username is already taken. Please choose another one.');
        setLoading(false);
        return;
      }

      // Reserve username and update profile
      await setDoc(usernameRef, { uid: user.uid }).catch(e => handleFirestoreError(e, OperationType.CREATE, `usernames/${username}`));
      
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || 'User',
        username: username,
        photoURL: user.photoURL || '',
        createdAt: serverTimestamp()
      }, { merge: true }).catch(e => handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`));

      onComplete();
    } catch (err: any) {
      setError('Something went wrong. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-8 shadow-2xl"
      >
        <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <UserIcon size={32} className="text-zinc-400" />
        </div>

        <h1 className="text-2xl font-bold text-center mb-2">Set up your profile</h1>
        <p className="text-zinc-500 text-center text-sm mb-8">Choose a unique username to represent you in Hanu AI.</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-2">Username</label>
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="hanu_warrior"
                disabled={loading}
                className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all placeholder:text-zinc-800"
              />
            </div>
            {error && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-start gap-2 text-red-500 text-sm">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !username}
            className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-zinc-200 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg"
          >
            {loading ? <Loader2 size={20} className="animate-spin" /> : <Check size={20} />}
            Complete Setup
          </button>
        </form>

        <p className="mt-8 text-[10px] text-center text-zinc-600 uppercase tracking-widest font-bold">
          The Amith Labs • Secure Cloud Identity
        </p>
      </motion.div>
    </div>
  );
};
