import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Users, 
  Plus, 
  LogIn, 
  Lock, 
  RefreshCcw, 
  DoorOpen, 
  Search,
  BookOpen,
  ArrowRight,
  Trophy,
  User as UserIcon,
  HelpCircle,
  Share2,
  Copy,
  Check,
  Globe,
  Tag,
  Code,
  Heart,
  Scale,
  Sparkles,
  Hash
} from 'lucide-react';
import { db, collection, query, onSnapshot, addDoc, serverTimestamp, doc, setDoc, getDoc, orderBy, handleFirestoreError, OperationType, deleteDoc } from '../lib/firebase';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';

const DEFAULT_PUBLIC_LOUNGES = [
  { id: 'lounge_cs', name: 'Computer Science Lounge', tag: 'Computer Science', isPrivate: false, password: '' },
  { id: 'lounge_biology', name: 'Biology Hub', tag: 'Biology & Medicine', isPrivate: false, password: '' },
  { id: 'lounge_business', name: 'Business & Economics Hub', tag: 'Business & Economics', isPrivate: false, password: '' },
  { id: 'lounge_math', name: 'Mathematics Plaza', tag: 'Mathematics', isPrivate: false, password: '' },
  { id: 'lounge_arts', name: 'Literature & Arts Saloon', tag: 'Arts & Literature', isPrivate: false, password: '' },
];

const SUBJECT_TAGS = [
  'General Studying',
  'Computer Science',
  'Biology & Medicine',
  'Business & Economics',
  'Mathematics',
  'Arts & Literature',
  'Chemistry & Physics',
  'Engineering',
  'Psychology & Sociology'
];

interface AppLobbyProps {
  userData: any;
  onJoinRoom: (roomId: string) => void;
}

function RoomMemberCount({ roomId }: { roomId: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const membersRef = collection(db, `rooms/${roomId}/members`);
    const unsubscribe = onSnapshot(membersRef, (snapshot) => {
      let activeCount = 0;
      const now = Date.now();
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        const lastActive = data.lastActive?.toMillis ? data.lastActive.toMillis() : 0;
        if (now - lastActive < 120000) {
          activeCount++;
        }
      });
      setCount(activeCount);
    }, (err) => {
      console.error("Error reading room members count:", err);
    });
    return () => unsubscribe();
  }, [roomId]);

  return (
    <span className="inline-flex items-center gap-1.5 bg-slate-100/80 text-slate-600 px-2.5 py-1 rounded-full text-xs font-bold border border-slate-200">
      👤 {count}/10
    </span>
  );
}

