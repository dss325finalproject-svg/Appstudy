import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Trophy, Medal, User as UserIcon, Globe, Users, Search, Plus, X, 
  HelpCircle, Sparkles, Check, Flame, MessageSquare, ShieldAlert
} from 'lucide-react';
import { 
  db, collection, query, orderBy, limit, onSnapshot, getDocs, where,
  doc, updateDoc, handleFirestoreError, OperationType 
} from '../lib/firebase';
import { toast } from 'sonner';

interface AppLeaderboardProps {
  currentUserId: string;
  userData: any;
}

export default function AppLeaderboard({ currentUserId, userData }: AppLeaderboardProps) {
  const [activeTab, setActiveTab] = useState<'public' | 'friends'>('public');
  const [leaders, setLeaders] = useState<any[]>([]);
  const [friendsList, setFriendsList] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [optInPref, setOptInPref] = useState<'public' | 'friends'>('public');
  const [roomMates, setRoomMates] = useState<any[]>([]);

  // 1. Fetch user opt-in setting on active state load
  useEffect(() => {
    if (userData) {
      setOptInPref(userData.leaderboardPreference || 'public');
    }
  }, [userData]);

  // 2. Fetch all public leaders
  useEffect(() => {
    // Show users ordered by their total study time or points
    // Let's filter to only show public if they opted in
    const q = query(
      collection(db, 'leaderboard'), 
      orderBy('totalStudyTime', 'desc'), 
      limit(50)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      
      // If a user has chosen 'friends' preference, we still want to keep them visible to friends, 
      // but let's honor privacy options: filter out any user who explicitly opted out of public unless it's current user
      data = data.filter(user => {
        if (user.id === currentUserId) return true;
        // if user has opted to be purely private or friends-only, we check their private setting
        return user.leaderboardPreference !== 'friends';
      });
      
      setLeaders(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'leaderboard');
    });
    return () => unsubscribe();
  }, [currentUserId]);

  // 3. Fetch/Aggregate Room Mates from user's joined study rooms
  useEffect(() => {
    // Let's query rooms and find any rooms where this user could be a creator or has members
    const roomsRef = collection(db, 'rooms');
    const unsubRooms = onSnapshot(roomsRef, async (snapshot) => {
      try {
        const roomsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
        const userMatchedRooms = roomsList.filter(room => {
          return room.creatorId === currentUserId || sessionStorage.getItem(`active_room_${room.id}`) === 'true';
        });

        // For each matched room, grab its members to seed the community board
        const memberUids = new Set<string>();
        for (const room of userMatchedRooms) {
          try {
            const membersSnap = await getDocs(collection(db, `rooms/${room.id}/members`));
            membersSnap.docs.forEach(docSnap => {
              const mData = docSnap.data();
              if (mData.uid && mData.uid !== currentUserId) {
                memberUids.add(mData.uid);
              }
            });
          } catch (e) {
            // Ignore minor subcollection permission issues
          }
        }

        if (memberUids.size > 0) {
          // Fetch their leaderboard stats
          const tempRoomMates: any[] = [];
          for (const uid of Array.from(memberUids)) {
            const lSnap = await getDocs(query(collection(db, 'leaderboard'), where('__name__', '==', uid)));
            if (!lSnap.empty) {
              tempRoomMates.push({ id: uid, ...lSnap.docs[0].data() });
            }
          }
          setRoomMates(tempRoomMates);
        }
      } catch (error) {
        console.error("Error aggregating room mates:", error);
      }
    });

    return () => unsubRooms();
  }, [currentUserId]);

  // 4. Fetch details of saved friends
  useEffect(() => {
    if (!userData?.friends || userData.friends.length === 0) {
      setFriendsList([]);
      return;
    }

    const fetchFriends = async () => {
      try {
        const uids = userData.friends as string[];
        const tempFriends: any[] = [];

        for (const uid of uids) {
          const lSnap = await getDocs(query(collection(db, 'leaderboard'), where('__name__', '==', uid)));
          if (!lSnap.empty) {
            tempFriends.push({ id: uid, ...lSnap.docs[0].data() });
          } else {
            // Fallback default details
            tempFriends.push({ id: uid, displayName: 'Classmate', totalStudyTime: 0 });
          }
        }
        setFriendsList(tempFriends);
      } catch (error) {
        console.error("Error fetching friends:", error);
      }
    };

    fetchFriends();
  }, [userData?.friends]);

  // Handle Search for classmates
  const handleSearchClassmates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    
    try {
      const q = query(
        collection(db, 'leaderboard'),
        orderBy('displayName'),
        limit(20)
      );
      const snapshot = await getDocs(q);
      const allUsers = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Filter by display name locally to accommodate partial text matches
      const filtered = allUsers.filter((u: any) => 
        u.displayName && 
        u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        u.id !== currentUserId
      );

      setSearchResults(filtered);
      if (filtered.length === 0) {
        toast.info("No participants found matching that nickname.");
      }
    } catch (error) {
      toast.error("Failed to query participants.");
    } finally {
      setIsSearching(false);
    }
  };

  // Add friend interaction
  const handleAddFriend = async (friendId: string, displayName: string) => {
    if (!userData) return;
    const currentFriends = userData.friends || [];
    if (currentFriends.includes(friendId)) {
      toast.info(`${displayName} is already in your Friend Circle.`);
      return;
    }

    const updatedFriends = [...currentFriends, friendId];
    try {
      const userRef = doc(db, 'users', currentUserId);
      await updateDoc(userRef, { friends: updatedFriends });
      toast.success(`Successfully added ${displayName} to your study circle!`);
      setSearchQuery('');
      setSearchResults([]);
    } catch (error) {
      toast.error("Failed to add classmate.");
    }
  };

  // Remove friend interaction
  const handleRemoveFriend = async (friendId: string, displayName: string) => {
    if (!userData) return;
    const currentFriends = userData.friends || [];
    const updatedFriends = currentFriends.filter((id: string) => id !== friendId);

    try {
      const userRef = doc(db, 'users', currentUserId);
      await updateDoc(userRef, { friends: updatedFriends });
      toast.success(`Removed ${displayName} from your study circle.`);
    } catch (error) {
      toast.error("Failed to update study circle.");
    }
  };

  // Toggle user public/private leaderboard preferences
  const handlePreferenceChange = async (preference: 'public' | 'friends') => {
    try {
      setOptInPref(preference);
      const userRef = doc(db, 'users', currentUserId);
      await updateDoc(userRef, { leaderboardPreference: preference });

      // Also update in leaderboard collection if it exists
      const lRef = doc(db, 'leaderboard', currentUserId);
      await updateDoc(lRef, { leaderboardPreference: preference }).catch(() => {});

      toast.success(
        preference === 'public' 
          ? "You are now ranking on the Public Leaderboard!" 
          : "Rankings updated. You are now placed on Friends-Only boards."
      );
    } catch (error) {
      toast.error("Failed to update preference.");
    }
  };

  // Convert study seconds into clean layout display
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  // Compute points
  const getPoints = (leader: any) => {
    if (leader.id === currentUserId) return userData?.points || 0;
    return leader.points || Math.floor((leader.totalStudyTime || 0) / 60) * 10;
  };

  // RENDER SELECTION CHUNK (Friends vs Public query union)
  const displayLeaders = activeTab === 'public' 
    ? leaders 
    : (() => {
        // Create unique map of friends + room mates + self
        const map = new Map<string, any>();
        
        // Add self
        map.set(currentUserId, {
          id: currentUserId,
          displayName: userData?.displayName || 'You',
          photoURL: userData?.photoURL,
          totalStudyTime: userData?.totalStudyTime || 0,
          points: userData?.points || 0
        });

        // Add actual teammates
        roomMates.forEach(r => map.set(r.id, r));

        // Add explicit friends
        friendsList.forEach(f => map.set(f.id, f));

        return Array.from(map.values()).sort((a, b) => b.totalStudyTime - a.totalStudyTime);
      })();

  // Find current user's ranking in the current display set
  const currentUserRankIndex = displayLeaders.findIndex(item => item.id === currentUserId);
  const currentUserRank = currentUserRankIndex !== -1 ? currentUserRankIndex + 1 : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 px-1 py-2 font-sans animate-fadeIn">
      {/* 1. Header with Stats Summary Banner */}
      <div className="bg-gradient-to-r from-indigo-100 via-indigo-50 to-white border border-indigo-200/50 rounded-[2.5rem] p-6 sm:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-sm">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-800 flex items-center gap-3">
            <Trophy className="h-9 w-9 text-yellow-500 drop-shadow-sm animate-bounce" />
            Rankings & Standings
          </h2>
          <p className="text-slate-500 mt-1 text-sm md:text-base font-medium">Compare focus milestones, level up with study groups, and claim the podium.</p>
        </div>

        {/* Current status chip */}
        <div className="flex gap-4 w-full md:w-auto self-stretch md:self-auto bg-white/75 backdrop-blur-md p-4 rounded-3xl border border-indigo-50 shadow-sm">
          <div className="flex-1 md:flex-none text-center px-4">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Your Points</p>
            <p className="text-2xl font-black text-indigo-600 font-mono mt-1">★ {userData?.points || 0}</p>
          </div>
          <div className="h-10 w-px bg-slate-100 self-center" />
          <div className="flex-1 md:flex-none text-center px-4">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Rank</p>
            <p className="text-xl font-black text-indigo-550 text-indigo-650 mt-1.5 flex items-center justify-center gap-1">
              <Badge className="bg-indigo-500 text-white font-extrabold text-xs py-0.5 rounded-full px-2.5">
                #{currentUserRank || '-'}
              </Badge>
            </p>
          </div>
        </div>
      </div>

      {/* 2. Privacy Board Preference Option Card */}
      <Card className="border-indigo-100 bg-indigo-50/50 shadow-sm rounded-3xl overflow-hidden p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1">
            <h3 className="font-extrabold text-slate-800 flex items-center gap-2 text-base">
              <ShieldAlert className="w-5 h-5 text-indigo-500" />
              Leaderboard Visibility & Circle Choice
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Would you like to participate on the Public Board or compare solely within your private friend group?
            </p>
          </div>

          <div className="grid grid-cols-2 bg-white/90 p-1.5 rounded-2xl border border-indigo-100 w-full md:w-auto shrink-0">
            <button
              onClick={() => handlePreferenceChange('public')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                optInPref === 'public' 
                  ? 'bg-indigo-500 text-white shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              🌐 Public
            </button>
            <button
              onClick={() => handlePreferenceChange('friends')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                optInPref === 'friends' 
                  ? 'bg-indigo-500 text-white shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              🤝 Friends & Rooms
            </button>
          </div>
        </div>
      </Card>

      {/* 3. Filter Options: Public vs Friend Board Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        {/* Toggle Option Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-2xl self-start w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('public')}
            className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'public' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Globe className="w-4 h-4 text-indigo-500" />
            Public Leaderboard
          </button>
          <button
            onClick={() => setActiveTab('friends')}
            className={`flex-1 sm:flex-none px-6 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'friends' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4 text-indigo-500" />
            Classmates & Friends ({roomMates.length + friendsList.length})
          </button>
        </div>

        {/* 4. Friends Search Form (Render only on Friends tab) */}
        {activeTab === 'friends' && (
          <form onSubmit={handleSearchClassmates} className="flex gap-2 w-full sm:w-80">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Find classmates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 rounded-xl text-xs h-10 border-slate-205 focus-visible:ring-indigo-500 focus-visible:border-indigo-500 bg-white"
              />
            </div>
            <Button 
              type="submit" 
              className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl h-10 px-4 text-xs font-bold shrink-0"
              disabled={isSearching}
            >
              Search
            </Button>
          </form>
        )}
      </div>

      {/* 5. Classmate search result panel */}
      {activeTab === 'friends' && searchResults.length > 0 && (
        <Card className="border-dashed border-2 border-indigo-200 bg-indigo-50/20 p-4 rounded-3xl space-y-3 animate-slideIn">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-indigo-905 text-indigo-700 uppercase tracking-wider">Search Results</h4>
            <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full" onClick={() => setSearchResults([])}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {searchResults.map((user: any) => (
              <div key={user.id} className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-100 shadow-xs">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.photoURL} />
                    <AvatarFallback><UserIcon /></AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-xs font-bold text-slate-800">{user.displayName}</p>
                    <p className="text-[10px] text-slate-400 font-medium">Ranked #{leaders.findIndex(l => l.id === user.id) + 1}</p>
                  </div>
                </div>
                <Button 
                  onClick={() => handleAddFriend(user.id, user.displayName)}
                  className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 text-[10px] font-bold rounded-xl px-2.5 py-1 h-7"
                >
                  <Plus className="w-3 h-3 mr-1" /> Add
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 6. Leaderboard Standings Table display */}
      <Card className="border-slate-150 border rounded-[2rem] shadow-xl overflow-hidden bg-white">
        <CardHeader className="bg-indigo-600 text-white pb-6 pt-7 select-none">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                {activeTab === 'public' ? <Globe className="w-5 h-5 text-indigo-300" /> : <Users className="w-5 h-5 text-indigo-300" />}
                {activeTab === 'public' ? 'Public Lounge Leaders' : 'Study Circle Competitors'}
              </CardTitle>
              <CardDescription className="text-indigo-100 text-xs mt-1">
                {activeTab === 'public' 
                  ? 'Active study community ranking currently set to Public visibility' 
                  : 'Classmates you follow plus any active peers inside your study rooms.'}
              </CardDescription>
            </div>
            <Badge className="bg-indigo-500 text-white border border-indigo-400">
              {displayLeaders.length} Participant{displayLeaders.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="bg-white p-2">
            {displayLeaders.length === 0 ? (
              <div className="py-16 text-center text-slate-400 space-y-3">
                <Users className="w-12 h-12 mx-auto text-slate-300 stroke-[1.5]" />
                <div>
                  <p className="text-sm font-bold text-slate-600">Your Study Circle is empty!</p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-0.5 leading-normal">
                    Find and add classmate friends above, or jump into a public Study Lounge to add study companion rankings automatically!
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100/70 p-2 space-y-1">
                {displayLeaders.map((leader, index) => {
                  const pointsEarned = getPoints(leader);
                  const isSelf = leader.id === currentUserId;
                  const canDeleteFriend = activeTab === 'friends' && !isSelf && userData?.friends?.includes(leader.id);

                  return (
                    <div 
                      key={leader.id} 
                      className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${
                        isSelf 
                          ? 'bg-indigo-50/70 border border-indigo-100' 
                          : 'hover:bg-slate-50/50'
                      }`}
                    >
                      {/* Rank Indicator */}
                      <div className="w-8 flex justify-center text-sm font-black select-none shrink-0 text-slate-400">
                        {index === 0 ? (
                          <div className="bg-yellow-100 text-yellow-600 p-2 rounded-xl">
                            <Medal className="h-4 w-4" />
                          </div>
                        ) : index === 1 ? (
                          <div className="bg-slate-100 text-slate-500 p-2 rounded-xl">
                            <Medal className="h-4 w-4" />
                          </div>
                        ) : index === 2 ? (
                          <div className="bg-amber-100 text-amber-700 p-2 rounded-xl">
                            <Medal className="h-4 w-4" />
                          </div>
                        ) : (
                          `${index + 1}`
                        )}
                      </div>

                      {/* Avatar */}
                      <Avatar className="h-11 w-11 border-2 border-white shadow-sm shrink-0">
                        <AvatarImage src={leader.photoURL} />
                        <AvatarFallback><UserIcon /></AvatarFallback>
                      </Avatar>

                      {/* Profile Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`font-bold truncate text-sm sm:text-base ${isSelf ? 'text-indigo-900 font-extrabold' : 'text-slate-700'}`}>
                            {leader.displayName || 'Anonymous'}
                          </p>
                          {isSelf && (
                            <Badge className="bg-indigo-100 text-indigo-700 font-extrabold text-[10px] hover:bg-indigo-100">
                              You
                            </Badge>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>★ {pointsEarned} Points</span>
                          <span className="text-slate-300">•</span>
                          <span>{formatTime(leader.totalStudyTime || 0)} hours</span>
                        </p>
                      </div>

                      {/* Right Hand Side interactions & scores */}
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <p className="font-mono font-black text-indigo-600 text-base sm:text-lg">
                            {formatTime(leader.totalStudyTime || 0)}
                          </p>
                          <p className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                            Total focus time
                          </p>
                        </div>

                        {/* Remove classmate button only on Friend List view */}
                        {canDeleteFriend && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveFriend(leader.id, leader.displayName)}
                            className="h-8 w-8 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg"
                            title="Remove friend"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
