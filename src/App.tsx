/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Search, Wallet, Bell, ArrowLeft, ShieldCheck, User, Phone, MapPin, MessageSquare, AlertCircle, CheckCircle2, XCircle, Info, X, Heart, Star, Map as MapIcon, LayoutGrid, Filter, Menu, Plus, Send, Mail, PlusCircle, MoreVertical, Camera, ExternalLink, Zap, Award, Gavel, Handshake, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, query, where, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import React, { useState, useEffect } from 'react';

import { KB_SegmentedControl, KB_BayanihanButton, KB_CategoryBar } from './components/Atoms';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LaborSidebar } from './components/LaborSidebar';
import { KB_ListingCard, Listing } from './components/ListingCard';
import { ListingMap } from './components/ListingMap';
import { AppProvider, useApp, UserStatus } from './context/AppContext';
import { TranslationProvider, useTranslation } from './context/TranslationContext';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { Language } from './locales/translations';
import { MOCK_LISTINGS } from './MockData';

// --- Featured Banner Component ---
function FeaturedBanner({ type }: { type: 'top' | 'middle' }) {
  if (type === 'top') {
    return (
      <div className="bg-white border-2 border-bayanihan-teal/10 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 mb-8 overflow-hidden relative shadow-sm">
        <div className="flex-1 space-y-3 relative z-10">
          <div className="flex items-center gap-2">
            <div className="bg-bayanihan-teal/10 p-2 rounded-xl">
              <Zap className="w-5 h-5 text-bayanihan-teal fill-bayanihan-teal" />
            </div>
            <span className="text-[10px] font-bold text-bayanihan-teal uppercase tracking-widest bg-bayanihan-teal/5 px-2 py-1 rounded">Promoted Listing</span>
          </div>
          <h3 className="text-xl font-display font-bold text-gray-900 leading-tight">Professional Home Repair & Sanitization by Mang Juan</h3>
          <p className="text-xs text-gray-500 font-medium max-w-lg">Certified technician specializing in UV-C disinfection and deep cleaning for households. 4.9/5 rating from 120+ neighbors.</p>
        </div>
        <div className="flex items-center gap-4 shrink-0 relative z-10">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-bayanihan-teal">₱450.00</p>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Base Rate</p>
          </div>
          <button className="bg-bayanihan-teal text-white px-6 py-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95">
            Book Now
          </button>
        </div>
        <div className="absolute right-0 top-1/2 -translate-y-1/2 opacity-[0.03] pointer-events-none">
           <ShieldCheck className="w-48 h-48 -rotate-12" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border-2 border-dashed border-bayanihan-teal/20 rounded-[2.5rem] p-8 flex flex-col md:flex-row items-center justify-between gap-8 mb-10 overflow-hidden relative">
       <div className="flex-1 space-y-4 relative z-10">
          <div className="flex items-center gap-2">
             <div className="w-10 h-10 bg-mango-yellow/10 rounded-2xl flex items-center justify-center text-mango-yellow-dark">
                <Award className="w-6 h-6" />
             </div>
             <h3 className="text-2xl font-display font-bold text-gray-900">Featured Job of the Week</h3>
          </div>
          <p className="text-gray-500 max-w-md font-medium">Looking for a full-time community manager for the new Talamban neighborhood cluster. Competitive salary and benefits.</p>
          <div className="flex items-center gap-6">
             <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-bayanihan-teal" />
                <span className="text-sm font-bold text-gray-700">Talamban, Cebu</span>
             </div>
             <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-bayanihan-teal" />
                <span className="text-sm font-bold text-gray-700">₱35k - ₱45k /mo</span>
             </div>
          </div>
       </div>
       <button className="bg-mango-yellow text-white px-10 py-4 rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all hover:-translate-y-0.5 active:scale-95 relative z-10 shrink-0">
          Apply Now
       </button>
       <div className="absolute right-0 bottom-0 opacity-[0.03] pointer-events-none">
          <LayoutGrid className="w-64 h-64 rotate-12" />
       </div>
    </div>
  );
}

// --- Referral Banner Component ---
function ReferralBanner({ uid }: { uid: string }) {
  const referralLink = `${window.location.origin}/signup?ref=${uid.slice(0, 8)}`;
  
  const copyLink = () => {
    navigator.clipboard.writeText(referralLink);
    alert('Referral link copied to clipboard!');
  };

  return (
    <div className="relative overflow-hidden bg-white border border-mango-yellow/20 rounded-3xl p-4 md:p-6 mb-8 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm group">
      {/* Decorative Brand Accent */}
      <div className="absolute top-0 left-0 w-2 h-full bg-mango-yellow" />
      <div className="absolute right-0 top-0 w-32 h-full bg-mango-yellow/5 skew-x-12 translate-x-10 pointer-events-none" />
      
      <div className="flex items-center gap-4 relative z-10">
        <div className="w-12 h-12 bg-mango-yellow/10 rounded-2xl flex items-center justify-center shrink-0">
          <Award className="w-6 h-6 text-mango-yellow-dark fill-mango-yellow/20" />
        </div>
        <div className="space-y-0.5">
          <h3 className="font-display font-bold text-gray-900 leading-tight">
            Invite a <span className="text-mango-yellow-dark italic">Skilled Neighbor</span>
          </h3>
          <p className="text-xs text-gray-500 font-medium">
            Join the community growth! Earn <span className="text-mango-yellow-dark font-bold">50 KB Credits</span> for every new referral.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto relative z-10">
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2 w-full sm:w-64">
           <ExternalLink className="w-3.5 h-3.5 text-mango-yellow shrink-0" />
           <code className="text-[10px] font-mono text-gray-400 truncate">{referralLink}</code>
        </div>
        <button 
          onClick={copyLink}
          className="w-full sm:w-auto bg-mango-yellow text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-95 whitespace-nowrap"
        >
          Copy Code
        </button>
      </div>
    </div>
  );
}

// --- Helper for Haversine distance ---
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// --- Home View ---
function HomeView({ onSelectListing, unlockedIds }: { onSelectListing: (l: Listing) => void, unlockedIds: string[] }) {
  const { user, balance } = useApp();
  const [activeType, setActiveType] = useState('all');
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxDistance, setMaxDistance] = useState<number>(100); // 100km default for better visibility
  const [maxPrice, setMaxPrice] = useState<number>(50000); // 50,000 PHP default
  const [showFilters, setShowFilters] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('map');
  const [userLocation, setUserLocation] = useState({ lat: 10.3397, lng: 123.9083 }); // Default Apas, Cebu City
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  useEffect(() => {
    // Get user's real location
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      });
    }
  }, []);

  useEffect(() => {
    const q = collection(db, 'listings');
    
    // Only query Firestore if we're not in a fallback-only mode
    // (In This app, we always try Firestore first)
    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Listing[];
      
      // Fallback to Mock Data if DB is empty to ensure user sees content
      if (data.length === 0) {
        data = [...MOCK_LISTINGS];
      }

      // Real-time Sorting based on proximity if both locations exist
      data = data.sort((a, b) => {
        if (!a.location || !b.location) return 0;
        const distA = getDistance(userLocation.lat, userLocation.lng, a.location.lat, a.location.lng);
        const distB = getDistance(userLocation.lat, userLocation.lng, b.location.lat, b.location.lng);
        return distA - distB;
      });

      setListings(data);
    }, (err) => {
      handleFirestoreError(err, OperationType.GET, 'listings');
      setListings([...MOCK_LISTINGS]);
    });

    return () => unsubscribe();
  }, [userLocation]); // Removed activeType from here, we will filter in filteredListings for better responsiveness

  const filteredListings = listings.filter(l => {
    const searchQueryLower = searchQuery.toLowerCase();
    const activeCategoryLower = activeCategory.toLowerCase();
    
    const matchesSearch = !searchQuery || 
                         l.title.toLowerCase().includes(searchQueryLower) || 
                         l.category.toLowerCase().includes(searchQueryLower);
    
    const matchesCategory = activeCategory === 'All' || 
                           l.category.toLowerCase() === activeCategoryLower;

    const matchesType = activeType === 'all' || l.type === activeType;
                           
    const dist = l.location ? getDistance(userLocation.lat, userLocation.lng, l.location.lat, l.location.lng) : 0;
    const matchesDistance = isNaN(dist) || dist <= maxDistance;
    const matchesPrice = isNaN(l.price) || l.price <= maxPrice;
                            
    return matchesSearch && matchesCategory && matchesType && matchesDistance && matchesPrice;
  });

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:block w-72 shrink-0">
        <div className="sticky top-24">
          <LaborSidebar 
            selectedCategory={activeCategory}
            onSelectCategory={setActiveCategory}
          />
          
          <div className="mt-8 bg-bayanihan-teal/5 rounded-3xl p-6 border border-bayanihan-teal/10">
            <h4 className="font-display font-bold text-bayanihan-teal mb-2">Neighborhood Trust</h4>
            <p className="text-[11px] text-gray-500 leading-relaxed font-medium">
              We vet every neighbor providing skills and items to ensure safety and quality in our community.
            </p>
          </div>
        </div>
      </aside>

      {/* Main App Area */}
      <div className="flex-grow space-y-6">
        {/* Search & Main Toggles Area */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 w-full">
            <div className="relative group flex-grow">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-bayanihan-teal w-5 h-5" />
              <input 
                type="text"
                placeholder="Search by neighbor skills or items..."
                className="w-full bg-white border border-gray-200 rounded-full py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-bayanihan-teal/10 focus:border-bayanihan-teal transition-all shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <button 
              onClick={() => setShowMobileSidebar(true)}
              className="lg:hidden p-4 bg-white border border-gray-200 rounded-2xl text-gray-600 hover:text-bayanihan-teal hover:border-bayanihan-teal transition-all shadow-sm"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>

          <div className="flex flex-wrap md:flex-nowrap items-center gap-4 w-full">
            <div className="w-full sm:w-auto flex-grow lg:flex-grow-0">
              <KB_SegmentedControl 
                className="w-full sm:w-80 md:w-96"
                options={[
                  { label: 'All Services', value: 'all' },
                  { label: 'Hire Laborers', value: 'hire' },
                  { label: 'Rent Items', value: 'rent' }
                ]}
                value={activeType}
                onChange={setActiveType}
              />
            </div>
            
            <div className="flex items-center gap-2 ml-auto">
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2.5 rounded-xl border transition-all flex items-center gap-2 text-sm font-bold ${showFilters ? 'bg-bayanihan-teal/10 border-bayanihan-teal text-bayanihan-teal' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'}`}
              >
                <Filter className="w-4 h-4" />
                <span>Filters</span>
              </button>

              <div className="bg-gray-100 p-1 rounded-full flex shrink-0 border border-transparent hover:border-gray-200 transition-colors">
                <button 
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-full transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400'}`}
                >
                  <LayoutGrid className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setViewMode('map')}
                  className={`p-2 rounded-full transition-all ${viewMode === 'map' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-400'}`}
                >
                  <MapIcon className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* Expanded Filters */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Max Distance</label>
                      <span className="text-sm font-bold text-bayanihan-teal">{maxDistance} km</span>
                    </div>
                    <input 
                      type="range" 
                      min="1" 
                      max="500" 
                      value={maxDistance} 
                      onChange={(e) => setMaxDistance(parseInt(e.target.value))}
                      className="w-full accent-bayanihan-teal"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 font-bold">
                      <span>1km</span>
                      <span>500km</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Max Price</label>
                      <span className="text-sm font-bold text-mango-yellow-dark">₱{maxPrice.toLocaleString()}</span>
                    </div>
                    <input 
                      type="range" 
                      min="100" 
                      max="100000" 
                      step="500"
                      value={maxPrice} 
                      onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                      className="w-full accent-mango-yellow"
                    />
                    <div className="flex justify-between text-[10px] text-gray-400 font-bold">
                      <span>₱100</span>
                      <span>₱100,000+</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Info pill for selected category on mobile/tablet */}
        {activeCategory !== 'All' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest pl-2">Filter:</span>
            <div className="bg-bayanihan-teal/10 text-bayanihan-teal px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2">
              {activeCategory}
              <button onClick={() => setActiveCategory('All')}>
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {viewMode === 'grid' ? (
            <motion.div 
              key="grid"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="group mt-4"
            >
              {user && <ReferralBanner uid={user.uid} />}
              <FeaturedBanner type="top" />
              

              <ErrorBoundary fallback={<div className="text-red-500">Failed to load listings.</div>}>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-8 w-full">
                  {filteredListings.slice(0, 6).map(listing => (
                    <KB_ListingCard 
                      key={listing.id} 
                      listing={{...listing, isUnlocked: unlockedIds.includes(listing.id)}} 
                      onUnlock={() => onSelectListing(listing)}
                    />
                  ))}
                </div>
              </ErrorBoundary>

              {filteredListings.length > 6 && (
                <div className="mt-10">
                  <FeaturedBanner type="middle" />
                  <ErrorBoundary fallback={<div className="text-red-500">Failed to load listings.</div>}>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-8 w-full">
                      {filteredListings.slice(6).map(listing => (
                        <KB_ListingCard 
                          key={listing.id} 
                          listing={{...listing, isUnlocked: unlockedIds.includes(listing.id)}} 
                          onUnlock={() => onSelectListing(listing)}
                        />
                      ))}
                    </div>
                  </ErrorBoundary>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="map"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="mt-4"
            >
              <ErrorBoundary fallback={<div className="text-red-500">Failed to load map.</div>}>
                <ListingMap 
                  listings={filteredListings} 
                  userLocation={userLocation} 
                  onSelectListing={onSelectListing}
                />
              </ErrorBoundary>
            </motion.div>
          )}
        </AnimatePresence>

        {filteredListings.length === 0 && (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-display font-bold text-gray-900">No neighbors found</h3>
            <p className="text-gray-400 mb-6">Try adjusting your filters or search terms.</p>
            <button 
              onClick={() => {
                setMaxDistance(100);
                setMaxPrice(50000);
                setSearchQuery('');
                setActiveCategory('All');
                setActiveType('all');
              }}
              className="px-6 py-3 bg-bayanihan-teal text-white font-bold rounded-2xl hover:bg-bayanihan-teal-light transition-all shadow-lg"
            >
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {showMobileSidebar && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileSidebar(false)}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.div 
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 z-[70] w-80 max-w-[85vw] bg-gray-50 shadow-2xl lg:hidden p-4 overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-display font-bold text-bayanihan-teal">Categories</h3>
                <button 
                  onClick={() => setShowMobileSidebar(false)}
                  className="p-2 hover:bg-gray-200 rounded-full text-gray-500"
                >
                  <X />
                </button>
              </div>
              <LaborSidebar 
                selectedCategory={activeCategory}
                onSelectCategory={(cat) => {
                  setActiveCategory(cat);
                  setShowMobileSidebar(false);
                }}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Detail View (Privacy Wall) ---
function DetailView({ listing, isUnlocked, onBack, onUnlock }: { listing: Listing, isUnlocked: boolean, onBack: () => void, onUnlock: () => void }) {
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);

  const handleBookingSubmit = (data: { bidPrice: string, date: string, message: string }) => {
    setIsBidModalOpen(false);
    alert(`📅 Booking Request Sent to ${listing.ownerName}!\n\nBid: ₱${data.bidPrice}\nDate: ${data.date}\n\nThe neighbor will be notified and contact you shortly.`);
  };

  return (
    <div className="bg-white min-h-screen">
      {/* Navigation Header */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft className="w-6 h-6 text-gray-900" />
        </button>
        <div className="flex gap-2">
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <Heart className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <Info className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Main Content Column */}
        <div className="lg:col-span-2 space-y-10">
          {/* Hero Section */}
          <section>
            <div className="aspect-[16/9] rounded-3xl overflow-hidden mb-6 shadow-xl relative group">
              <img src={listing.image} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              {!isUnlocked && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={onUnlock} className="bg-white text-gray-900 px-6 py-3 rounded-2xl font-bold flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5" /> Unlock High-Res Portfolio
                   </button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 mb-4">
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white ${listing.type === 'hire' ? 'bg-bayanihan-teal' : 'bg-mango-yellow text-gray-900'}`}>
                {listing.type === 'hire' ? 'Professional Service' : 'Item For Rent'}
              </span>
              <span className="flex items-center gap-1 text-gray-500 text-sm font-medium">
                <Star className="w-4 h-4 text-gray-900 fill-gray-900" />
                {listing.rating} ({listing.reviews?.length || 0} reviews)
              </span>
              {listing.experience && (
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-md font-bold">
                  {listing.experience}YRS EXP
                </span>
              )}
            </div>
            <h1 className="text-4xl font-display font-bold text-gray-900 leading-tight mb-4">{listing.title}</h1>
            <div className="flex flex-wrap gap-4 text-gray-600">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-bayanihan-teal" />
                <span className="font-medium">{listing.distance} away</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-bayanihan-teal" />
                <span className={`font-medium ${!isUnlocked ? 'blur-sm select-none' : ''}`}>
                  {isUnlocked && listing.address ? listing.address : 'Address Restricted'}
                </span>
              </div>
            </div>
          </section>

          {/* Detailed Bio / Description */}
          <section className="border-t border-gray-100 pt-10">
            <h3 className="text-2xl font-display font-bold mb-6">Details & Specifications</h3>
            <div className="prose prose-gray max-w-none text-gray-600 leading-relaxed space-y-4">
              <p>
                {listing.description || `Highly recommended by neighbors in the area. This ${listing.category.toLowerCase()} ${listing.type === 'hire' ? 'provider' : 'item'} has been vetted for quality and reliability.`}
              </p>
            </div>
          </section>

          {/* Skills & Expertise */}
          {listing.skills && listing.skills.length > 0 && (
            <section className="border-t border-gray-100 pt-10">
              <h3 className="text-xl font-display font-bold mb-4">Core Expertise</h3>
              <div className="flex flex-wrap gap-2">
                {listing.skills.map(skill => (
                  <span key={skill} className="px-4 py-2 bg-bayanihan-teal/5 text-bayanihan-teal rounded-xl text-sm font-bold border border-bayanihan-teal/10">
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Portfolio / Gallery */}
          <section className="border-t border-gray-100 pt-10">
            <h3 className="text-xl font-display font-bold mb-4">Portfolio / Sample Work</h3>
            <div className={`grid grid-cols-2 md:grid-cols-3 gap-4 ${!isUnlocked ? 'opacity-50 blur-[2px]' : ''}`}>
              {(listing.portfolio || [listing.image, listing.image, listing.image]).map((img, i) => (
                <div key={i} className="aspect-square rounded-2xl overflow-hidden bg-gray-100 border border-gray-100 shadow-sm">
                  <img src={img} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
            {!isUnlocked && (
              <div className="mt-4 p-6 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-center">
                <p className="text-sm font-medium text-gray-500 mb-3">Unlock contact to view high-resolution portfolio</p>
                <button onClick={onUnlock} className="text-xs font-bold text-bayanihan-teal hover:underline uppercase tracking-widest">
                  Pay ₱15 to Unlock Full Gallery
                </button>
              </div>
            )}
          </section>

          {/* Reviews Section */}
          <section className="border-t border-gray-100 pt-10">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-display font-bold">Neighbor Reviews</h3>
              <div className="flex items-center gap-1">
                <Star className="w-5 h-5 fill-mango-yellow text-mango-yellow" />
                <span className="text-lg font-bold">{listing.rating}</span>
                <span className="text-gray-400">({listing.reviews?.length || 0})</span>
              </div>
            </div>
            
            <div className={`space-y-6 ${!isUnlocked ? 'opacity-40 select-none' : ''}`}>
              {(listing.reviews || []).length > 0 ? (
                listing.reviews?.map((review, i) => (
                  <div key={i} className="bg-gray-50 p-6 rounded-3xl border border-gray-100">
                    <div className="flex justify-between items-start mb-2">
                       <p className={`font-bold ${!isUnlocked ? 'blur-sm' : ''}`}>{review.userName}</p>
                       <span className="text-[10px] font-bold text-gray-400 uppercase">{review.date}</span>
                    </div>
                    <div className="flex gap-1 mb-3">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-mango-yellow text-mango-yellow' : 'text-gray-200'}`} />
                      ))}
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed italic">&quot;{review.comment}&quot;</p>
                  </div>
                ))
              ) : (
                <p className="text-center py-10 text-gray-400 font-medium">No reviews yet for this listing.</p>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar / Conversion Column */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 space-y-6">
            {/* Action Box */}
            <div className="bg-white border border-gray-100 rounded-3xl p-8 shadow-2xl space-y-6">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-gray-400 uppercase tracking-widest">Rate</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-gray-900">₱{listing.price}</span>
                    <span className="text-gray-500 font-medium">/{listing.priceUnit}</span>
                  </div>
                </div>
              </div>

              {!isUnlocked ? (
                <>
                  <div className="flex flex-col gap-3">
                    <button 
                      onClick={onUnlock}
                      className="w-full bg-bayanihan-teal text-white font-bold py-4 rounded-2xl hover:bg-bayanihan-teal-light transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      Unlock Contact (₱15 KB)
                    </button>
                    <p className="text-[10px] text-gray-400 text-center uppercase font-bold tracking-tighter">
                      100% Refund if neighbor doesn&apos;t reply in 48hrs
                    </p>
                  </div>
                  
                  <div className="pt-6 border-t border-gray-50 space-y-4">
                    <div className="flex items-center gap-4 text-gray-400">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                      <div className="blurred-content flex-grow">
                        <p className="text-sm font-bold blur-md select-none">Neighbor ••••••••</p>
                        <p className="text-xs">Identity Restricted</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-gray-400">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center shrink-0">
                        <Phone className="w-5 h-5" />
                      </div>
                      <div className="blurred-content flex-grow">
                        <p className="text-sm font-bold blur-md select-none">09XX-XXX-XXXX</p>
                      </div>
                    </div>
                    
                    <div className="pt-2">
                       <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center gap-3 opacity-60">
                          <MessageSquare className="w-5 h-5 text-gray-400" />
                          <div className="flex-grow">
                             <div className="h-2 w-24 bg-gray-200 rounded-full mb-2 blur-[1px]" />
                             <div className="h-2 w-16 bg-gray-200 rounded-full blur-[1px]" />
                          </div>
                       </div>
                       <p className="text-[9px] text-center mt-2 font-bold text-gray-400 uppercase tracking-widest italic">Chat blurred until unlocked</p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-6">
                  <div className="bg-bayanihan-teal/5 p-6 rounded-2xl border border-bayanihan-teal/10">
                    <h4 className="font-bold text-bayanihan-teal mb-4 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5" />
                      Neighbor Unlocked
                    </h4>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-bayanihan-teal text-white rounded-full flex items-center justify-center font-bold text-xl">
                          {listing.ownerName?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{listing.ownerName || 'Neighbor'}</p>
                          <p className="text-xs text-bayanihan-teal font-medium">Verified Community Member</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <a href={`tel:${listing.contactNumber}`} className="flex items-center gap-3 text-gray-700 bg-white p-3 rounded-xl border border-gray-100 hover:border-bayanihan-teal transition-colors">
                          <Phone className="w-5 h-5 text-bayanihan-teal" />
                          <span className="font-bold">{listing.contactNumber || 'Contact Hidden'}</span>
                        </a>
                        <div className="flex items-center gap-3 text-gray-700 bg-white p-3 rounded-xl border border-gray-100">
                          <MapPin className="w-5 h-5 text-bayanihan-teal" />
                          <span className="text-xs font-medium">{listing.address || 'Address provided on chat'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="bg-mango-yellow/5 border border-mango-yellow/20 rounded-3xl p-6 space-y-6">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-mango-yellow/20">
                                <Gavel className="w-6 h-6 text-mango-yellow" />
                            </div>
                            <div>
                                <h4 className="font-display font-bold text-gray-900 text-lg leading-tight uppercase tracking-tight">Bid Recommendation</h4>
                                <p className="text-xs text-gray-500 font-medium">Set your own competitive rate for this project.</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="bg-white border border-gray-100 rounded-2xl p-5 flex items-center justify-between shadow-sm relative overflow-hidden group">
                                <div className="absolute top-0 right-0 w-1 h-full bg-mango-yellow/20 transform translate-x-1 group-hover:translate-x-0 transition-transform" />
                                <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Standard Market Rate</p>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-2xl font-bold text-gray-900">₱{listing.price}</span>
                                        <span className="text-sm font-medium text-gray-500">/{listing.priceUnit}</span>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-600 rounded-md mb-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                        <span className="text-[10px] font-bold uppercase">Fair Listing</span>
                                    </div>
                                    <p className="text-[10px] text-gray-400 font-medium max-w-[100px] leading-tight">Based on neighbor feedback in {listing.address ? listing.address : `${listing.location.lat.toFixed(3)}, ${listing.location.lng.toFixed(3)}`}</p>
                                </div>
                            </div>

                            <button 
                                onClick={() => setIsBidModalOpen(true)}
                                className="w-full bg-white border-2 border-mango-yellow text-mango-yellow-dark font-bold py-3.5 rounded-2xl hover:bg-mango-yellow/5 transition-all text-sm flex items-center justify-center gap-2 group"
                            >
                                <PlusCircle className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                                Propose Custom Bid
                            </button>
                        </div>

                        <div className="pt-4 border-t border-mango-yellow/10">
                            <div className="flex items-start gap-2 bg-white/40 p-3 rounded-xl">
                                <Info className="w-4 h-4 text-mango-yellow-dark shrink-0 mt-0.5" />
                                <p className="text-[10px] text-gray-600 leading-relaxed font-medium">
                                    <span className="font-bold text-gray-900 italic">Project Tip:</span> Most neighbors who propose a lower rate but commit to a multi-day job get accepted faster.
                                </p>
                            </div>
                        </div>
                    </div>

                    <KB_BayanihanButton kids="Book Service Instantly" onClick={() => setIsBidModalOpen(true)} />
                    
                    <p className="text-[10px] text-gray-400 text-center font-medium uppercase tracking-widest px-4">
                        Payments are securely held until you mark the task as complete.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Quality Note */}
            <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
              <h4 className="font-bold mb-2 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-mango-yellow-dark" />
                Community Notice
              </h4>
              <p className="text-xs text-gray-500 leading-relaxed">
                Unlock fees support the local community moderators and help ensure professional behavior on the platform. Payments are internal credits and non-refundable unless disputed.
              </p>
            </div>
          </div>
        </div>
      </div>
      <AnimatePresence>
        {isBidModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
              onClick={() => setIsBidModalOpen(false)} 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6">
                <button onClick={() => setIsBidModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X className="w-5 h-5 text-gray-400" /></button>
              </div>
              
              <div className="mb-8">
                <div className="w-12 h-12 bg-bayanihan-teal/10 rounded-2xl flex items-center justify-center mb-4">
                   <Handshake className="w-6 h-6 text-bayanihan-teal" />
                </div>
                <h2 className="text-2xl font-display font-bold text-gray-900">Book Service Request</h2>
                <p className="text-sm text-gray-500 font-medium">Name your price & choose a date</p>
              </div>

              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                handleBookingSubmit({
                  bidPrice: fd.get('bidPrice') as string,
                  date: fd.get('date') as string,
                  message: fd.get('message') as string,
                });
              }} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Bid Your Offer Price</label>
                  <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-2xl p-4 focus-within:border-bayanihan-teal transition-colors">
                     <span className="text-xl font-bold text-bayanihan-teal">₱</span>
                     <input 
                       name="bidPrice"
                       type="number" 
                       defaultValue={listing.price}
                       required
                       className="flex-1 bg-transparent text-xl font-bold text-gray-900 outline-none"
                     />
                     <span className="text-xs font-bold text-gray-400 uppercase">/{listing.priceUnit}</span>
                  </div>
                  <p className="text-[9px] text-gray-400 font-medium italic">Neighbor suggested: ₱{listing.price}/{listing.priceUnit}</p>
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Target Date</label>
                   <input 
                     name="date"
                     type="date" 
                     required
                     className="w-full bg-gray-50 border border-gray-100 rounded-2xl p-4 text-sm font-medium outline-none focus:border-bayanihan-teal transition-colors" 
                   />
                </div>

                <div className="space-y-2">
                   <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Message to Neighbor</label>
                   <textarea 
                     name="message"
                     placeholder="i.e. 'I need help with my kitchen sink link, it's urgent!'"
                     required
                     className="w-full bg-gray-50 border border-gray-100 rounded-2xl p-4 text-sm font-medium min-h-[100px] outline-none focus:border-bayanihan-teal transition-colors"
                   />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-bayanihan-teal text-white py-4 rounded-2xl font-bold font-display shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  Send Booking Offer <Handshake className="w-5 h-5" />
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}


// --- Create Listing View ---
function CreateListingView({ onBack, onComplete }: { onBack: () => void, onComplete: () => void }) {
  const { user } = useApp();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    type: 'hire',
    category: 'Home Service',
    price: '',
    priceUnit: 'hr',
    description: '',
    experience: '1',
    skills: '',
    isForFriend: false,
    friendName: '',
    friendPhone: '',
    friendAddress: ''
  });

  const categories = [
    'Home Service', 'Technical', 'Audio', 'Gaming', 'Cooking', 'Delivery', 
    'Cleaning', 'Education', 'Construction', 'Projector', 'Others'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    try {
      const newListingId = `listing-${Date.now()}`;
      const listingData = {
        title: formData.title,
        type: formData.type,
        category: formData.category,
        price: parseFloat(formData.price),
        priceUnit: formData.priceUnit,
        description: formData.description,
        experience: parseInt(formData.experience),
        skills: formData.skills.split(',').map(s => s.trim()).filter(s => s !== ''),
        image: formData.type === 'hire' 
          ? 'https://images.unsplash.com/photo-1581244277943-fe4a9c777189?auto=format&fit=crop&q=80&w=800'
          : 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&q=80&w=800',
        distance: '0.1km',
        location: { lat: 10.3397, lng: 123.9083 }, // Default to current loc for demo
        rating: 0,
        isVerified: false,
        isUnlocked: false,
        ownerId: user.uid,
        ownerName: formData.isForFriend ? formData.friendName : (user.displayName || 'Neighbor'),
        contactNumber: formData.isForFriend ? formData.friendPhone : '09XX-XXX-XXXX',
        address: formData.isForFriend ? formData.friendAddress : 'Apas, Cebu City',
        createdAt: serverTimestamp(),
        // Friend details if applicable
        isForFriend: formData.isForFriend,
        friendName: formData.friendName,
        friendPhone: formData.friendPhone
      };

      await setDoc(doc(db, 'listings', newListingId), listingData);
      onComplete();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'listings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft />
        </button>
        <h1 className="text-3xl font-display font-bold">New Neighborhood Post</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Post Type</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFormData({...formData, type: 'hire'})}
                className={`flex-1 py-3 rounded-xl font-bold transition-all border ${formData.type === 'hire' ? 'bg-bayanihan-teal text-white border-bayanihan-teal' : 'bg-white text-gray-500 border-gray-200'}`}
              >
                Hire Labor/Skill
              </button>
              <button
                type="button"
                onClick={() => setFormData({...formData, type: 'rent'})}
                className={`flex-1 py-3 rounded-xl font-bold transition-all border ${formData.type === 'rent' ? 'bg-mango-yellow text-gray-900 border-mango-yellow' : 'bg-white text-gray-500 border-gray-200'}`}
              >
                Rent Item
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Category</label>
            <select 
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-bayanihan-teal/10 focus:border-bayanihan-teal outline-none font-medium"
            >
              {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Title / Headline</label>
          <input 
            type="text"
            required
            placeholder="e.g. Expert Plumbing Services or Mountain Bike for rent"
            className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-bayanihan-teal/10 focus:border-bayanihan-teal outline-none font-medium"
            value={formData.title}
            onChange={(e) => setFormData({...formData, title: e.target.value})}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Rate (₱)</label>
            <input 
              type="number"
              required
              placeholder="0.00"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-bayanihan-teal/10 focus:border-bayanihan-teal outline-none font-medium"
              value={formData.price}
              onChange={(e) => setFormData({...formData, price: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Unit</label>
            <select 
              value={formData.priceUnit}
              onChange={(e) => setFormData({...formData, priceUnit: e.target.value})}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-bayanihan-teal/10 focus:border-bayanihan-teal outline-none font-medium"
            >
              <option value="hr">per Hour</option>
              <option value="day">per Day</option>
              <option value="service">per Service</option>
              <option value="km">per KM</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Experience (Years)</label>
              <input 
                 type="number"
                 required
                 className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 outline-none font-medium focus:border-bayanihan-teal"
                 value={formData.experience}
                 onChange={(e) => setFormData({...formData, experience: e.target.value})}
              />
           </div>
           <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Skills (Comma separated)</label>
              <input 
                 type="text"
                 placeholder="e.g. Painting, Plumbing, Welding"
                 className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 outline-none font-medium focus:border-bayanihan-teal"
                 value={formData.skills}
                 onChange={(e) => setFormData({...formData, skills: e.target.value})}
              />
           </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Description / Bio</label>
          <textarea 
            rows={4}
            placeholder="Describe what you offer..."
            className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 focus:ring-2 focus:ring-bayanihan-teal/10 focus:border-bayanihan-teal outline-none font-medium"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
          />
        </div>

        <div className="pt-4 border-t border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <input 
              type="checkbox" 
              id="forFriend"
              className="w-5 h-5 accent-bayanihan-teal cursor-pointer"
              checked={formData.isForFriend}
              onChange={(e) => setFormData({...formData, isForFriend: e.target.checked})}
            />
            <label htmlFor="forFriend" className="text-sm font-bold text-gray-700 cursor-pointer">
              I&apos;m posting this for a friend/neighbor
            </label>
          </div>

          {formData.isForFriend && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="space-y-4 pt-2 overflow-hidden"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input 
                  type="text"
                  placeholder="Friend's Full Name"
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 outline-none font-medium focus:border-bayanihan-teal"
                  value={formData.friendName}
                  onChange={(e) => setFormData({...formData, friendName: e.target.value})}
                />
                <input 
                  type="text"
                  placeholder="Phone Number (09XX...)"
                  className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 outline-none font-medium focus:border-bayanihan-teal"
                  value={formData.friendPhone}
                  onChange={(e) => setFormData({...formData, friendPhone: e.target.value})}
                />
              </div>
              <input 
                type="text"
                placeholder="Residential Address / General Area"
                className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 outline-none font-medium focus:border-bayanihan-teal"
                value={formData.friendAddress}
                onChange={(e) => setFormData({...formData, friendAddress: e.target.value})}
              />
              <p className="text-[10px] text-gray-400 font-medium">
                Note: Listings added for others will be tagged as unverified until they confirm their identity.
              </p>
            </motion.div>
          )}
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full bg-bayanihan-teal text-white font-bold py-4 rounded-2xl hover:bg-bayanihan-teal-light transition-all shadow-lg flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>Create Post <CheckCircle2 className="w-5 h-5" /></>
          )}
        </button>
      </form>
    </div>
  );
}

// --- Profile View ---
function ProfileView({ onSelectListing }: { onSelectListing: (l: Listing) => void }) {
  const { user, balance, logout, addCredits, userPrivateData, updateProfile } = useApp();
  const { language, setLanguage } = useTranslation();
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [viewState, setViewState] = useState<'overview' | 'notifications' | 'favorites' | 'history' | 'moderation' | 'messages' | 'edit'>('messages');
  const [tempLang, setTempLang] = useState<Language>(language);
  const [isSaving, setIsSaving] = useState(false);
  
  // Real-time messages state
  const [conversations, setConversations] = useState([
    { id: '1', name: 'Arnel Richards', msg: 'Is the ladder available?', time: '10m ago', messages: [{ text: 'Is the ladder available?', sender: 'them', time: '10:15 AM' }], hasOffer: true, offerAmount: 450 },
    { id: '2', name: 'Elena Garcia', msg: 'Thank you for the help!', time: '2h ago', messages: [{ text: 'Thank you for the help!', sender: 'them', time: '8:45 AM' }], hasOffer: false },
    { id: '3', name: 'Sari-Sari Store', msg: 'Your listing is trending!', time: '1d ago', messages: [{ text: 'Your listing is trending!', sender: 'them', time: 'Yesterday' }], hasOffer: false }
  ]);
  const [activeChatId, setActiveChatId] = useState('1');
  const [replyText, setReplyText] = useState('');

  const activeChat = conversations.find(c => c.id === activeChatId);

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    setConversations(prev => prev.map(c => {
      if (c.id === activeChatId) {
        return {
          ...c,
          msg: replyText,
          time: 'Just now',
          messages: [...c.messages, { text: replyText, sender: 'me', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]
        };
      }
      return c;
    }));
    setReplyText('');
    
    // Auto-reply simulation
    setTimeout(() => {
      setConversations(prev => prev.map(c => {
        if (c.id === activeChatId) {
          return {
            ...c,
            msg: "Thanks! I'll check that out.",
            time: 'Just now',
            messages: [...c.messages, { text: "Thanks! I'll check that out.", sender: 'them', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]
          };
        }
        return c;
      }));
    }, 2000);
  };

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'listings'), where('ownerId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Listing[];
      setMyListings(data);
    }, (err) => {
       handleFirestoreError(err, OperationType.GET, 'listings');
    });
    return () => unsubscribe();
  }, [user]);

  if (!user) return (
    <div className="text-center py-20 font-display">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Please log in to view your profile</h2>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto w-full space-y-10 pb-20 px-4">
      {/* Profile Summary Header */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
        <div className="relative group">
          <img src={user.photoURL || ''} className="w-24 h-24 rounded-3xl object-cover ring-4 ring-bayanihan-teal/10" referrerPolicy="no-referrer" />
          <div className="absolute -bottom-2 -right-2 bg-bayanihan-teal text-white p-1.5 rounded-xl shadow-lg border-2 border-white">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <button 
            onClick={() => setViewState('edit')}
            className="absolute inset-0 bg-black/40 rounded-3xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
          >
            <Camera className="w-6 h-6" />
          </button>
        </div>
        <div className="flex-grow text-center md:text-left">
          <div className="flex flex-col md:flex-row md:items-center gap-2 mb-1">
             <h1 className="text-3xl font-display font-bold text-gray-900">{user.displayName}</h1>
             <span className="text-[10px] font-bold bg-bayanihan-teal/10 text-bayanihan-teal px-2 py-0.5 rounded-md uppercase tracking-widest self-center md:self-auto">Hyperlocal Resident</span>
             <button 
               onClick={() => setViewState('edit')}
               className="text-xs text-bayanihan-teal font-bold hover:underline"
             >
               Edit Details
             </button>
          </div>
          <p className="text-gray-400 font-medium mb-4">{user.email}</p>
          <div className="flex flex-wrap justify-center md:justify-start gap-4">
            <div className="bg-mango-yellow/5 px-4 py-2 rounded-2xl border border-mango-yellow/10 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-mango-yellow-dark" />
              <span className="text-sm font-bold text-mango-yellow-dark">₱{balance} KB Credits</span>
              <button 
                onClick={() => addCredits(100)}
                className="ml-2 bg-mango-yellow text-white p-1 rounded-lg hover:scale-110 transition-transform shadow-sm"
                title="Add 100 Credits"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <div className="bg-bayanihan-teal/5 px-4 py-2 rounded-2xl border border-bayanihan-teal/10 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-bayanihan-teal" />
              <span className="text-sm font-bold text-bayanihan-teal">Address Verified</span>
            </div>
          </div>
        </div>
        <button 
          onClick={logout}
          className="px-6 py-2 border border-red-50 text-red-500 rounded-xl text-sm font-bold hover:bg-red-50 transition-colors"
        >
          Logout
        </button>
      </div>

      {/* Navigation Pills */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-4 overflow-x-auto scrollbar-hide">
        {[
          { id: 'overview', label: 'My Listings', icon: <LayoutGrid className="w-4 h-4" /> },
          { id: 'messages', label: 'Messages', icon: <Mail className="w-4 h-4" /> },
          { id: 'notifications', label: 'Feedback & Notifications', icon: <Bell className="w-4 h-4" /> },
          { id: 'favorites', label: 'Favorites', icon: <Heart className="w-4 h-4" /> },
          { id: 'history', label: 'Success History', icon: <CheckCircle2 className="w-4 h-4" /> },
          { id: 'moderation', label: 'Safety & Block List', icon: <ShieldCheck className="w-4 h-4" /> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setViewState(tab.id as 'overview' | 'notifications' | 'favorites' | 'history' | 'moderation' | 'messages' | 'edit')}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-all ${viewState === tab.id ? 'bg-bayanihan-teal text-white shadow-lg' : 'bg-white text-gray-500 border border-gray-100 hover:border-bayanihan-teal'}`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
           key={viewState}
           initial={{ opacity: 0, x: 10 }}
           animate={{ opacity: 1, x: 0 }}
           exit={{ opacity: 0, x: -10 }}
           className="min-h-[400px]"
        >
          {viewState === 'overview' && (
             <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                  {myListings.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                      {myListings.map(listing => (
                        <KB_ListingCard 
                          key={listing.id} 
                          listing={{...listing, isUnlocked: true}} 
                          onUnlock={() => onSelectListing(listing)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                      <p className="text-gray-400 mb-4 font-medium italic">You haven&apos;t posted any skills or items yet.</p>
                      <button onClick={() => alert('Feature coming soon!')} className="text-bayanihan-teal font-bold text-sm underline">Add your first listing</button>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                   {user && (
                     <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-4">
                           <div className="p-2 bg-mango-yellow/10 rounded-xl">
                              <ExternalLink className="w-5 h-5 text-mango-yellow-dark" />
                           </div>
                           <h3 className="font-bold text-gray-900">Your Referral Code</h3>
                        </div>
                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-4">Share this link with neighbors</p>
                        <div className="flex gap-2">
                           <input 
                             readOnly 
                             value={`${window.location.origin}/signup?ref=${user.uid.slice(0, 8)}`}
                             className="flex-1 bg-gray-50 border border-gray-100 rounded-xl px-4 py-2 text-[10px] font-mono text-gray-500 overflow-hidden" 
                           />
                           <button 
                             onClick={() => {
                               navigator.clipboard.writeText(`${window.location.origin}/signup?ref=${user.uid.slice(0, 8)}`);
                               alert('Copied!');
                             }}
                             className="bg-mango-yellow text-white px-4 py-2 rounded-xl text-[10px] font-bold"
                           >
                             Copy
                           </button>
                        </div>
                     </div>
                   )}
                   <h2 className="text-xl font-display font-bold text-gray-900">Neighborhood Impact</h2>
                   <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
                      <div className="flex justify-between items-center bg-bayanihan-teal/5 p-4 rounded-2xl border border-bayanihan-teal/10">
                         <div>
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Total Earned</p>
                            <p className="text-xl font-bold text-bayanihan-teal">₱1,250</p>
                         </div>
                         <div className="w-10 h-10 bg-bayanihan-teal rounded-xl flex items-center justify-center text-white shadow-lg">
                            <Wallet className="w-5 h-5" />
                         </div>
                      </div>
                      <div className="flex justify-between items-center bg-mango-yellow/5 p-4 rounded-2xl border border-mango-yellow/10">
                         <div>
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">People Helped</p>
                            <p className="text-xl font-bold text-mango-yellow-dark">18 Neighbors</p>
                         </div>
                         <div className="w-10 h-10 bg-mango-yellow rounded-xl flex items-center justify-center text-white shadow-lg">
                            <User className="w-5 h-5" />
                         </div>
                      </div>
                   </div>

                   <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm relative overflow-hidden group">
                      <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-2 bg-bayanihan-teal/10 rounded-xl">
                            <PlusCircle className="w-5 h-5 text-bayanihan-teal" />
                          </div>
                          <h3 className="font-bold text-gray-900">Wallet Top-up</h3>
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed mb-6 font-medium">Need more credits to unlock services? Add them instantly below.</p>
                        <div className="grid grid-cols-2 gap-2">
                           {[50, 100, 500, 1000].map(amt => (
                             <button 
                                key={amt}
                                onClick={() => addCredits(amt)} 
                                className="bg-gray-50 hover:bg-bayanihan-teal hover:text-white border border-gray-100 py-3 rounded-2xl text-xs font-bold transition-all shadow-sm hover:shadow-md"
                             >
                               +₱{amt >= 1000 ? (amt/1000)+'k' : amt}
                             </button>
                           ))}
                        </div>
                      </div>
                      <div className="absolute top-0 right-0 p-4 opacity-[0.03] group-hover:opacity-10 transition-opacity">
                         <Wallet className="w-24 h-24 rotate-12" />
                      </div>
                   </div>
                </div>
             </div>
          )}

          {viewState === 'messages' && (
            <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm h-[600px] flex">
                <div className="w-full md:w-80 border-r border-gray-100 flex flex-col shrink-0">
                    <div className="p-4 border-b border-gray-100">
                      <h3 className="font-bold text-gray-900">Conversations</h3>
                    </div>
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
                      {conversations.map((chat) => (
                        <div 
                          key={chat.id} 
                          onClick={() => setActiveChatId(chat.id)}
                          className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${activeChatId === chat.id ? 'bg-bayanihan-teal/5 border-l-4 border-l-bayanihan-teal' : ''}`}
                        >
                            <div className="flex justify-between items-start mb-1">
                              <p className="text-sm font-bold text-gray-900">{chat.name}</p>
                              <span className="text-[10px] text-gray-400 font-bold">{chat.time}</span>
                            </div>
                            <p className="text-xs text-gray-500 truncate">{chat.msg}</p>
                        </div>
                      ))}
                    </div>
                </div>
                <div className="hidden md:flex flex-1 flex-col bg-white">
                  {activeChat ? (
                    <>
                      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-bayanihan-teal/10 rounded-xl flex items-center justify-center text-bayanihan-teal font-bold uppercase">{activeChat.name.charAt(0)}</div>
                          <div>
                            <p className="text-sm font-bold text-gray-900">{activeChat.name}</p>
                            <p className="text-[10px] text-bayanihan-teal font-bold">Neighbor Status: Verified</p>
                          </div>
                        </div>
                        <button className="p-2 hover:bg-gray-100 rounded-xl transition-colors"><MoreVertical className="w-5 h-5 text-gray-400" /></button>
                      </div>
                      
                      {activeChat.hasOffer && (
                        <div className="bg-mango-yellow/10 border-b border-mango-yellow/20 px-6 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                               <div className="w-8 h-8 bg-mango-yellow rounded-lg flex items-center justify-center text-white">
                                  <Gavel className="w-4 h-4" />
                               </div>
                               <div>
                                  <p className="text-xs font-bold text-gray-900">Bid Received: <span className="text-mango-yellow-dark">₱{activeChat.offerAmount}</span></p>
                                  <p className="text-[10px] text-gray-500 font-medium tracking-tight">Sent {activeChat.time}</p>
                               </div>
                            </div>
                            <div className="flex items-center gap-2">
                               <button 
                                 onClick={() => {
                                    alert('Offer Accepted! Credits will be held until task completion.');
                                    setConversations(prev => prev.map(c => c.id === activeChatId ? {...c, hasOffer: false, messages: [...c.messages, { text: `Offer of ₱${c.offerAmount} Accepted!`, sender: 'me', time: 'Just now' }]} : c));
                                 }}
                                 className="bg-bayanihan-teal text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow-sm"
                               >
                                 Accept
                               </button>
                               <button 
                                 onClick={() => {
                                    setConversations(prev => prev.map(c => c.id === activeChatId ? {...c, hasOffer: false} : c));
                                 }}
                                 className="bg-white border border-gray-100 text-gray-400 px-4 py-1.5 rounded-lg text-xs font-bold"
                               >
                                 Ignore
                               </button>
                            </div>
                        </div>
                      )}

                      <div className="flex-1 p-6 space-y-6 overflow-y-auto bg-gray-50/30">
                        {activeChat.messages.map((m, i) => (
                          <div key={i} className={`flex ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`p-4 rounded-2xl max-w-[80%] shadow-sm ${m.sender === 'me' ? 'bg-bayanihan-teal text-white rounded-tr-none' : 'bg-white text-gray-700 border border-gray-100 rounded-tl-none'}`}>
                              <p className="text-sm font-medium">{m.text}</p>
                              <span className={`text-[10px] mt-2 block ${m.sender === 'me' ? 'text-white/60' : 'text-gray-400 font-semibold'}`}>{m.time}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="p-4 border-t border-gray-100 flex gap-4 bg-white">
                        <input 
                          type="text" 
                          placeholder="Type your reply..." 
                          className="flex-1 bg-gray-50 border border-gray-100 focus:ring-2 focus:ring-bayanihan-teal focus:border-bayanihan-teal rounded-2xl px-6 py-3 text-sm font-medium outline-none transition-all"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                        />
                        <button 
                          onClick={() => {
                            const bid = prompt('Enter your bid amount:');
                            if (bid) {
                              setConversations(prev => prev.map(c => {
                                if (c.id === activeChatId) {
                                  return {
                                    ...c,
                                    msg: `Offer: ₱${bid}`,
                                    time: 'Just now',
                                    messages: [...c.messages, { text: `I'd like to bid ₱${bid} for this service.`, sender: 'me', time: 'Just now' }]
                                  };
                                }
                                return c;
                              }));
                            }
                          }}
                          className="w-12 h-12 bg-white border border-gray-100 text-mango-yellow-dark rounded-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-sm"
                          title="Send Bid/Offer"
                        >
                           <Gavel className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={handleSendReply}
                          className="w-12 h-12 bg-bayanihan-teal text-white rounded-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-lg"
                        >
                          <Send className="w-5 h-5" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                      <Mail className="w-16 h-16 mb-4 opacity-10" />
                      <p className="font-bold">Select a conversation to start chatting</p>
                    </div>
                  )}
                </div>
            </div>
          )}

          {viewState === 'edit' && (
            <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm max-w-2xl mx-auto space-y-8">
               <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-display font-bold text-gray-900">Edit Profile Details</h3>
                  <button onClick={() => setViewState('overview')} className="p-2 hover:bg-gray-100 rounded-full"><X /></button>
               </div>

               <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                  <h4 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                     <Globe className="w-5 h-5 text-bayanihan-teal" />
                     App Language / Dialect
                  </h4>
                  <div className="flex flex-wrap gap-3">
                     {[
                        { code: 'en', label: 'English' },
                        { code: 'tl', label: 'Tagalog' },
                        { code: 'ceb', label: 'Cebuano (Bisaya)' }
                     ].map(lang => (
                        <button
                           key={lang.code}
                           type="button"
                           onClick={() => setTempLang(lang.code as Language)}
                           className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${tempLang === lang.code ? 'bg-bayanihan-teal text-white shadow-md' : 'bg-white border border-gray-200 text-gray-600 hover:border-bayanihan-teal'}`}
                        >
                           {lang.label}
                        </button>
                     ))}
                  </div>
               </div>
               
               <form onSubmit={async (e) => {
                 e.preventDefault();
                 setIsSaving(true);
                 const fd = new FormData(e.currentTarget);
                 const updates = {
                   phoneNumber: fd.get('phoneNumber') as string,
                   address: fd.get('address') as string,
                   skills: (fd.get('skills') as string).split(',').map(s => s.trim()).filter(Boolean),
                   portfolio: (fd.get('portfolio') as string).split(',').map(s => s.trim()).filter(Boolean),
                 };
                 
                 try {
                   await updateProfile(updates);
                   setLanguage(tempLang);
                   
                   // Simulate a slight delay so user sees the success animation
                   setTimeout(() => {
                     setIsSaving(false);
                     setViewState('overview');
                   }, 800);
                 } catch (err) {
                   setIsSaving(false);
                   alert('Error saving profile changes.');
                 }
               }} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Contact Number</label>
                    <input name="phoneNumber" type="text" defaultValue={userPrivateData?.phoneNumber} className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-medium" placeholder="09XX-XXX-XXXX" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Current Neighborhood Address</label>
                    <input name="address" type="text" defaultValue={userPrivateData?.address} className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-medium" placeholder="Block, Street, Village" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Skills (Comma separated)</label>
                    <textarea name="skills" defaultValue={userPrivateData?.skills?.join(', ')} className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-medium h-24" placeholder="Plumbing, Carpentry, Academic Tutor..." />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-400">Portfolio Image URLs (Comma separated)</label>
                    <textarea name="portfolio" defaultValue={userPrivateData?.portfolio?.join(', ')} className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-medium h-24" placeholder="https://image-url.com/a.jpg, https://..." />
                  </div>
                  
                  <div className="flex gap-4 pt-4">
                     <button type="button" onClick={() => setViewState('overview')} className="flex-1 py-4 border border-gray-100 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition-colors" disabled={isSaving}>Cancel</button>
                     <button type="submit" disabled={isSaving} className="flex-1 py-4 bg-bayanihan-teal text-white rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
                        {isSaving ? (
                           <><div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving...</>
                        ) : (
                           <><CheckCircle2 className="w-5 h-5" /> Save Changes</>
                        )}
                     </button>
                  </div>
               </form>
            </div>
          )}

          {viewState === 'notifications' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <section className="bg-white rounded-3xl p-6 border border-gray-100">
                  <h3 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
                     <Star className="text-mango-yellow w-5 h-5" />
                     Recent Feedback
                  </h3>
                  <div className="space-y-4">
                     {[
                       { from: 'Maria S.', text: 'Expert helper, very polite!', rating: 5, time: '2 days ago' },
                       { from: 'Dave G.', text: 'The drill was in perfect condition.', rating: 5, time: '1 week ago' },
                       { from: 'Liza P.', text: 'Punctual and professional.', rating: 4, time: '2 weeks ago' }
                     ].map((f, i) => (
                       <div key={i} className="p-4 bg-gray-50 rounded-2xl">
                          <div className="flex justify-between items-center mb-1">
                             <p className="font-bold text-sm text-gray-900">{f.from}</p>
                             <span className="text-[10px] text-gray-400 font-bold uppercase">{f.time}</span>
                          </div>
                          <div className="flex gap-0.5 mb-2">
                             {[...Array(f.rating)].map((_, i) => <Star key={i} className="w-3 h-3 fill-mango-yellow text-mango-yellow" />)}
                          </div>
                          <p className="text-xs text-gray-600 italic">&ldquo;{f.text}&rdquo;</p>
                       </div>
                     ))}
                  </div>
               </section>

               <section className="bg-white rounded-3xl p-6 border border-gray-100">
                  <h3 className="text-xl font-display font-bold mb-6 flex items-center gap-2">
                     <Bell className="text-red-400 w-5 h-5" />
                     Notifications
                  </h3>
                  <div className="space-y-4">
                     {[
                       { title: 'New Inbox Message', desc: 'Arnel wants to rent your ladder.', time: '10m ago', urgent: true },
                       { title: 'Verification Successful', desc: 'Your Barangay ID was approved.', time: '2h ago', urgent: false },
                       { title: 'Weekly Recap', desc: 'You helped 3 neighbors this week!', time: '1d ago', urgent: false }
                     ].map((n, i) => (
                       <div key={i} className={`p-4 rounded-2xl flex gap-4 ${n.urgent ? 'bg-red-50 border border-red-100' : 'bg-gray-50'}`}>
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${n.urgent ? 'bg-red-100 text-red-500' : 'bg-white text-gray-400'}`}>
                             <Bell className="w-5 h-5" />
                          </div>
                          <div>
                             <p className="text-sm font-bold text-gray-900">{n.title}</p>
                             <p className="text-xs text-gray-500">{n.desc}</p>
                             <p className="text-[10px] text-gray-400 mt-1 uppercase font-bold tracking-widest">{n.time}</p>
                          </div>
                       </div>
                     ))}
                  </div>
               </section>
            </div>
          )}

          {viewState === 'favorites' && (
             <div className="space-y-6">
                <h3 className="text-xl font-display font-bold text-gray-900">Saved Professionals & Items</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
                   {MOCK_LISTINGS.slice(0, 3).map(listing => (
                     <KB_ListingCard 
                       key={listing.id} 
                       listing={{...listing, isUnlocked: false}} 
                       onUnlock={() => onSelectListing(listing)}
                     />
                   ))}
                </div>
                <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-gray-200">
                   <Heart className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                   <p className="text-gray-400 font-medium">Add more favorites by clicking the heart icon on any post.</p>
                </div>
             </div>
          )}

          {viewState === 'history' && (
             <section className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
                <h3 className="text-xl font-display font-bold mb-8">Completed Neighborhood Transactions</h3>
                <div className="space-y-6">
                   {[
                     { title: 'Plumbing Repair', neighbor: 'Elena G.', date: 'May 12, 2026', amount: '₱450', type: 'Service' },
                     { title: 'Projector Rental', neighbor: 'Mario L.', date: 'Apr 30, 2026', amount: '₱15', type: 'Unlock' },
                     { title: 'Electrical Fix', neighbor: 'Roberto G.', date: 'Apr 25, 2026', amount: '₱0 (Swap)', type: 'Bayanihan' }
                   ].map((item, i) => (
                     <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-gray-50 rounded-2xl hover:bg-gray-50 transition-colors">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 bg-bayanihan-teal/10 rounded-xl flex items-center justify-center text-bayanihan-teal">
                              <CheckCircle2 className="w-6 h-6" />
                           </div>
                           <div>
                              <p className="font-bold text-gray-900">{item.title}</p>
                              <p className="text-xs text-gray-500">Transacted with {item.neighbor}</p>
                           </div>
                        </div>
                        <div className="mt-4 sm:mt-0 text-right">
                           <p className="font-bold text-gray-900">{item.amount}</p>
                           <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{item.date}</p>
                        </div>
                     </div>
                   ))}
                </div>
             </section>
          )}

          {viewState === 'moderation' && (
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <section className="bg-white rounded-3xl p-6 border border-gray-100">
                   <h3 className="text-xl font-display font-bold mb-4">Safety & Privacy Settings</h3>
                   <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl shadow-inner">
                         <div>
                            <p className="text-sm font-bold text-gray-900">Incognito Mode</p>
                            <p className="text-[10px] text-gray-500">Hide my exact location from search results</p>
                         </div>
                         <div className="w-12 h-6 bg-gray-200 rounded-full relative">
                            <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                         </div>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl shadow-inner">
                         <div>
                            <p className="text-sm font-bold text-gray-900">Neighborhood Radius</p>
                            <p className="text-[10px] text-gray-500">Only allow neighbors within 2km to see me</p>
                         </div>
                         <div className="w-12 h-6 bg-bayanihan-teal rounded-full relative">
                            <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm" />
                         </div>
                      </div>
                   </div>
                </section>

                <section className="bg-white rounded-3xl p-6 border border-gray-100">
                   <h3 className="text-xl font-display font-bold mb-4">Block List</h3>
                   <div className="space-y-3">
                      <div className="p-3 border border-gray-100 rounded-2xl flex items-center justify-between">
                         <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                               <User className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-medium text-gray-700">Generic Neighbor A</span>
                         </div>
                         <button className="text-[10px] font-bold text-bayanihan-teal uppercase tracking-widest px-3 py-1 hover:bg-bayanihan-teal/5 rounded-lg">Unblock</button>
                      </div>
                      <p className="text-[10px] text-gray-400 italic mt-4">Blocking a neighbor prevents them from seeing your posts or messaging you.</p>
                   </div>
                </section>
             </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// --- Admin Portal ---
function AdminPortal({ onBack }: { onBack: () => void }) {
  const [queue, setQueue] = useState([
    { id: '1', name: 'Ricardo Dalisay', type: 'UMID', date: '5 mins ago', userImg: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=400' },
    { id: '2', name: 'Narda Custodio', type: 'Barangay ID', date: '20 mins ago', userImg: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=400' }
  ]);

  const seedData = async () => {
    for (const listing of MOCK_LISTINGS) {
      const { id, ...data } = listing;
      try {
        await setDoc(doc(db, 'listings', id), {
          ...data,
          ownerId: 'system_seed' // For demo purposes
        });
      } catch (e) {
        console.error('Seed error:', e);
      }
    }
    alert('Mock and Service data seeded to Firestore!');
  };

  return (
    <div className="max-w-6xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft />
          </button>
          <h1 className="text-3xl font-display font-bold">Verification Queue</h1>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={seedData} 
            className="bg-mango-yellow text-gray-900 font-bold px-4 py-2 rounded-xl text-sm hover:bg-mango-yellow-dark transition-colors"
          >
            Seed Demo Listings
          </button>
          <div className="bg-bayanihan-teal/10 text-bayanihan-teal px-4 py-2 rounded-full font-bold text-sm flex items-center">
            {queue.length} Pending Approvals
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
        {queue.map(item => (
          <div key={item.id} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col md:flex-row gap-8">
            <div className="flex-1 space-y-4">
              <div className="flex items-center gap-4">
                <img src={item.userImg} className="w-16 h-16 rounded-2xl object-cover" />
                <div>
                  <h3 className="font-bold text-xl">{item.name}</h3>
                  <p className="text-sm text-gray-500">{item.type} • {item.date}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="aspect-video bg-gray-100 rounded-2xl flex items-center justify-center border-2 border-dashed border-gray-200">
                  <span className="text-xs text-gray-400 font-bold uppercase">ID Photo (Front)</span>
                </div>
                <div className="aspect-video bg-gray-100 rounded-2xl flex items-center justify-center border-2 border-dashed border-gray-200">
                  <span className="text-xs text-gray-400 font-bold uppercase">User Selfie</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col justify-center gap-3 min-w-[200px]">
              <button 
                onClick={() => setQueue(q => q.filter(x => x.id !== item.id))}
                className="w-full flex items-center justify-center gap-2 bg-bayanihan-teal text-white font-bold py-4 rounded-2xl hover:bg-bayanihan-teal-light"
              >
                <CheckCircle2 className="w-5 h-5" /> Approve
              </button>
              <button className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 font-bold py-4 rounded-2xl hover:bg-red-100">
                <XCircle className="w-5 h-5" /> Deny
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AppContent() {
  const { user, balance, deductCredits, status, loading, login, logout } = useApp();
  const [view, setView] = useState<'home' | 'detail' | 'admin' | 'profile' | 'create'>('home');
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user) {
      // clear unlocked IDs when no user; defer to avoid sync setState during render/effect
      setTimeout(() => setUnlockedIds([]), 0);
      return;
    }
    const q = query(collection(db, 'unlocks'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ids = snapshot.docs.map(doc => doc.data().listingId);
      setUnlockedIds(ids);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, 'unlocks');
    });
    return () => unsubscribe();
  }, [user]);

  const handleSelectListing = (l: Listing) => {
    setSelectedListing(l);
    setView('detail');
  };

  const handleUnlockRequest = () => {
    if (!user) {
      alert('Please log in first to unlock neighbor contacts.');
      login();
      return;
    }
    setShowModal(true);
  };

  const [isUnlocking, setIsUnlocking] = useState(false);
  const confirmUnlock = async () => {
    if (!selectedListing || !user) return;
    
    if (balance < 15) {
      alert('Insufficient KB Credits. You need ₱15 to unlock this neighbor. Your current balance is ₱' + balance);
      return;
    }

    setIsUnlocking(true);
    try {
      const success = await deductCredits(15);
        if (success) {
        const unlockRef = doc(collection(db, 'unlocks'));
        await setDoc(unlockRef, {
          userId: user.uid,
          listingId: selectedListing.id,
          targetUserId: selectedListing.ownerId || 'system',
          timestamp: serverTimestamp()
        });
        setShowModal(false);
      } else {
        alert('Could not deduct credits. Please try again.');
      }
    } catch (e) {
      console.error('Unlock error:', e);
      alert('Something went wrong. Please check your connection and try again.');
    } finally {
      setIsUnlocking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-bayanihan-teal">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-4 border-bayanihan-teal border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-30 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('home')}>
          <div className="w-10 h-10 bg-bayanihan-teal rounded-lg flex items-center justify-center">
            <span className="text-white font-display font-bold text-xl">K</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="font-display font-bold text-lg text-bayanihan-teal leading-none">KapitBahay</h1>
            <p className="text-[10px] text-gray-400 font-medium tracking-widest uppercase">Trusted Neighbors</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => user ? setView('create') : login()}
            className="hidden md:flex items-center gap-2 bg-bayanihan-teal text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-bayanihan-teal-light transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            Add Listing
          </button>

          {/* Admin Switcher (Demo Only) */}
          {(status === UserStatus.admin || status === UserStatus.supportStaff || true) && (
            <button 
              onClick={() => setView(view === 'admin' ? 'home' : 'admin')}
              className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 hover:text-bayanihan-teal"
            >
              <ShieldCheck className="w-4 h-4" />
              {view === 'admin' ? 'Exit Portal' : 'Admin'}
            </button>
          )}

          <div className="flex items-center gap-2 bg-mango-yellow/10 px-3 py-1.5 rounded-full border border-mango-yellow/20">
            <Wallet className="w-4 h-4 text-mango-yellow-dark" />
            <span className="text-sm font-bold text-mango-yellow-dark">₱{balance} KB</span>
          </div>
          
          {user ? (
            <button 
              onClick={() => setView('profile')} 
              className={`p-1 rounded-full border-2 transition-all ${view === 'profile' ? 'border-bayanihan-teal' : 'border-gray-100 hover:border-bayanihan-teal'}`}
            >
              <img src={user.photoURL || ''} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
            </button>
          ) : (
            <button 
              onClick={login}
              className="bg-bayanihan-teal text-white text-xs font-bold py-2 px-4 rounded-full transition-colors hover:bg-bayanihan-teal-light"
            >
              Login
            </button>
          )}
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 py-6 flex flex-col gap-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full"
          >
            {view === 'home' && (
              <HomeView onSelectListing={handleSelectListing} unlockedIds={unlockedIds} />
            )}
            {view === 'detail' && selectedListing && (
              <DetailView 
                listing={selectedListing} 
                isUnlocked={unlockedIds.includes(selectedListing.id)}
                onBack={() => setView('home')}
                onUnlock={handleUnlockRequest}
              />
            )}
            {view === 'admin' && (
              <AdminPortal onBack={() => setView('home')} />
            )}
            {view === 'profile' && (
              <ProfileView onSelectListing={handleSelectListing} />
            )}
            {view === 'create' && (
              <CreateListingView 
                onBack={() => setView('home')} 
                onComplete={() => {
                  setView('profile');
                  alert('Listing created! It will appear in your profile and search results after moderation.');
                }} 
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Add Listing FAB */}
      <button 
        onClick={() => user ? setView('create') : login()}
        className="md:hidden fixed bottom-6 right-6 w-14 h-14 bg-bayanihan-teal text-white rounded-full shadow-2xl flex items-center justify-center z-40"
      >
        <Plus className="w-6 h-6" />
      </button>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white rounded-3xl w-full max-w-md p-6 overflow-hidden shadow-2xl"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-bayanihan-teal/10 rounded-2xl flex items-center justify-center">
                  <Info className="text-bayanihan-teal w-6 h-6" />
                </div>
                <button onClick={() => setShowModal(false)} className="p-2 text-gray-400 hover:bg-gray-100 rounded-full">
                  <X />
                </button>
              </div>

              <h2 className="text-2xl font-display font-bold mb-2">Community Trust Agreement</h2>
              <p className="text-gray-600 mb-6 leading-relaxed text-sm">
                By unlocking this contact, you are entering a peer-to-peer neighborhood agreement. <span className="font-bold text-bayanihan-teal">KapitBahay</span> provides the connection, but you represent yourself as a trustworthy neighbor.
              </p>

              <div className="space-y-4 mb-6">
                 <div className="flex gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                   <div className="w-2 h-2 rounded-full bg-bayanihan-teal mt-1.5 shrink-0" />
                   <p className="text-xs text-gray-600 font-medium italic">&ldquo;I will respect the neighbor&apos;s privacy and use their contact info ONLY for this service/rent request.&rdquo;</p>
                 </div>
                 <div className="flex gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                   <div className="w-2 h-2 rounded-full bg-mango-yellow mt-1.5 shrink-0" />
                   <p className="text-xs text-gray-600 font-medium italic">&ldquo;I understand that payments for the service itself are handled directly between me and the neighbor.&rdquo;</p>
                 </div>
              </div>

              <div className="bg-mango-yellow/5 border border-mango-yellow/20 rounded-2xl p-4 mb-6">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500 font-medium uppercase text-[10px] tracking-wider">Unlock Fee</span>
                  <span className="font-bold text-mango-yellow-dark">₱15 KB</span>
                </div>
              </div>

              <KB_BayanihanButton 
                kids={isUnlocking ? "Processing..." : "I Agree & Unlock Now"} 
                onClick={confirmUnlock}
                disabled={isUnlocking}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
