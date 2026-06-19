import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShoppingBag, Check, Sparkles, Trophy, Sparkle, Shirt, Palette, Glasses } from 'lucide-react';
import { db, doc, updateDoc, handleFirestoreError, OperationType } from '../lib/firebase';
import { toast } from 'sonner';
import AppAnimalFigure from './AppAnimalFigure';
import AppCharacterPreview from './AppCharacterPreview';
import { motion, AnimatePresence } from 'motion/react';

const SHOP_CATEGORIES = [
  { id: 'all', name: 'All Items', icon: <ShoppingBag className="h-4 w-4" /> },
  { id: 'base', name: 'Buddies', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'headwear', name: 'Headwear', icon: <div className="h-4 w-4 rounded-full border-2 border-current" /> },
  { id: 'eyewear', name: 'Face & Eyewear', icon: <Glasses className="h-4 w-4" /> },
  { id: 'neckwear', name: 'Neck & Body', icon: <Shirt className="h-4 w-4" /> },
];

const SHOP_ITEMS = [
  // Animals (Bases)
  { id: 'bear', name: 'Bear Chum', price: 0, category: 'base', color: 'bg-[#FDF5EC]', description: 'A reliable, warm-hearted study companion.' },
  { id: 'tiger', name: 'Tiger Scout', price: 50, category: 'base', color: 'bg-[#FFFBE6]', description: 'For the brave explorers who scout new territories.' },
  { id: 'koala', name: 'Koala Calm', price: 75, category: 'base', color: 'bg-[#F4F7FA]', description: 'Mindful focus buddy that keeps things slow and steady.' },
  { id: 'cat', name: 'Cat Meow', price: 30, category: 'base', color: 'bg-[#FAF3EC]', description: 'Curious, nimble, and always alert in intense sessions.' },
  { id: 'bird', name: 'Sky Bird', price: 20, category: 'base', color: 'bg-[#FFFBE6]', description: 'A lightweight study assistant with soaring standards.' },
  { id: 'rooster', name: 'Early Rooster', price: 40, category: 'base', color: 'bg-[#FFF5F5]', description: 'Perfect for morning focus schedules and early risers.' },
  { id: 'pony', name: 'Pony Runner', price: 90, category: 'base', color: 'bg-[#FAF3EC]', description: 'Gallops through complex reading assignments with ease.' },
  { id: 'deer', name: 'Forest Deer', price: 110, category: 'base', color: 'bg-[#FAF3EC]', description: 'A graceful, quiet companion for library focus.' },
  { id: 'fox', name: 'Clever Fox', price: 150, category: 'base', color: 'bg-orange-50', description: 'Extremely clever and highly energetic focus pal.' },
  { id: 'rabbit', name: 'Bunny Hop', price: 60, category: 'base', color: 'bg-pink-50', description: 'Bouncing around looking for cute carrot facts.' },

  // Headwear (Hats)
  { id: 'sprout_leaf', name: 'Sprout Leaf', price: 30, category: 'headwear', color: 'bg-green-50', description: 'A tiny green plant stem that bounces on the animal\'s head.' },
  { id: 'strawberry_beret', name: 'Strawberry Beret', price: 60, category: 'headwear', color: 'bg-rose-50', description: 'A soft pink hat shaped like a strawberry with little seed details.' },
  { id: 'frog_bucket_hat', name: 'Frog Bucket Hat', price: 85, category: 'headwear', color: 'bg-emerald-50', description: 'A green bucket hat with two big frog eyes resting on top.' },
  { id: 'sleepy_nightcap', name: 'Sleepy Nightcap', price: 50, category: 'headwear', color: 'bg-blue-50', description: 'A long, striped pajama hat with a fuzzy pom-pom at the end.' },

  // Face & Eyewear (Accessories)
  { id: 'round_glasses', name: 'Oversized Round Glasses', price: 40, category: 'eyewear', color: 'bg-indigo-50', description: 'Large, wire-rimmed glasses that make the animal look studious.' },
  { id: 'star_shades', name: 'Star-Shaped Sunglasses', price: 70, category: 'eyewear', color: 'bg-yellow-50', description: 'Brightly colored, star-shaped shades for a fun look.' },
  { id: 'rosy_cheeks', name: 'Rosy Cheeks', price: 25, category: 'eyewear', color: 'bg-pink-50', description: 'Soft pink blush marks that appear just below the animal\'s eyes.' },

  // Neck & Body (Outfits)
  { id: 'red_scarf', name: 'Cozy Red Scarf', price: 55, category: 'neckwear', color: 'bg-red-50', description: 'A thick, wrapped winter scarf with fringed ends.' },
  { id: 'polka_bowtie', name: 'Polka-Dot Bowtie', price: 45, category: 'neckwear', color: 'bg-sky-50', description: 'A formal, oversized bowtie that sits right under the chin.' },
  { id: 'tiny_backpack', name: 'Tiny Backpack', price: 90, category: 'neckwear', color: 'bg-amber-50', description: 'A miniature school backpack equipped to the animal\'s back.' },

  // Legacy items for complete backwards compatibility
  { id: 'crown', name: 'Scholar Crown', price: 200, category: 'headwear', color: 'bg-yellow-100', description: 'The ultimate peak of academic achievements.' },
  { id: 'headphones', name: 'Focus Buds', price: 80, category: 'headwear', color: 'bg-indigo-100', description: 'Blocks out extraneous surrounding distractions.' },
  { id: 'wizard', name: 'Wisdom Hat', price: 120, category: 'headwear', color: 'bg-purple-100', description: 'Magical concentration and wisdom.' },
  { id: 'cap', name: 'Sporty Cap', price: 25, category: 'headwear', color: 'bg-emerald-100', description: 'A sporty companion cap for dynamic sprints.' },
  { id: 'beret', name: 'Artist Beret', price: 40, category: 'headwear', color: 'bg-red-100', description: 'Creative inspiration and style ideas.' },
  { id: 'beanie', name: 'Chill Beanie', price: 30, category: 'headwear', color: 'bg-slate-200', description: 'Relaxed focus for long read sessions.' },
  { id: 'suit', name: 'Logic Suit', price: 150, category: 'neckwear', color: 'bg-slate-300', description: 'Professional and formal examination gear.' },
  { id: 'cape', name: 'Hero Cape', price: 100, category: 'neckwear', color: 'bg-red-100', description: 'Unleashes superpowers of productivity.' },
  { id: 'overall', name: 'Craft Overalls', price: 70, category: 'neckwear', color: 'bg-blue-100', description: 'Tackle homework projects hands-on.' },
  { id: 'vest', name: 'Safari Vest', price: 55, category: 'neckwear', color: 'bg-amber-100', description: 'Always prepared for research field trips.' },
  { id: 'kimono', name: 'Zen Robe', price: 90, category: 'neckwear', color: 'bg-emerald-100', description: 'Peaceful zen attire for breathing control.' },
  { id: 'sweatshirt', name: 'Cozy Hoodie', price: 45, category: 'neckwear', color: 'bg-[#F4F7FA]', description: 'Casual soft comfort for late nights.' },
  { id: 'glasses', name: 'Reading Glasses', price: 30, category: 'eyewear', color: 'bg-indigo-50', description: 'See equations and summaries crystal clear.' },
  { id: 'pencil', name: 'Sketch Pencil', price: 20, category: 'eyewear', color: 'bg-yellow-50', description: 'Always ready to draw schematic charts.' },
  { id: 'book', name: 'Old Tome', price: 50, category: 'eyewear', color: 'bg-amber-100', description: 'Classic books filled with wisdom.' },
  { id: 'star', name: 'Shining Star', price: 300, category: 'eyewear', color: 'bg-yellow-50', description: 'Sheds magnificent light onto hard problems.' },
  { id: 'lamp', name: 'Smart Lamp', price: 65, category: 'eyewear', color: 'bg-orange-50', description: 'Keeps dark workspace well lit.' },
  { id: 'globe', name: 'Study Globe', price: 110, category: 'eyewear', color: 'bg-blue-50', description: 'Master international trivia easily.' },
  { id: 'coffee', name: 'Energy Mug', price: 40, category: 'eyewear', color: 'bg-[#FAF3EC]', description: 'Aromatic focus energy brew.' },
];

