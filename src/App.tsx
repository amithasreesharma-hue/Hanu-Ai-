import React, { useState, useEffect } from 'react';
import { auth, db, onAuthStateChanged, collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, setDoc, doc, getDoc, deleteDoc, User } from './lib/firebase';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { Login } from './components/Login';
import { ProfileSetup } from './components/ProfileSetup';
import { Chat, Message, UserProfile, OperationType } from './types';
import { streamChatResponse } from './services/gemini';
import { handleFirestoreError } from './lib/error-handler';
import { Loader2 } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Authentication observer
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setLoading(false);
      } else {
        // Fetch profile
        const userRef = doc(db, 'users', u.uid);
        const unsubProfile = onSnapshot(userRef, (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        });
        return () => unsubProfile();
      }
    });
    return () => unsub();
  }, []);

  // Fetch chats for the user (including collaborated ones)
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'chats'),
      where('members', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc')
    );
    const unsub = onSnapshot(q, 
      (snapshot) => {
        const chatList: Chat[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
        setChats(chatList);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'chats')
    );
    return () => unsub();
  }, [user]);

  // Fetch messages for current chat
  useEffect(() => {
    if (!currentChatId) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'chats', currentChatId, 'messages'),
      orderBy('timestamp', 'asc')
    );
    const unsub = onSnapshot(q, 
      (snapshot) => {
        const msgList: Message[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
        setMessages(msgList);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `chats/${currentChatId}/messages`)
    );
    return () => unsub();
  }, [currentChatId]);

  const handleNewChat = async () => {
    if (!user) return;
    try {
      const docRef = await addDoc(collection(db, 'chats'), {
        userId: user.uid,
        title: 'New Conversation',
        members: [user.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      setCurrentChatId(docRef.id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'chats');
    }
  };

  const handleSelectChat = (id: string) => {
    setCurrentChatId(id);
  };

  const handleDeleteChat = async (id: string) => {
    if (!user) return;
    try {
      if (currentChatId === id) {
        setCurrentChatId(null);
      }
      await deleteDoc(doc(db, 'chats', id)).catch(e => handleFirestoreError(e, OperationType.DELETE, `chats/${id}`));
    } catch (error) {
       console.error("Delete chat failed:", error);
    }
  };

  const onSendMessage = async (content: string) => {
    if (!user) return;
    
    let chatId = currentChatId;
    
    // Create new chat if none selected
    if (!chatId) {
      try {
        const docRef = await addDoc(collection(db, 'chats'), {
          userId: user.uid,
          title: content.substring(0, 30) + (content.length > 30 ? '...' : ''),
          members: [user.uid],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        chatId = docRef.id;
        setCurrentChatId(chatId);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'chats');
        return;
      }
    }

    try {
      const userMsgRef = collection(db, 'chats', chatId, 'messages');
      await addDoc(userMsgRef, {
        role: 'user',
        content,
        timestamp: serverTimestamp()
      });

      await setDoc(doc(db, 'chats', chatId), { 
        updatedAt: serverTimestamp(),
        title: messages.length === 0 ? content.substring(0, 30) + (content.length > 30 ? '...' : '') : undefined
      }, { merge: true });

      setIsAiThinking(true);
      
      const currentMessages = [...messages, { role: 'user', content } as Message];
      const history = currentMessages.map(m => ({ role: m.role, content: m.content }));
      
      let aiResponseContent = "";
      const stream = streamChatResponse(history);
      
      for await (const chunk of stream) {
        aiResponseContent += chunk;
      }

      await addDoc(userMsgRef, {
        role: 'model',
        content: aiResponseContent,
        timestamp: serverTimestamp()
      });

    } catch (error) {
      console.error("Send message error:", error);
    } finally {
      setIsAiThinking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="animate-spin text-zinc-500" size={48} />
      </div>
    );
  }

  if (!user) return <Login />;
  if (!profile) return <ProfileSetup onComplete={() => {}} />;

  const currentChat = chats.find(c => c.id === currentChatId) || null;

  return (
    <div className="flex h-screen bg-black overflow-hidden selection:bg-white/10 selection:text-white">
      <Sidebar 
        chats={chats}
        currentChatId={currentChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        userName={profile.username}
        userPhoto={profile.photoURL}
      />
      <ChatWindow 
        chat={currentChat}
        messages={messages}
        onSendMessage={onSendMessage}
        isLoading={isAiThinking}
      />
    </div>
  );
}
