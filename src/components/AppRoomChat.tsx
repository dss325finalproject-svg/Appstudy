import React, { useState, useEffect, useRef } from 'react';
import { db, collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp, handleFirestoreError, OperationType } from '../lib/firebase';
import { motion, useDragControls } from 'motion/react';
import { 
  MessageCircle, 
  Send, 
  X, 
  Minimize2, 
  Maximize2, 
  GripHorizontal, 
  Maximize, 
  Sparkles,
  Move
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import AppCharacterPreview from './AppCharacterPreview';

interface AppRoomChatProps {
  roomId: string;
  userData: any;
}

interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: any;
  character?: any;
}

export default function AppRoomChat({ roomId, userData }: AppRoomChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const [width, setWidth] = useState(340);
  const [height, setHeight] = useState(420);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatBoxRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();

  // Resize state
  const [isResizing, setIsResizing] = useState(false);
  const resizeStartPos = useRef({ x: 0, y: 0 });
  const resizeStartSize = useRef({ w: 340, h: 420 });

  // Listen to messages
  useEffect(() => {
    if (!roomId) return;

    const messagesRef = collection(db, `rooms/${roomId}/messages`);
    const q = query(messagesRef, orderBy('createdAt', 'asc'), limit(150));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: ChatMessage[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];
      setMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `rooms/${roomId}/messages`);
    });

    return () => unsubscribe();
  }, [roomId]);

  // Scroll to bottom when messages list changes
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Handle send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    try {
      const textToSend = inputText.trim().slice(0, 500); // 500 char max
      setInputText('');

      const messagesRef = collection(db, `rooms/${roomId}/messages`);
      await addDoc(messagesRef, {
        userId: userData.uid,
        userName: userData.displayName || 'Anonymous',
        text: textToSend,
        createdAt: serverTimestamp(),
        character: userData.character || { base: 'default' }
      });
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message.");
    }
  };

  // Resize operation pointers
  const handleResizeStart = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    resizeStartPos.current = { x: e.clientX, y: e.clientY };
    resizeStartSize.current = { w: width, h: height };
    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerup', handlePointerUp);
  };

  const handlePointerMove = (e: PointerEvent) => {
    const deltaX = e.clientX - resizeStartPos.current.x;
    const deltaY = e.clientY - resizeStartPos.current.y;
    
    // Limits
    const newWidth = Math.max(260, Math.min(600, resizeStartSize.current.w + deltaX));
    const newHeight = Math.max(300, Math.min(700, resizeStartSize.current.h + deltaY));
    
    setWidth(newWidth);
    setHeight(newHeight);
  };

  const handlePointerUp = () => {
    setIsResizing(false);
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerup', handlePointerUp);
  };

  return (
    <>
      {/* Small Toggle Button if minimized */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 left-6 z-40 bg-indigo-650 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full p-4 shadow-2xl flex items-center gap-2 border-[3px] border-white cursor-pointer transition-all hover:scale-105 active:scale-95 animate-bounce font-sans font-black text-xs"
          id="chat-toggle-btn"
        >
          <MessageCircle className="w-5 h-5 fill-white" />
          <span>Chat Room</span>
          <span className="bg-slate-900 border border-slate-700 rounded-full h-5 w-5 flex items-center justify-center text-[10px] text-white">
            {messages.length}
          </span>
        </button>
      )}

      {/* Floating Draggable Chat box */}
      {isOpen && (
        <motion.div
          drag
          dragMomentum={false}
          dragElastic={0.05}
          dragListener={false}
          dragControls={dragControls}
          style={{ width, height }}
          className="fixed bottom-6 left-6 z-40 bg-white border-4 border-slate-200 rounded-[2rem] shadow-2xl flex flex-col overflow-hidden leading-normal font-sans text-slate-800 touch-none select-none max-w-full max-h-[85vh]"
          ref={chatBoxRef}
        >
          {/* Header & Drag handle combined */}
          <div 
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('.no-drag')) return;
              dragControls.start(e);
            }}
            className="bg-indigo-50 border-b-2 border-slate-200 px-4 py-3 cursor-grab active:cursor-grabbing flex items-center justify-between shrink-0"
          >
            <div className="flex items-center gap-2">
              <Move className="w-4 h-4 text-indigo-500 shrink-0" />
              <div>
                <h4 className="font-black text-sm text-slate-900 flex items-center gap-1">
                  Garden Chat
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse fill-indigo-500" />
                </h4>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Drag header to reposition</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 no-drag">
              {/* Presets */}
              <button 
                onClick={() => { setWidth(320); setHeight(400); }} 
                className="p-1 rounded hover:bg-indigo-120 hover:bg-indigo-100 text-[9px] font-black text-indigo-600 bg-white border border-indigo-200 shadow-sm"
                title="Compact Size"
              >
                S
              </button>
              <button 
                onClick={() => { setWidth(440); setHeight(520); }} 
                className="p-1 rounded hover:bg-indigo-110 hover:bg-indigo-100 text-[9px] font-black text-indigo-600 bg-white border border-indigo-200 shadow-sm"
                title="Spacious Size"
              >
                L
              </button>
              
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-805 hover:bg-slate-200 transition-colors"
                title="Minimize chat"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 custom-scrollbar select-text no-drag">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400 gap-2">
                <MessageCircle className="w-8 h-8 opacity-40 text-slate-500" />
                <p className="text-xs font-bold font-sans">No messages yet.</p>
                <p className="text-[10px] font-medium max-w-[200px]">Say hello to your friends sharing this study garden! 🌸</p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.userId === userData.uid;
                return (
                  <div 
                    key={msg.id} 
                    className={`flex items-start gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                  >
                    {/* Visual Avatar */}
                    {msg.character ? (
                      <div className="w-8 h-8 bg-white border border-slate-200 rounded-full flex items-center justify-center p-0.5 shadow-sm shrink-0 overflow-hidden">
                        <AppCharacterPreview 
                          size="sm" 
                          character={msg.character}
                        />
                      </div>
                    ) : (
                      <div className="w-8 h-8 bg-indigo-100 font-black text-indigo-600 rounded-full flex items-center justify-center text-xs shrink-0 border border-slate-200 shadow-sm">
                        {msg.userName.slice(0, 1).toUpperCase()}
                      </div>
                    )}

                    {/* text bubble */}
                    <div className="max-w-[70%]">
                      {!isMe && (
                        <span className="text-[10px] font-black text-slate-700 ml-1 block mb-0.5 truncate">
                          {msg.userName}
                        </span>
                      )}
                      
                      <div 
                        className={`p-3 rounded-2xl text-xs shadow-sm break-words leading-relaxed ${
                          isMe 
                            ? 'bg-indigo-600 text-white rounded-tr-none border border-indigo-700 font-medium' 
                            : 'bg-white text-slate-900 rounded-tl-none border border-slate-200 font-medium'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Form Footer */}
          <form 
            onSubmit={handleSendMessage}
            className="border-t border-slate-200 p-3 flex gap-2 bg-white shrink-0 no-drag items-end"
          >
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  // Trigger form submit
                  const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
                  handleSendMessage(fakeEvent);
                }
              }}
              placeholder="Text message... (Enter to send, Shift+Enter for new line)"
              maxLength={1000}
              rows={2}
              className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-indigo-500 font-medium transition-colors resize-none min-h-[44px] max-h-[100px] custom-scrollbar focus:bg-white"
            />
            
            <Button
              type="submit"
              size="icon"
              className="bg-indigo-600 hover:bg-indigo-700 text-white h-9 w-9 rounded-xl shrink-0 shadow-md flex items-center justify-center"
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>

          {/* Size Adjuster Slider in footer */}
          <div className="bg-slate-100 border-t border-slate-200/60 px-4 py-1 flex items-center justify-between text-[9px] font-black text-slate-500 uppercase select-none shrink-0 no-drag">
            <span className="flex items-center gap-1">
              Size: {width}x{height}
            </span>
            <div className="flex items-center gap-2">
              <span>Width</span>
              <input 
                type="range"
                min="260"
                max="600"
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="w-16 h-1 bg-slate-350 bg-slate-300 rounded-lg appearance-none cursor-pointer"
              />
              <span>Height</span>
              <input 
                type="range"
                min="300"
                max="700"
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                className="w-16 h-1 bg-slate-350 bg-slate-300 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Angle Resize handle in bottom right corner */}
          <div
            onPointerDown={handleResizeStart}
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-50 flex items-center justify-center"
            title="Drag corner to custom resize"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" className="text-slate-400 fill-current opacity-70">
              <path d="M10,0 L0,10 L10,10 Z" />
            </svg>
          </div>
        </motion.div>
      )}
    </>
  );
}