export default function AppShop({ userData }: { userData: any }) {
  const [buying, setBuying] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [shopView, setShopView] = useState<'buy' | 'wardrobe'>('buy');
  const [showPromptItem, setShowPromptItem] = useState<any | null>(null);

  const getEquipFields = (item: any) => {
    const fields: Record<string, string> = {};
    if (item.category === 'base') {
      fields.base = item.id;
    } else if (item.category === 'headwear' || item.category === 'hat') {
      fields.headwear = item.id;
      fields.hat = item.id;
    } else if (item.category === 'eyewear' || item.category === 'accessory') {
      fields.eyewear = item.id;
      fields.accessory = item.id;
    } else if (item.category === 'neckwear' || item.category === 'outfit') {
      fields.neckwear = item.id;
      fields.outfit = item.id;
    }
    return fields;
  };

  const handleBuy = async (item: any) => {
    if (!userData) return;
    if ((userData.points || 0) < item.price) {
      toast.error("Not enough points.");
      return;
    }
    setBuying(item.id);
    try {
      const userRef = doc(db, 'users', userData.uid);
      const newInventory = [...(userData.inventory || []), item.id];
      
      // Save directly to Wardrobe (inventory field in Firestore)
      await updateDoc(userRef, {
        points: userData.points - item.price,
        inventory: newInventory
      });
      
      toast.success(`${item.name} acquired successfully!`);
      // Open the instant Wear Now prompt
      setShowPromptItem(item);
    } catch (error) {
      toast.error("Purchase failed.");
      handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
    } finally {
      setBuying(null);
    }
  };

  const handleWearNow = async () => {
    if (!userData || !showPromptItem) return;
    try {
      const userRef = doc(db, 'users', userData.uid);
      const newEquipFields = getEquipFields(showPromptItem);
      const newCharacter = { ...userData.character, ...newEquipFields };

      await updateDoc(userRef, { character: newCharacter });
      toast.success(`Equipped ${showPromptItem.name} immediately! 🌟`);
    } catch (error) {
      toast.error("Equipping failed.");
      handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
    } finally {
      setShowPromptItem(null);
    }
  };

  const handleEquip = async (item: any) => {
    if (!userData) return;
    try {
      const userRef = doc(db, 'users', userData.uid);
      const newEquipFields = getEquipFields(item);
      const newCharacter = { ...userData.character, ...newEquipFields };

      await updateDoc(userRef, { character: newCharacter });
      toast.success(`${item.name} equipped.`);
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
    }
  };

  const handleUnequipCategory = async (category: string) => {
    if (!userData) return;
    try {
      const userRef = doc(db, 'users', userData.uid);
      const newCharacter = { ...userData.character };

      if (category === 'headwear') {
        newCharacter.headwear = 'none';
        newCharacter.hat = 'none';
      } else if (category === 'eyewear') {
        newCharacter.eyewear = 'none';
        newCharacter.accessory = 'none';
      } else if (category === 'neckwear') {
        newCharacter.neckwear = 'none';
        newCharacter.outfit = 'none';
      }

      await updateDoc(userRef, { character: newCharacter });
      toast.info(`Unequipped ${category} slot.`);
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
    }
  };

  // Filter items in the shop tab
  const filteredItems = SHOP_ITEMS.filter(item => {
    if (activeCategory === 'all') return true;
    if (activeCategory === 'headwear') return item.category === 'headwear' || item.category === 'hat';
    if (activeCategory === 'eyewear') return item.category === 'eyewear' || item.category === 'accessory';
    if (activeCategory === 'neckwear') return item.category === 'neckwear' || item.category === 'outfit';
    return item.category === activeCategory;
  });

  // Get current active id at each slot
  const isSlotActive = (item: any) => {
    if (item.category === 'base') {
      return (userData?.character?.base || 'bear') === item.id;
    }
    if (item.category === 'headwear' || item.category === 'hat') {
      return (userData?.character?.headwear === item.id) || (userData?.character?.hat === item.id);
    }
    if (item.category === 'eyewear' || item.category === 'accessory') {
      return (userData?.character?.eyewear === item.id) || (userData?.character?.accessory === item.id);
    }
    if (item.category === 'neckwear' || item.category === 'outfit') {
      return (userData?.character?.neckwear === item.id) || (userData?.character?.outfit === item.id);
    }
    return false;
  };

  return (
    <div className="space-y-8 pb-12 relative">
      {/* Wear Now Dialog Overlay */}
      <AnimatePresence>
        {showPromptItem && (
          <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white dark:bg-slate-900 rounded-[2rem] p-8 max-w-sm w-full border border-slate-100 dark:border-slate-800 shadow-2xl flex flex-col items-center text-center leading-relaxed"
            >
              <div className="w-20 h-20 rounded-2xl bg-yellow-50 dark:bg-yellow-950/40 flex items-center justify-center mb-5 border-2 border-yellow-100 dark:border-yellow-900">
                <Sparkles className="h-9 w-9 text-yellow-500 animate-pulse" />
              </div>
              <h3 className="text-2xl font-black tracking-tight mb-2">Wear Now?</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                You successfully acquired <span className="font-bold text-slate-800 dark:text-slate-200">{showPromptItem.name}</span>! Would you like to put it on your companion immediately?
              </p>
              <div className="flex flex-col gap-2.5 w-full">
                <Button 
                  className="w-full rounded-2xl h-11 font-black bg-primary text-primary-foreground hover:bg-primary/95 transition-all text-sm flex items-center justify-center gap-2"
                  onClick={handleWearNow}
                >
                  <Check className="h-5 w-5" /> Wear Now
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full rounded-2xl h-11 font-bold border-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all text-sm"
                  onClick={() => {
                    setShowPromptItem(null);
                    toast.success("Saved to your Wardrobe repository!");
                  }}
                >
                  Later (Save to Wardrobe)
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black tracking-tight mb-2">Accessory Shop</h2>
          <p className="text-slate-500 font-medium italic">Acquire beautiful styles and manage your companion wardrobe.</p>
        </div>
        <div className="flex items-center gap-6">
          {/* Points display */}
          <div className="flex items-center gap-3 bg-yellow-50 dark:bg-yellow-950/20 px-5 py-2.5 rounded-2xl border-2 border-yellow-100 dark:border-yellow-900/40 shadow-sm">
            <span className="text-xl font-black text-yellow-700 dark:text-yellow-400">{userData?.points || 0}</span>
            <span className="text-xs font-black uppercase tracking-widest text-yellow-600 dark:text-yellow-500">Points</span>
          </div>
        </div>
      </div>

      {/* Main subheader navigations tabs */}
      <div className="flex gap-1.5 p-1 bg-slate-100/80 dark:bg-slate-800 rounded-2xl w-full sm:max-w-xs border border-slate-200/50">
        <button
          onClick={() => setShopView('buy')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-extrabold text-sm transition-all duration-300 ${shopView === 'buy' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Buy Items
        </button>
        <button
          onClick={() => setShopView('wardrobe')}
          className={`flex-1 py-2.5 px-4 rounded-xl font-extrabold text-sm transition-all duration-300 ${shopView === 'wardrobe' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          My Wardrobe
        </button>
      </div>

      {shopView === 'buy' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2 pb-2">
            {SHOP_CATEGORIES.map((cat) => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? 'default' : 'ghost'}
                onClick={() => setActiveCategory(cat.id)}
                className={`rounded-xl h-10 px-5 font-bold transition-all ${activeCategory === cat.id ? 'shadow-md ring-2 ring-primary/20 bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                <span className="mr-2">{cat.icon}</span>
                {cat.name}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredItems.map((item) => {
              const isOwned = userData?.inventory?.includes(item.id);
              const isEquipped = isSlotActive(item);
              return (
                <Card key={item.id} className="group overflow-hidden border-2 border-slate-100 dark:border-slate-800 transition-all hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 rounded-[2rem] flex flex-col justify-between bg-card">
                  <div className={`h-40 ${item.color} flex items-center justify-center relative p-6 overflow-hidden`}>
                    <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle,currentColor_1px,transparent_1px)] bg-[size:10px_10px]" />
                    
                    {item.category === 'base' ? (
                      <div className="w-24 h-24 transform group-hover:scale-110 transition-transform drop-shadow-lg">
                        <AppAnimalFigure type={item.id as any} expression="happy" />
                      </div>
                    ) : (
                      <div className="w-24 h-24 transform group-hover:scale-110 transition-transform drop-shadow-lg flex items-center justify-center">
                        {/* High quality mini avatar displaying just this accessory on a bear buddy for visual preview! */}
                        <AppAnimalFigure type="bear" expression="happy" {...{ [item.category]: item.id }} className="w-20 h-20" />
                      </div>
                    )}
                    
                    {!isOwned && (
                      <div className="absolute top-3 right-3 font-semibold">
                        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-black tracking-widest text-[#B45309] border border-orange-200/50">
                          {item.price} PTS
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col justify-between p-6">
                    <div>
                      <CardTitle className="text-lg font-black tracking-tight">{item.name}</CardTitle>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 mb-2">
                        {item.category === 'base' ? 'Buddy Model' : item.category}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed line-clamp-3">{item.description}</p>
                    </div>
                    <div className="pt-4 mt-auto">
                      {isOwned ? (
                        <Button 
                          variant={isEquipped ? "secondary" : "outline"} 
                          className={`w-full rounded-2xl h-10 font-bold transition-all ${isEquipped ? 'opacity-75 bg-slate-100 border-slate-200' : 'hover:bg-primary/5 hover:text-primary'}`} 
                          onClick={() => handleEquip(item)} 
                          disabled={isEquipped}
                        >
                          {isEquipped ? <><Check className="mr-2 h-4 w-4" /> Equipped</> : 'Equip Piece'}
                        </Button>
                      ) : (
                        <Button 
                          className="w-full rounded-2xl h-10 font-black bg-slate-900 hover:bg-slate-800 text-white shadow-lg active:scale-95 transition-all" 
                          onClick={() => handleBuy(item)} 
                          disabled={buying === item.id}
                        >
                          {buying === item.id ? 'Unlocking...' : `Unlock for ${item.price} pts`}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        /* Wardrobe Management Subview */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-slate-800 dark:text-slate-100">
          {/* Left panel: Active character model live feedback */}
          <div className="md:col-span-1 space-y-6">
            <Card className="rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 p-6 flex flex-col items-center bg-slate-50/40 dark:bg-slate-900/40 shadow-inner">
              <h3 className="text-lg font-black mb-4 tracking-tight">Active Styling</h3>
              
              <div className="p-3 bg-white dark:bg-slate-900 rounded-[2.2rem] shadow-md border border-slate-200/40">
                <AppCharacterPreview character={userData?.character} size="lg" />
              </div>

              <div className="mt-6 w-full space-y-3">
                <div className="flex justify-between px-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <span>Slot Details</span>
                </div>
                <div className="bg-white/80 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs font-bold divide-y divide-slate-100 dark:divide-slate-800">
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-400">Buddy Breed:</span>
                    <span className="font-black text-indigo-600 dark:text-indigo-400 capitalize">{userData?.character?.base || 'bear'}</span>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-400">Headwear:</span>
                    {userData?.character?.headwear && userData.character.headwear !== 'none' ? (
                      <span className="font-black text-emerald-600 dark:text-emerald-400 capitalize flex items-center gap-1.5">
                        {userData.character.headwear.replace('_', ' ')}
                        <button onClick={() => handleUnequipCategory('headwear')} className="text-red-500 hover:text-red-700 text-[10px] font-black underline uppercase ml-1">Remove</button>
                      </span>
                    ) : (
                      <span className="text-slate-300 italic">None equipped</span>
                    )}
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-400">Face & Eyewear:</span>
                    {userData?.character?.eyewear && userData.character.eyewear !== 'none' ? (
                      <span className="font-black text-blue-600 dark:text-blue-400 capitalize flex items-center gap-1.5">
                        {userData.character.eyewear.replace('_', ' ')}
                        <button onClick={() => handleUnequipCategory('eyewear')} className="text-red-500 hover:text-red-700 text-[10px] font-black underline uppercase ml-1">Remove</button>
                      </span>
                    ) : (
                      <span className="text-slate-300 italic">None equipped</span>
                    )}
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span className="text-slate-400">Neck & Body:</span>
                    {userData?.character?.neckwear && userData.character.neckwear !== 'none' ? (
                      <span className="font-black text-rose-600 dark:text-rose-400 capitalize flex items-center gap-1.5">
                        {userData.character.neckwear.replace('_', ' ')}
                        <button onClick={() => handleUnequipCategory('neckwear')} className="text-red-500 hover:text-red-700 text-[10px] font-black underline uppercase ml-1">Remove</button>
                      </span>
                    ) : (
                      <span className="text-slate-300 italic">None equipped</span>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Right panel: Wardrobe Collections */}
          <div className="md:col-span-2 space-y-8">
            {['base', 'headwear', 'eyewear', 'neckwear'].map((slotKey) => {
              const ownedItemsInSlot = SHOP_ITEMS.filter(item => {
                const belongsToSlot = item.category === slotKey || 
                  (slotKey === 'headwear' && item.category === 'hat') ||
                  (slotKey === 'eyewear' && item.category === 'accessory') ||
                  (slotKey === 'neckwear' && item.category === 'outfit');
                
                return belongsToSlot && userData?.inventory?.includes(item.id);
              });

              return (
                <div key={slotKey} className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-2 border-slate-100 dark:border-slate-800">
                    <h4 className="text-lg font-black tracking-tight capitalize">
                      {slotKey === 'base' ? 'Buddies Available' : slotKey === 'eyewear' ? 'Face & Eyewear' : slotKey === 'neckwear' ? 'Neck & Body' : slotKey}
                    </h4>
                    <span className="text-xs font-black text-slate-400 tracking-wider">
                      {ownedItemsInSlot.length} items owned
                    </span>
                  </div>

                  {ownedItemsInSlot.length === 0 ? (
                    <div className="bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl py-8 px-4 text-center border-dashed border-2 border-slate-100 dark:border-slate-800">
                      <p className="text-sm text-slate-400 italic">No accessories acquired in this slot segment yet.</p>
                      <Button 
                        variant="link" 
                        className="text-xs font-bold text-indigo-500 mt-2 hover:no-underline"
                        onClick={() => {
                          setShopView('buy');
                          setActiveCategory(slotKey);
                        }}
                      >
                        Visit Accessory Shop to discover items
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {ownedItemsInSlot.map((item) => {
                        const isCurrentlyEquipped = isSlotActive(item);
                        return (
                          <div 
                            key={item.id} 
                            className={`p-4 rounded-3xl border-2 transition-all flex items-center justify-between ${
                              isCurrentlyEquipped 
                                ? 'border-indigo-500 bg-indigo-50/10' 
                                : 'border-slate-100 dark:border-slate-800 hover:border-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/50 flex-shrink-0 flex items-center justify-center p-1 relative">
                                {item.category === 'base' ? (
                                  <AppAnimalFigure type={item.id as any} expression="happy" className="w-full h-full" />
                                ) : (
                                  <AppAnimalFigure type="bear" expression="happy" {...{ [item.category]: item.id }} className="w-full h-full" />
                                )}
                              </div>
                              <div className="leading-tight">
                                <h5 className="font-extrabold text-sm">{item.name}</h5>
                                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-black">
                                  {isCurrentlyEquipped ? 'Equipped' : 'In Wardrobe'}
                                </span>
                              </div>
                            </div>
                            <div>
                              {isCurrentlyEquipped ? (
                                item.category === 'base' ? (
                                  <Badge className="rounded-xl px-3 py-1 font-bold bg-indigo-500/10 text-indigo-600 pointer-events-none">
                                    Primary Buddy
                                  </Badge>
                                ) : (
                                  <Button 
                                    variant="destructive" 
                                    size="sm" 
                                    className="rounded-xl font-bold h-8 px-4 text-xs bg-rose-500 hover:bg-rose-600 text-white"
                                    onClick={() => handleUnequipCategory(slotKey)}
                                  >
                                    Unequip
                                  </Button>
                                )
                              ) : (
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  className="rounded-xl font-bold h-8 px-4 text-xs border-slate-200 hover:bg-indigo-50/10 hover:text-indigo-500 hover:border-indigo-300"
                                  onClick={() => handleEquip(item)}
                                >
                                  Wear Now
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
