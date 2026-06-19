import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, 
  Trophy, 
  MessageCircle, 
  Map as MapIcon, 
  Clock, 
  Star,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
  Crown,
  Share2,
  Copy,
  Check,
  RefreshCcw,
  Hash,
  Lock,
  Globe,
  Eye,
  EyeOff
} from 'lucide-react';
import { db, doc, collection, query, onSnapshot, setDoc, serverTimestamp, updateDoc, increment, handleFirestoreError, OperationType } from '../lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import AppCharacterPreview from './AppCharacterPreview';
import AppRoomChat from './AppRoomChat';

interface AppRoomProps {
  roomId: string;
  userData: any;
  onLeave: () => void;
}

export default function AppRoom({ roomId, userData, onLeave }: AppRoomProps) {
  const [roomInfo, setRoomInfo] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'area' | 'leaderboard'>('area');
  const [loading, setLoading] = useState(true);
  
  // Custom states for sharing and managing PIN
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [customPin, setCustomPin] = useState('');

  // Eye toggle masking state for PIN
  const [revealPin, setRevealPin] = useState(false);

  // Knocks list for the host
  const [pendingKnocks, setPendingKnocks] = useState<any[]>([]);

  // Presence heartbeat
  useEffect(() => {
    if (!roomId || !userData) return;

    const memberRef = doc(db, `rooms/${roomId}/members`, userData.uid);
    const updatePresence = async () => {
      try {
        await setDoc(memberRef, {
          uid: userData.uid,
          displayName: userData.displayName || 'Anonymous User',
          photoURL: userData.photoURL || '',
          points: userData.points || 0,
          timeSpent: userData.totalStudyTime || 0,
          lastActive: serverTimestamp(),
          character: userData.character || { base: 'default' }
        }, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}/members/${userData.uid}`);
      }
    };

    updatePresence();
    const interval = setInterval(updatePresence, 30000); // 30s heartbeat

    return () => clearInterval(interval);
  }, [roomId, userData]);

  // Listen to members and room info
  useEffect(() => {
    const roomRef = doc(db, 'rooms', roomId);
    const membersRef = collection(db, `rooms/${roomId}/members`);

    const unsubRoom = onSnapshot(roomRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setRoomInfo({ id: snapshot.id, ...data });
        setCustomPin(data.password || '');
      } else {
        toast.error("Room no longer exists");
        onLeave();
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `rooms/${roomId}`);
    });

    const unsubMembers = onSnapshot(membersRef, (snapshot) => {
      const memberList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setMembers(memberList);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `rooms/${roomId}/members`);
    });

    return () => {
      unsubRoom();
      unsubMembers();
    };
  }, [roomId]);

  // Listen to join requests (Knocks) in real-time ONLY for the Host
  useEffect(() => {
    if (!roomId || !userData || !roomInfo || roomInfo.creatorId !== userData.uid) {
      setPendingKnocks([]);
      return;
    }

    const knocksRef = collection(db, `rooms/${roomId}/knocks`);
    const unsubscribe = onSnapshot(knocksRef, (snapshot) => {
      const list = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((k: any) => k.status === 'pending');
      setPendingKnocks(list);
    }, (error) => {
      console.error("Error listening to knocks:", error);
    });

    return () => unsubscribe();
  }, [roomId, userData, roomInfo]);

  // Handle Host Approve/Deny
  const handleResolveKnock = async (knockId: string, accept: boolean) => {
    try {
      const knockRef = doc(db, `rooms/${roomId}/knocks`, knockId);
      await updateDoc(knockRef, {
        status: accept ? 'accepted' : 'denied'
      });
      setPendingKnocks(prev => prev.filter(k => k.id !== knockId));
      toast.success(accept ? "Request accepted! User is auto-routed to room." : "Request declined.");
    } catch (err) {
      console.error("Error updating knock status:", err);
      toast.error("Failed to update requesting user status.");
    }
  };

  const handleUpdatePIN = async (newPIN: string) => {
    if (!/^\d{4}$/.test(newPIN)) {
      toast.error("PIN must be exactly 4 digits");
      return;
    }
    try {
      const roomRef = doc(db, 'rooms', roomId);
      await updateDoc(roomRef, {
        password: newPIN
      });
      toast.success(`Access PIN updated to ${newPIN}!`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to update PIN");
    }
  };

  if (loading) return <div className="p-20 text-center">Entering...</div>;

  const activeMembers = members.filter(m => {
    const lastActive = m.lastActive?.toMillis ? m.lastActive.toMillis() : 0;
    return Date.now() - lastActive < 120000;
  });

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col gap-6">
      {/* Top Header / Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/95 backdrop-blur-xl p-5 rounded-3xl border-4 border-slate-200/85 shadow-md">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onLeave} className="rounded-full hover:bg-slate-100 font-bold self-start md:self-auto">
            <ChevronLeft className="w-5 h-5 mr-1" />
            Lobby
          </Button>
          <div className="hidden md:block h-8 w-[2px] bg-slate-200 mx-2" />
          <div>
            <h2 className="text-2xl font-black text-slate-900 flex flex-wrap items-center gap-2 leading-tight">
              {roomInfo?.name}
              {roomInfo?.isPrivate ? (
                <span className="text-[10px] bg-indigo-50 text-indigo-805 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider border border-indigo-200 flex items-center gap-1 shadow-sm">
                  <Lock className="w-3 h-3 text-indigo-700" /> Private Room
                </span>
              ) : (
                <span className="text-[10px] bg-emerald-50 text-emerald-805 px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider border border-emerald-200 flex items-center gap-1 shadow-sm">
                  <Globe className="w-3 h-3 text-emerald-700" /> Public Lounge
                </span>
              )}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto">
          {roomInfo?.isPrivate && (
            <Button 
              onClick={() => setShowInviteModal(true)}
              variant="outline"
              className="rounded-full bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100 hover:border-indigo-300 gap-1.5 flex items-center h-10 px-4 text-xs font-black shadow-sm transition-all"
            >
              <Share2 className="w-4 h-4 text-indigo-700 animate-bounce" />
              <span>Invite &bull; PIN</span>
            </Button>
          )}

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200 shadow-inner">
            <button 
              onClick={() => setActiveTab('area')}
              className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 ${activeTab === 'area' ? 'bg-white text-indigo-800 shadow-sm border border-slate-200' : 'text-slate-700 hover:text-slate-905'}`}
            >
              <MapIcon className="w-4 h-4" />
              The Room
            </button>
            <button 
              onClick={() => setActiveTab('leaderboard')}
              className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 ${activeTab === 'leaderboard' ? 'bg-white text-indigo-805 shadow-sm border border-slate-200' : 'text-slate-700 hover:text-slate-905'}`}
            >
              <Trophy className="w-4 h-4" />
              Leaderboard
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Left persistent Info Box, Right active view */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 items-stretch">
        
        {/* ROOM DETAILS DASHBOARD (Persistent Info Box for users in-room) */}
        <div className="lg:col-span-1 bg-white/95 backdrop-blur-xl p-6 rounded-[2.5rem] border-4 border-slate-200 flex flex-col gap-5 shadow-md max-h-[600px] lg:max-h-none overflow-y-auto w-full">
          <div className="border-b border-slate-200 pb-3">
            <span className="text-[9px] bg-slate-250 text-slate-900 border border-slate-350 px-2.5 py-0.5 rounded-full font-black uppercase tracking-widest leading-none">
              Study Room
            </span>
            <h3 className="text-xl font-extrabold text-slate-950 mt-2 truncate" title={roomInfo?.name}>
              {roomInfo?.name}
            </h3>
          </div>

          {/* Password/PIN Panel */}
          <div className="bg-slate-100/95 rounded-2xl p-4 border border-slate-250 space-y-2 shadow-inner">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-805">
              Access Password/PIN
            </div>
            
            {roomInfo?.isPrivate ? (
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-sm font-black tracking-widest text-indigo-900 bg-white border border-slate-350 rounded-lg px-2.5 py-1 shadow-sm">
                    {revealPin ? roomInfo?.password : '••••'}
                  </span>
                  <button 
                    onClick={() => setRevealPin(!revealPin)}
                    className="p-1 rounded-lg hover:bg-slate-200 text-slate-700 hover:text-indigo-900 transition-colors"
                    title={revealPin ? "Hide PIN" : "Show PIN"}
                  >
                    {revealPin ? <EyeOff className="w-3.5 h-3.5 animate-pulse" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(roomInfo?.password || '');
                    toast.success("PIN copied to clipboard!");
                  }}
                  variant="ghost"
                  size="icon"
                  className="w-7 h-7 rounded-full hover:bg-slate-200 text-slate-700"
                  title="Copy PIN"
                >
                  <Copy className="w-3 h-3" />
                </Button>
              </div>
            ) : (
              <p className="text-[10px] text-emerald-800 font-extrabold italic flex items-center gap-1 mt-1 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-sm w-fit">
                <Globe className="w-3.5 h-3.5 text-emerald-700 shrink-0" /> Free Open Entrance
              </p>
            )}
          </div>

          {/* Participant Status List */}
          <div className="flex-1 flex flex-col">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-805 mb-3 flex items-center justify-between border-b border-slate-250 pb-1.5">
              <span>Active Members</span>
              <span className="bg-indigo-150 text-indigo-900 px-2.5 py-0.5 rounded-full font-black text-[10px] border border-indigo-300 shadow-sm animate-pulse">
                {activeMembers.length}
              </span>
            </div>

            <div className="space-y-2 flex-1 overflow-y-auto max-h-[280px] pr-1 custom-scrollbar">
              {activeMembers.map((member) => {
                const isCreator = member.uid === roomInfo?.creatorId;
                return (
                  <div 
                    key={member.uid} 
                    className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-300 hover:bg-white hover:border-indigo-400 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-2 max-w-[70%]">
                      <div className="w-7 h-7 bg-indigo-150 rounded-lg flex items-center justify-center font-black text-xs text-indigo-900 shrink-0 border border-indigo-300 shadow-sm">
                        {member.displayName.slice(0, 1).toUpperCase()}
                      </div>
                      <span className="text-xs font-extrabold text-slate-950 truncate" title={member.displayName}>
                        {member.displayName}
                      </span>
                    </div>

                    {isCreator && (
                      <span className="text-[8px] bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full font-black flex items-center gap-0.5 shadow-sm shrink-0 uppercase tracking-wider scale-90 origin-right">
                        <Crown className="w-2.5 h-2.5 text-amber-600 shrink-0 fill-amber-500" /> Host
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-3 flex-1 bg-white border-4 border-slate-205 rounded-[3rem] shadow-md overflow-hidden relative min-h-[500px]">
          <AnimatePresence mode="wait">
            {activeTab === 'area' ? (
              <motion.div 
                key="area"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute inset-0 flex flex-wrap items-center justify-center gap-12 p-12 overflow-y-auto bg-slate-100/40"
              >
                {activeMembers.length === 0 ? (
                  <div className="bg-white border-4 border-slate-200 p-8 rounded-[2rem] text-center max-w-sm shadow-xl inline-block">
                    <Users className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                    <p className="text-slate-900 font-extrabold text-xl font-sans">No one here yet.</p>
                    <p className="text-slate-600 text-sm mt-2 font-medium leading-relaxed font-sans">
                      Start studying by setting your timer, or share this room and study with your cute companions!
                    </p>
                  </div>
                ) : (
                  activeMembers.map((member) => (
                    <div key={member.uid} className="flex flex-col items-center gap-3">
                      <div className="relative">
                        <div className="bg-white p-6 rounded-[2.5rem] shadow-xl border-4 border-slate-300 transform transition-transform hover:scale-105">
                           <AppCharacterPreview 
                             size="md" 
                             expressionOverride="happy"
                             character={member.character}
                            />
                        </div>
                        {/* High-visibility Name Badge shape in Study Room */}
                        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-slate-950 text-white px-4 py-1.5 rounded-xl text-xs font-black shadow-xl border-2 border-slate-700 whitespace-nowrap tracking-wide min-w-[70px] text-center">
                          {member.displayName}
                        </div>
                        {member.uid === roomInfo.creatorId && (
                          <div className="absolute -top-3 -right-3 bg-yellow-500 p-2 rounded-full border-2 border-white shadow-md animate-bounce">
                            <Crown className="w-4 h-4 text-white fill-white" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
                
                {/* Background Decoration Elements */}
                <div className="absolute top-10 left-10 opacity-5"><Star className="w-12 h-12" /></div>
                <div className="absolute bottom-10 right-10 opacity-5 rotate-12"><Star className="w-16 h-16" /></div>
                <div className="absolute top-1/2 right-20 opacity-5 -rotate-12"><Star className="w-8 h-8" /></div>
              </motion.div>
            ) : (
              <motion.div 
                key="leaderboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute inset-0 p-8 flex flex-col bg-slate-100/30"
              >
                <div className="mb-6 bg-slate-200/80 border border-slate-300 px-5 py-3 rounded-2xl w-fit shadow-sm">
                  <h3 className="text-2xl font-black text-slate-950">Rankings</h3>
                  <p className="text-slate-700 text-sm font-extrabold">Room leader scores</p>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                  {members.sort((a,b) => b.points - a.points).map((member, index) => (
                    <div 
                      key={member.uid}
                      className="flex items-center gap-4 bg-white p-4 rounded-3xl border-2 border-slate-300 hover:border-indigo-400 transition-colors shadow-sm"
                    >
                      <div className="w-10 text-2xl font-black text-slate-500 italic px-2">
                         {index + 1}
                      </div>
                      
                      <div className="w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center p-2 border border-slate-200 shadow-inner">
                         <AppCharacterPreview 
                             size="sm" 
                             expressionOverride="happy"
                             character={member.character}
                           />
                      </div>

                      <div className="flex-1">
                        <div className="font-extrabold text-lg text-slate-950 flex items-center gap-2">
                           {member.displayName}
                           {index === 0 && <Crown className="w-5 h-5 text-yellow-500 fill-yellow-500" />}
                        </div>
                        <div className="text-slate-800 text-xs font-extrabold flex items-center gap-4 mt-1">
                           <span className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full"><Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> {member.points} PTS</span>
                           <span className="flex items-center gap-1 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-full"><Clock className="w-3.5 h-3.5 text-indigo-700" /> {Math.floor(member.timeSpent / 60)}m spent</span>
                        </div>
                      </div>
                      
                      <div className="text-right">
                         <div className="text-2xl font-black text-slate-950 bg-slate-100 border-2 border-slate-300 px-4 py-2 rounded-2xl shadow-sm min-w-[70px] text-center">
                            {member.points}
                          </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Quick Start Guide Banner (Sub-footer) */}
      <div className="bg-slate-900 border-2 border-slate-800 p-6 rounded-[2.5rem] flex flex-wrap items-center justify-between gap-6 shadow-md text-white">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg shadow-indigo-900/30">
             <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <h4 className="font-black text-white text-lg">Study session</h4>
            <p className="text-slate-300 text-sm font-semibold">Stay active with your timer running to earn points.</p>
          </div>
        </div>
        <div className="flex gap-4">
          <div className="text-center px-6 border-r border-slate-800">
             <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Your Rank</div>
             <div className="text-3xl font-black text-indigo-400">
                #{members.sort((a,b) => b.points - a.points).findIndex(m => m.uid === userData.uid) + 1}
             </div>
          </div>
          <div className="text-center px-6">
             <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Room Members</div>
             <div className="text-3xl font-black text-indigo-400">{members.length}</div>
          </div>
        </div>
      </div>

      {/* Invite Friends / PIN View & Reset Modal */}
      {showInviteModal && roomInfo?.isPrivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-8 space-y-6 text-center border-4 border-indigo-55"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <Share2 className="w-5 h-5 text-indigo-500" />
                Invite Classmates
              </h3>
              <Button variant="ghost" size="icon" onClick={() => setShowInviteModal(false)} className="rounded-full">
                <RefreshCcw className="w-5 h-5 rotate-45 text-slate-400" />
              </Button>
            </div>

            <div className="space-y-4 text-left">
              {/* 1. One-click Invite Link Bypasser */}
              <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-3xl">
                <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-500 flex items-center gap-1 mb-2">
                  <Globe className="w-3.5 h-3.5" />
                  1-Click Invite Link
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    className="bg-white border rounded-xl px-3 py-2 text-xs flex-1 text-slate-500 truncate outline-none select-all font-mono"
                    value={`${window.location.origin}/?room=${roomInfo.id}&token=${roomInfo.inviteToken}`}
                    readOnly
                  />
                  <Button
                    onClick={() => {
                      const link = `${window.location.origin}/?room=${roomInfo.id}&token=${roomInfo.inviteToken}`;
                      navigator.clipboard.writeText(link);
                      setCopiedLink(true);
                      toast.success("Invite link copied!");
                      setTimeout(() => setCopiedLink(false), 2000);
                    }}
                    className="px-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl"
                    size="sm"
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
                <p className="text-[10px] text-indigo-600/70 leading-normal mt-2 font-semibold">✨ Classmates clicking this link automatically bypass password requirements!</p>
              </div>

              {/* 2. PIN view / reset */}
              <div className="bg-slate-50 border border-slate-100 p-5 rounded-3xl space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5" />
                  Room 4-Digit PIN
                </div>

                {roomInfo.creatorId === userData?.uid ? (
                  /* Creator reset option */
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        value={customPin}
                        onChange={(e) => setCustomPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="PIN"
                        className="rounded-xl px-4 py-2 border-2 text-center font-mono text-xl tracking-[0.5em] w-28 bg-white border-slate-200 outline-none focus:border-indigo-500 font-extrabold"
                      />
                      <Button
                        onClick={() => handleUpdatePIN(customPin)}
                        className="bg-slate-850 bg-slate-800 hover:bg-slate-900 text-white rounded-xl px-4 py-2.5 h-9 text-xs font-bold"
                      >
                        Update PIN
                      </Button>
                      <Button
                        onClick={async () => {
                          const rand = Math.floor(1000 + Math.random() * 9000).toString();
                          setCustomPin(rand);
                          await handleUpdatePIN(rand);
                        }}
                        variant="ghost"
                        size="icon"
                        title="Generate Random PIN"
                        className="rounded-full hover:bg-slate-100 text-slate-400 hover:text-indigo-500"
                      >
                        <RefreshCcw className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-[10px] text-slate-400 font-sans leading-normal">You created this room. Edit or randomize the digits to coordinate access.</p>
                  </div>
                ) : (
                  /* Non-creator view only */
                  <div>
                    <div className="text-2xl font-mono font-black text-indigo-600 tracking-wider font-sans">{roomInfo.password}</div>
                    <p className="text-[10px] text-slate-400 mt-1">Classmates entering manually can key in this PIN.</p>
                  </div>
                )}
              </div>
            </div>

            <Button onClick={() => setShowInviteModal(false)} className="w-full rounded-2xl py-4 bg-slate-800 text-white hover:bg-slate-900 font-bold">
              Done
            </Button>
          </motion.div>
        </div>
      )}

      {/* Floating Host Request Approvals HUD (Only visible to the Host) */}
      {roomInfo?.creatorId === userData?.uid && pendingKnocks.length > 0 && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full font-sans">
          <AnimatePresence>
            {pendingKnocks.map((knock) => (
              <motion.div
                key={knock.id}
                initial={{ opacity: 0, y: 50, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
                className="bg-slate-900 border-2 border-indigo-400 text-slate-100 p-5 rounded-3xl shadow-2xl space-y-4 shadow-indigo-950/25"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-indigo-950 rounded-xl flex items-center justify-center border border-indigo-500 text-indigo-400 font-bold shrink-0">
                    {knock.displayName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h5 className="font-bold text-sm text-white font-sans">Entry Notification</h5>
                    <p className="text-xs text-slate-400 mt-1">
                      <span className="font-semibold text-indigo-300">{knock.displayName}</span> is requesting to join the room.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleResolveKnock(knock.id, false)}
                    className="flex-1 py-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-rose-400 hover:text-rose-350 text-xs font-bold border border-slate-700 transition-colors"
                  >
                    Deny
                  </button>
                  <button
                    onClick={() => handleResolveKnock(knock.id, true)}
                    className="flex-1 py-1.5 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-bold transition-transform hover:scale-103 shadow-md"
                  >
                    Accept
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      {/* Real-time, movable and adjustable Chat box for both public and private rooms */}
      <AppRoomChat roomId={roomId} userData={userData} />
    </div>
  );
}