export default function AppLobby({ userData, onJoinRoom }: AppLobbyProps) {
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  
  // Custom filter for Public Lounges
  const [selectedTagFilter, setSelectedTagFilter] = useState('All');

  // Knock State for private rooms
  const [knockStatus, setKnockStatus] = useState<'idle' | 'pending' | 'accepted' | 'denied'>('idle');

  // Listen to join requests (Knocks) status in real-time
  useEffect(() => {
    if (!showJoinModal || !userData) {
      setKnockStatus('idle');
      return;
    }

    const knockRef = doc(db, `rooms/${showJoinModal}/knocks`, userData.uid);
    const unsubscribe = onSnapshot(knockRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setKnockStatus(data.status);

        if (data.status === 'accepted') {
          toast.success("Host approved your request! Entering room...");
          sessionStorage.setItem(`knock_accepted_${showJoinModal}`, 'true');
          onJoinRoom(showJoinModal);
          setShowJoinModal(null);
          setKnockStatus('idle');
        } else if (data.status === 'denied') {
          toast.error("The host declined your request.");
        }
      } else {
        setKnockStatus('idle');
      }
    }, (error) => {
      console.error("Error listening to knock status:", error);
    });

    return () => unsubscribe();
  }, [showJoinModal, userData]);

  const handleRequestToJoin = async () => {
    if (!showJoinModal || !userData) return;
    try {
      setKnockStatus('pending');
      const knockRef = doc(db, `rooms/${showJoinModal}/knocks`, userData.uid);
      await setDoc(knockRef, {
        userId: userData.uid,
        displayName: userData.displayName || 'Anonymous User',
        photoURL: userData.photoURL || '',
        status: 'pending',
        createdAt: serverTimestamp()
      });
      toast.info("Sent join request to host. Please wait...");
    } catch (error) {
      console.error("Error sending join request:", error);
      toast.error("Failed to make join request.");
      setKnockStatus('idle');
    }
  };

  const handleCloseJoinModal = async () => {
    if (showJoinModal && userData) {
      try {
        const knockRef = doc(db, `rooms/${showJoinModal}/knocks`, userData.uid);
        await deleteDoc(knockRef);
      } catch (err) {
        console.error("Clean knock error:", err);
      }
    }
    setShowJoinModal(null);
    setJoinPassword('');
    setKnockStatus('idle');
  };

  // Create Room State
  const [isPrivate, setIsPrivate] = useState(true);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomPIN, setNewRoomPIN] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('General Studying');

  // Newly Created Room Success Overlay info
  const [createdRoomInfo, setCreatedRoomInfo] = useState<{
    id: string;
    name: string;
    password?: string;
    inviteToken?: string;
    isPrivate: boolean;
  } | null>(null);

  const [copiedLink, setCopiedLink] = useState(false);

  // Join Room State
  const [joinPassword, setJoinPassword] = useState('');

  // 1. Seed Always-Open lounges on mount
  useEffect(() => {
    const seedLounges = async () => {
      for (const lounge of DEFAULT_PUBLIC_LOUNGES) {
        try {
          const loungeRef = doc(db, 'rooms', lounge.id);
          const snap = await getDoc(loungeRef);
          if (!snap.exists()) {
            await setDoc(loungeRef, {
              name: lounge.name,
              password: '',
              isPrivate: false,
              inviteToken: '',
              tag: lounge.tag,
              creatorId: 'system',
              createdAt: serverTimestamp()
            });
          }
        } catch (error) {
          console.error("Error seeding lounge is normal if permission constraints apply during initial load", error);
        }
      }
    };
    seedLounges();
  }, []);

  // 2. Query rooms list
  useEffect(() => {
    const q = query(collection(db, 'rooms'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const roomList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRooms(roomList);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'rooms');
    });

    return () => unsubscribe();
  }, []);

  // 3. Auto-generate PIN whenever modal opens or switches to private
  useEffect(() => {
    if (showCreateModal && isPrivate && !newRoomPIN) {
      generate4DigitPIN();
    }
  }, [showCreateModal, isPrivate]);

  const generate4DigitPIN = () => {
    const pin = Math.floor(1000 + Math.random() * 9000).toString();
    setNewRoomPIN(pin);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName) {
      toast.error("Please provide a name for the room");
      return;
    }
    
    if (isPrivate && (!newRoomPIN || newRoomPIN.length !== 4 || !/^\d{4}$/.test(newRoomPIN))) {
      toast.error("PIN must be exactly 4 digits");
      return;
    }

    try {
      const inviteToken = isPrivate ? Math.random().toString(36).substring(2, 12) : "";
      
      const docRef = await addDoc(collection(db, 'rooms'), {
        name: newRoomName,
        password: isPrivate ? newRoomPIN : "",
        isPrivate: isPrivate,
        inviteToken: inviteToken,
        tag: isPrivate ? "" : selectedSubject,
        creatorId: userData.uid,
        createdAt: serverTimestamp(),
      });
      
      toast.success("Room created successfully!");
      
      // Save details for success feedback screen
      setCreatedRoomInfo({
        id: docRef.id,
        name: newRoomName,
        password: isPrivate ? newRoomPIN : undefined,
        inviteToken: isPrivate ? inviteToken : undefined,
        isPrivate: isPrivate
      });

      // Clear standard form parameters
      setNewRoomName('');
      setNewRoomPIN('');
      setIsPrivate(true);
      setSelectedSubject('General Studying');
      setShowCreateModal(false);
    } catch (error) {
      console.error("Error creating room:", error);
      toast.error("Failed to create room");
      handleFirestoreError(error, OperationType.CREATE, 'rooms');
    }
  };

  const handleJoinRoomClick = (room: any) => {
    // 1. If public, bypass immediately
    const isPublic = !room.isPrivate || !room.password;
    
    // 2. If valid invite token stored in sessionStorage, bypass!
    const savedToken = sessionStorage.getItem(`invite_token_${room.id}`);
    const hasValidToken = savedToken && room.inviteToken && savedToken === room.inviteToken;

    if (isPublic || hasValidToken) {
      toast.success(`Joined ${room.name}`);
      onJoinRoom(room.id);
    } else {
      // 3. Needs password check
      setJoinPassword('');
      setShowJoinModal(room.id);
    }
  };

  const handleJoinPINSubmit = (room: any) => {
    if (joinPassword === room.password) {
      toast.success(`Access granted! Entering room.`);
      setShowJoinModal(null);
      onJoinRoom(room.id);
    } else {
      toast.error("Incorrect PIN password");
    }
  };

  const getSubjectStyle = (tag: string) => {
    switch (tag?.toLowerCase()) {
      case 'computer science':
        return {
          bg: 'bg-indigo-50/70 hover:bg-indigo-100/70 border-indigo-200/60 hover:border-indigo-300',
          badge: 'bg-indigo-100 text-indigo-700 border-indigo-200',
          textColor: 'text-indigo-900',
          icon: <Code className="w-5 h-5 text-indigo-600" />
        };
      case 'biology':
      case 'biology & medicine':
        return {
          bg: 'bg-emerald-50/70 hover:bg-emerald-100/70 border-emerald-200/60 hover:border-emerald-300',
          badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
          textColor: 'text-emerald-900',
          icon: <Heart className="w-5 h-5 text-emerald-600" />
        };
      case 'business':
      case 'business & economics':
        return {
          bg: 'bg-amber-50/70 hover:bg-amber-100/70 border-amber-200/60 hover:border-amber-300',
          badge: 'bg-amber-100 text-amber-700 border-amber-200',
          textColor: 'text-amber-900',
          icon: <Scale className="w-5 h-5 text-amber-600" />
        };
      case 'mathematics':
        return {
          bg: 'bg-purple-50/70 hover:bg-purple-100/70 border-purple-200/60 hover:border-purple-300',
          badge: 'bg-purple-100 text-purple-700 border-purple-200',
          textColor: 'text-purple-900',
          icon: <Sparkles className="w-5 h-5 text-purple-600" />
        };
      case 'arts & literature':
        return {
          bg: 'bg-rose-50/70 hover:bg-rose-100/70 border-rose-200/60 hover:border-rose-300',
          badge: 'bg-rose-100 text-rose-700 border-rose-200',
          textColor: 'text-rose-900',
          icon: <BookOpen className="w-5 h-5 text-rose-600" />
        };
      default:
        return {
          bg: 'bg-slate-50 hover:bg-slate-100',
          badge: 'bg-slate-200/80 text-slate-800 border-slate-300',
          border: 'border-slate-200 hover:border-slate-300',
          textColor: 'text-slate-800',
          icon: <Tag className="w-5 h-5 text-slate-500" />
        };
    }
  };

  const copyInviteToClipboard = (roomId: string, token: string) => {
    const inviteLink = `${window.location.origin}/?room=${roomId}&token=${token}`;
    navigator.clipboard.writeText(inviteLink);
    setCopiedLink(true);
    toast.success("Invite link copied!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Group rooms
  const publicRooms = rooms.filter(r => !r.isPrivate || !r.password);
  const privateRooms = rooms.filter(r => r.isPrivate && r.password);

  // Filtered public lounges
  const filteredPublicRooms = selectedTagFilter === 'All' 
    ? publicRooms 
    : publicRooms.filter(r => r.tag === selectedTagFilter);

  return (
    <div className="space-y-8 max-w-5xl mx-auto p-4">
      {/* Header section with Create Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/75 backdrop-blur-sm p-6 rounded-[2rem] border-4 border-slate-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3 text-slate-800">
            <BookOpen className="w-8 h-8 text-indigo-500" />
            Study Lounges & Rooms
          </h1>
          <p className="text-slate-500 mt-1">Meet peers in default public lounges or form cooperative private rooms.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setShowHelp(true)}
            className="rounded-full w-12 h-12 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50"
          >
            <HelpCircle className="w-6 h-6" />
          </Button>
          <Button 
            onClick={() => {
              setNewRoomName('');
              generate4DigitPIN();
              setIsPrivate(true);
              setShowCreateModal(true);
            }}
            className="rounded-full px-8 py-6 text-lg bg-indigo-500 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-150 transition-all font-semibold"
          >
            <Plus className="w-6 h-6 mr-2" />
            Create Room
          </Button>
        </div>
      </div>

      {/* 2. PUBLIC STUDY LOUNGES SECTION */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-2 border-b-2 border-slate-100 pb-3">
          <div>
            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
              <Globe className="w-6 h-6 text-indigo-500" />
              Public Study Lounges
            </h2>
            <p className="text-sm text-slate-400">Default and custom rooms. No password required.</p>
          </div>

          {/* Filtering pills */}
          <div className="flex gap-1.5 items-center overflow-x-auto max-w-full py-1 custom-scrollbar shrink-0">
            <button
              onClick={() => setSelectedTagFilter('All')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                selectedTagFilter === 'All' 
                ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-100' 
                : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              All Majors
            </button>
            {SUBJECT_TAGS.filter(t => t !== 'General Studying').map((tagName) => (
              <button
                key={tagName}
                onClick={() => setSelectedTagFilter(tagName)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  selectedTagFilter === tagName 
                  ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-100' 
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {tagName}
              </button>
            ))}
          </div>
        </div>

        {/* Public lounges grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="h-44 bg-slate-100 animate-pulse rounded-3xl" />
            ))
          ) : filteredPublicRooms.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 bg-white/30 rounded-3xl border-2 border-dashed border-slate-200 p-6">
              <DoorOpen className="w-12 h-12 mx-auto mb-2 opacity-20" />
              <p className="text-base font-semibold">No active lounges in this category</p>
              <p className="text-xs">Create a new public study lounge for {selectedTagFilter} to start!</p>
            </div>
          ) : (
            filteredPublicRooms.map((room) => {
              const styles = getSubjectStyle(room.tag || '');
              return (
                <motion.div
                  key={room.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.15 }}
                  whileHover={{ y: -4 }}
                >
                  <Card className={`rounded-3xl border-2 shadow-sm transition-all h-full ${styles.border} ${styles.bg}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between flex-wrap gap-2 bg-slate-50/20">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold border ${styles.badge}`}>
                            {room.tag || 'General'}
                          </span>
                          <span className="text-[10px] bg-emerald-50 text-emerald-750 text-emerald-600 border border-emerald-200/65 px-2.5 py-0.5 rounded-full font-extrabold flex items-center gap-1">
                            🌐 Public
                          </span>
                        </div>
                        <RoomMemberCount roomId={room.id} />
                      </div>
                      <CardTitle className="text-xl font-bold flex items-center gap-2 mt-2">
                        {styles.icon}
                        <span className="truncate">{room.name}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-2 flex flex-col justify-between">
                      <p className="text-slate-500 text-xs mb-4">No PIN required. Jump right in to meet others and start quiet focused study.</p>
                      <Button 
                        onClick={() => handleJoinRoomClick(room)}
                        className="w-full rounded-2xl py-5 bg-white text-indigo-600 border border-slate-200 hover:bg-indigo-50 font-semibold"
                      >
                        Enter Lounge
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. PRIVATE STUDY ROOMS SECTION */}
      <div className="space-y-4 pt-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            <Lock className="w-6 h-6 text-indigo-500" />
            Private Study Rooms
          </h2>
          <p className="text-sm text-slate-400">Invited rooms with 4-digit PINs. Bypass via friends' invitation links.</p>
        </div>

        {/* Private rooms grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array(3).fill(0).map((_, i) => (
              <div key={i} className="h-44 bg-slate-100 animate-pulse rounded-3xl" />
            ))
          ) : privateRooms.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-400 bg-white/40 rounded-3xl border-4 border-dashed border-slate-100">
              <Lock className="w-16 h-16 mx-auto mb-4 opacity-15" />
              <p className="text-lg font-medium text-slate-600">No custom spaces created just yet.</p>
              <p className="text-sm mt-1">Generate a private space with a 4-digit PIN lock and invite your group!</p>
            </div>
          ) : (
            privateRooms.map((room) => {
              const hasCookieBypass = sessionStorage.getItem(`invite_token_${room.id}`) === room.inviteToken;
              return (
                <motion.div
                  key={room.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.15 }}
                  whileHover={{ y: -4 }}
                >
                  <Card className="rounded-3xl border-4 border-slate-100 hover:border-indigo-100 transition-colors shadow-sm overflow-hidden h-full flex flex-col justify-between">
                    <CardHeader className="bg-slate-50/50 pb-4">
                      <CardTitle className="text-xl flex items-center justify-between">
                        <span className="truncate font-bold">{room.name}</span>
                        {hasCookieBypass ? (
                          <span className="text-[10px] bg-green-50 text-green-600 px-2 py-0.5 rounded-full font-black flex items-center gap-1 border border-green-200">
                            ✓ Link Admitted
                          </span>
                        ) : (
                          <div className="p-1.5 bg-slate-100 rounded-lg">
                            <Lock className="w-4 h-4 text-slate-400" />
                          </div>
                        )}
                      </CardTitle>
                      <CardDescription className="flex items-center justify-between gap-1.5 mt-1 border-t border-slate-105/10 pt-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200/80 px-2.5 py-0.5 rounded-full font-extrabold flex items-center gap-1 uppercase tracking-wider">
                            🔒 Private
                          </span>
                        </div>
                        <RoomMemberCount roomId={room.id} />
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-5 flex-1 flex flex-col justify-end">
                      <Button 
                        onClick={() => handleJoinRoomClick(room)}
                        variant="outline"
                        className="w-full rounded-2xl py-6 border-2 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200"
                      >
                        Enter Room
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl p-8 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                <HelpCircle className="w-7 h-7 text-indigo-500" />
                Study Spaces FAQ
              </h2>
              <Button variant="ghost" size="icon" onClick={() => setShowHelp(false)} className="rounded-full">
                <RefreshCcw className="w-5 h-5 rotate-45 text-slate-400" />
              </Button>
            </div>

            <div className="space-y-4 text-slate-600 leading-relaxed text-sm">
              <div>
                <h4 className="font-bold text-slate-800">1. How do Public Lounges work?</h4>
                <p>Public lounges are organized by subject or major (e.g. Computer Science). They function without passwords so you can login and begin study with and meet peers immediately.</p>
              </div>

              <div>
                <h4 className="font-bold text-slate-800">2. What is the Link Invite System?</h4>
                <p>When you prepare a Private Room, you also receive an instant one-click Invite URL. Sending this link to classmates imports a secure password-bypass token so they enter instantly!</p>
              </div>

              <div>
                <h4 className="font-bold text-slate-800">3. Where is the room password or PIN?</h4>
                <p>Private study rooms now use simple 4-digit PIN values (like 5829) for straightforward coordination. Both creators and authorized members can review or reset this inside the active room environment.</p>
              </div>
            </div>

            <Button onClick={() => setShowHelp(false)} className="w-full rounded-xl py-4 bg-indigo-500 text-white hover:bg-slate-900 font-semibold mt-4">
              I Understand
            </Button>
          </motion.div>
        </div>
      )}

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100"
          >
            <div className="p-8 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-800">Create Study Space</h2>
                  <p className="text-slate-400 text-xs mt-0.5">Prepare a study ground for your quest.</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setShowCreateModal(false)} className="rounded-full">
                  <RefreshCcw className="w-5 h-5 rotate-45 text-slate-400" />
                </Button>
              </div>

              {/* Public vs Private toggle selector */}
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setIsPrivate(false)}
                  className={`py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${!isPrivate ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Globe className="w-4 h-4" />
                  Public Lounge
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrivate(true)}
                  className={`py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${isPrivate ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  <Lock className="w-4 h-4" />
                  Private Room
                </button>
              </div>
              
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="room-name" className="text-slate-600 ml-1 font-bold">Room Name</Label>
                  <Input 
                    id="room-name"
                    placeholder={isPrivate ? "E.g., Calc II Study Group" : "E.g., Advanced Coding Lounge"}
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    className="rounded-2xl py-6 border-2 focus:ring-indigo-500 text-base"
                    maxLength={30}
                    required
                  />
                </div>

                {!isPrivate ? (
                  /* Public Tag Select Dropdown */
                  <div className="space-y-2 animate-fadeIn">
                    <Label htmlFor="room-tag" className="text-slate-600 ml-1 font-bold flex items-center gap-1.5">
                      <Tag className="w-4 h-4 text-indigo-500" />
                      Select Subject / Major Category
                    </Label>
                    <select
                      id="room-tag"
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      className="w-full rounded-2xl px-4 py-3.5 border-2 border-slate-200 focus:ring-indigo-500 bg-white text-slate-700 text-sm font-medium"
                    >
                      {SUBJECT_TAGS.map((tag) => (
                        <option key={tag} value={tag}>
                          {tag}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-400 ml-1">This room becomes searchable on active major boards.</p>
                  </div>
                ) : (
                  /* Private auto PIN representation */
                  <div className="space-y-2 animate-fadeIn">
                    <div className="flex justify-between items-center ml-1">
                      <Label htmlFor="room-password" className="text-slate-600 font-bold flex items-center gap-1.5">
                        <Hash className="w-4 h-4 text-indigo-500" />
                        Auto-Generated PIN
                      </Label>
                      <button 
                        type="button"
                        onClick={generate4DigitPIN}
                        className="text-xs font-bold text-indigo-500 hover:text-indigo-600 flex items-center gap-1"
                      >
                        <RefreshCcw className="w-3 h-3" />
                        Generate New PIN
                      </button>
                    </div>
                    <Input 
                      id="room-password"
                      placeholder="4-digit pin"
                      value={newRoomPIN}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setNewRoomPIN(val);
                      }}
                      className="rounded-2xl py-6 border-2 focus:ring-indigo-500 text-center font-mono text-2xl tracking-[1em] pl-[1.1em] font-extrabold"
                      maxLength={4}
                      required
                    />
                    <p className="text-[10px] text-indigo-400 mt-1 ml-1">Classmates can view or use the copy invite link directly!</p>
                  </div>
                )}

                <Button type="submit" className="w-full rounded-2xl py-7 text-lg bg-indigo-500 hover:bg-indigo-600 text-white shadow-lg shadow-indigo-100 mt-4 transition-all active:scale-95 font-bold">
                  Create study ground
                </Button>
              </form>
            </div>
          </motion.div>
        </div>
      )}

      {/* Success Creation Invite Presentation Modal */}
      {createdRoomInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl p-8 space-y-6 text-center border-4 border-indigo-50"
          >
            <div className="w-20 h-20 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mx-auto shadow-md">
              <Sparkles className="w-10 h-10" />
            </div>

            <div>
              <span className="text-[10px] uppercase font-black tracking-widest text-indigo-500 bg-indigo-50 px-3 py-1 rounded-full">
                Quest Ready!
              </span>
              <h2 className="text-2xl font-black text-slate-800 mt-2">{createdRoomInfo.name} Created</h2>
              <p className="text-slate-400 text-xs mt-1">Classroom portal is live.</p>
            </div>

            {createdRoomInfo.isPrivate ? (
              <div className="space-y-3 bg-slate-50 p-5 rounded-3xl border border-slate-100 text-left">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1">
                    <Hash className="w-3.5 h-3.5 text-slate-400" />
                    Enter PIN
                  </div>
                  <div className="text-xl font-mono font-black text-slate-700 tracking-wider mt-1">{createdRoomInfo.password}</div>
                </div>

                <div className="border-t border-slate-200/60 pt-3">
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1 mb-2">
                    <Share2 className="w-3.5 h-3.5 text-slate-400" />
                    1-Click Invite Link
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="bg-white border rounded-xl px-3 py-2 text-xs flex-1 text-slate-400 truncate outline-none select-all"
                      value={`${window.location.origin}/?room=${createdRoomInfo.id}&token=${createdRoomInfo.inviteToken}`}
                      readOnly
                    />
                    <Button
                      onClick={() => createdRoomInfo.inviteToken && copyInviteToClipboard(createdRoomInfo.id, createdRoomInfo.inviteToken)}
                      className="px-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl"
                      size="sm"
                    >
                      {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                  <p className="text-[9px] text-indigo-500 font-bold mt-1.5">Classy bypass: Sharing this link automatically gets past PIN requisitions!</p>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 p-4 rounded-3xl border text-center">
                <span className="text-slate-500 text-xs">This is a public, always-open space. Peers can click join and collaborate instantly!</span>
              </div>
            )}

            <Button 
              onClick={() => {
                const id = createdRoomInfo.id;
                setCreatedRoomInfo(null);
                onJoinRoom(id);
              }}
              className="w-full rounded-2xl py-6 bg-slate-800 text-white hover:bg-slate-900 font-extrabold transition-all text-base shadow-lg shadow-slate-100"
            >
              Enter Study Ground
            </Button>
          </motion.div>
        </div>
      )}

      {/* Join Password Input Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100"
          >
            <div className="p-8 space-y-6">
              <div className="text-center space-y-1">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-2 border border-slate-100">
                  <Lock className="w-8 h-8 text-indigo-500" />
                </div>
                <h2 className="text-2xl font-black text-slate-800">Private Room Access</h2>
                <p className="text-slate-400 text-xs">This room is password-locked. Unlock with its PIN or request host entry.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {/* Option A: Enter PIN */}
                <div className="bg-slate-50/60 p-5 rounded-3xl border border-slate-150 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                      Option A
                    </span>
                    <h3 className="font-bold text-slate-800 text-sm mt-2">Enter PIN</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">If you know the room's 4-digit PIN, key it below:</p>
                  </div>

                  <div className="space-y-3 pt-4">
                    <Input 
                      type="text"
                      placeholder="PIN"
                      disabled={knockStatus === 'pending'}
                      value={joinPassword}
                      onChange={(e) => setJoinPassword(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const room = rooms.find(r => r.id === showJoinModal);
                          if (room) handleJoinPINSubmit(room);
                        }
                      }}
                      className="rounded-xl py-3 border-2 focus:ring-indigo-500 text-center text-lg font-mono tracking-[0.2em] font-extrabold bg-white h-11"
                    />
                    <Button 
                      disabled={knockStatus === 'pending'}
                      onClick={() => {
                        const room = rooms.find(r => r.id === showJoinModal);
                        if (room) handleJoinPINSubmit(room);
                      }}
                      className="w-full rounded-xl py-2 h-10 bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs"
                    >
                      Verify & Join
                    </Button>
                  </div>
                </div>

                {/* Option B: Knock / Request to Join */}
                <div className="bg-indigo-50/30 p-5 rounded-3xl border border-indigo-100 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                      Option B
                    </span>
                    <h3 className="font-bold text-slate-800 text-sm mt-2">Request Access</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">No password? Ask the host in-room to let you bypass the gate:</p>
                  </div>

                  <div className="space-y-3 pt-4 mt-auto">
                    {knockStatus === 'pending' ? (
                      <Button 
                        disabled
                        className="w-full rounded-xl py-2 h-10 bg-amber-500 hover:bg-amber-500 text-white font-bold text-xs animate-pulse cursor-not-allowed"
                      >
                        Pending Host Approval...
                      </Button>
                    ) : knockStatus === 'denied' ? (
                      <div className="space-y-2">
                        <div className="text-[10px] text-rose-500 font-bold text-center italic">The host declined your request.</div>
                        <Button 
                          onClick={handleRequestToJoin}
                          className="w-full rounded-xl py-2 h-10 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                        >
                          Request Again
                        </Button>
                      </div>
                    ) : (
                      <Button 
                        onClick={handleRequestToJoin}
                        className="w-full rounded-xl py-2 h-10 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-100"
                      >
                        Request to Join
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <Button 
                  variant="ghost" 
                  onClick={handleCloseJoinModal}
                  className="w-full rounded-xl py-4 font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                >
                  Cancel & Close
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
