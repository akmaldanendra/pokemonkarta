'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase'; // Client Supabase manual kita
import Link from 'next/link';
import { useRouter } from 'next/navigation'; // Buat nendang user
import PokemonModal from '@/components/PokemonModal';
import PokemonList from '@/components/PokemonList';

// --- 1. SETUP MAP (Dynamic Import biar ga error window) ---
const GameMap = dynamic(() => import('@/components/GameMap'), { 
  ssr: false, 
  loading: () => (
    <div className="h-full w-full flex flex-col items-center justify-center bg-gray-100 text-gray-400">
      <span className="loading loading-spinner loading-lg mb-2"></span>
      <span>Sedang memuat Peta Jogja... 🗺️</span>
    </div>
  )
});

export default function Home() {
  const router = useRouter();

  // --- STATE MANAGEMENT ---
  // Data
  const [spawns, setSpawns] = useState<any[]>([]);
  const [userLoc, setUserLoc] = useState<[number, number] | null>(null);
  const [user, setUser] = useState<any>(null); // Data User yang login
  const [role, setRole] = useState('player');  // Role: 'player' | 'admin'

  // UI State
  const [selectedPokemon, setSelectedPokemon] = useState<any>(null);
  const [routeTarget, setRouteTarget] = useState<[number, number] | null>(null);
  const [showList, setShowList] = useState(false); // Toggle Sidebar List
  
  // Search & Filter
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');

  // --- 2. AUTH & ROLE CHECK (Gerbang Utama) ---
  useEffect(() => {
    const checkSession = async () => {
      // a. Cek User Login
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        // Kalo ga ada user, tendang ke login
        router.push('/login');
        return;
      }
      setUser(user);

      // b. Cek Role (Admin/Player)
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      
      if (profile) {
        setRole(profile.role);
        console.log(`Login sebagai: ${profile.role} 👑`);
      }
    };

    checkSession();
  }, [router]);


  // --- 3. FETCH DATA (Ambil Pokemon dari Map) ---
  const fetchSpawns = async () => {
    let query = supabase.from('view_active_spawns').select('*');

    if (filterType !== 'All') query = query.eq('type', filterType);
    if (search) query = query.ilike('name', `%${search}%`);

    const { data } = await query;
    if (data) {
      setSpawns(data);
      // Auto buka list kalo user lagi searching
      if (search.length > 0) setShowList(true);
    }
  };

  // Auto Refresh data tiap 10 detik
  useEffect(() => {
    fetchSpawns();
    const interval = setInterval(fetchSpawns, 10000);
    return () => clearInterval(interval);
  }, [search, filterType]);


  // --- 4. GAMEPLAY HANDLERS ---

  // Klik Marker di Peta
  const handleMarkerClick = (spawn: any) => {
    // Normalisasi data biar masuk ke Modal
    const modalData = {
      ...spawn,
      pokedex: {
        id: spawn.pokedex_id,
        name: spawn.name,
        type: spawn.type,
        description: spawn.description,
        image_url: spawn.image_url
      }
    };
    setSelectedPokemon(modalData);
  };

  // Klik Item di List Sidebar
  const handleListClick = (spawn: any) => {
    handleMarkerClick(spawn);
    setShowList(false); // Tutup list di HP biar map keliatan
    // (Optional) Kalo mau map auto-center ke pokemon, logic-nya di GameMap
  };

  // LOGIC NANGKEP (CORE FEATURE + RBAC)
  const handleCatch = async (pokemon: any) => {
    if (!userLoc) return alert('GPS mati bang! Nyalain dulu.');

    // Hitung Jarak (Haversine)
    const R = 6371e3;
    const φ1 = userLoc[0] * Math.PI/180;
    const φ2 = pokemon.lat * Math.PI/180;
    const Δφ = (pokemon.lat - userLoc[0]) * Math.PI/180;
    const Δλ = (pokemon.lng - userLoc[1]) * Math.PI/180;
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    console.log(`Role: ${role}, Jarak: ${Math.floor(distance)}m`);

    // --- ATURAN MAIN (RULES) ---
    const MAX_RADIUS = 30; // Meter

    // 1. Validasi Role & Jarak
    if (role !== 'admin' && distance > MAX_RADIUS) {
      // Kalo Player biasa & kejauhan -> TOLAK
      return alert(`❌ KEJAUHAN BANG!\n\nStatus: Player Biasa\nJarak: ${Math.floor(distance)}m\nSyarat: < ${MAX_RADIUS}m\n\nMaju lagi dikit lah!`);
    }

    // 2. Proses Simpen ke Tas (Kalo lolos validasi)
    const { error } = await supabase.from('user_storage').insert({
      user_id: user.id, // Masuk ke tas user yg login
      pokedex_id: pokemon.pokedex_id
    });

    if (!error) {
      // 3. Hapus dari Map (Biar ga ditangkep user lain)
      await supabase.from('active_spawns').delete().eq('id', pokemon.id);

      // Feedback User
      const msg = role === 'admin'
        ? `🔥 CHEAT MODE ACTIVE!\nSukses nangkep ${pokemon.name} dari jarak ${Math.floor(distance)}m!`
        : `✅ MANTAP!\n${pokemon.name} ketangkep! Jarak aman (${Math.floor(distance)}m).`;

      alert(msg);
      setSelectedPokemon(null);
      setRouteTarget(null);
      fetchSpawns(); // Refresh Map
    } else {
      console.error(error);
      alert('Gagal simpen ke database. Cek koneksi!');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  // --- 5. RENDER UI ---
  return (
    <div className="h-screen w-screen relative overflow-hidden bg-gray-100 flex flex-col">
      
      {/* --- TOP BAR (Floating) --- */}
      <div className="absolute top-4 left-4 right-4 z-[500] max-w-2xl mx-auto flex gap-2 items-start">
        
        {/* Search Container */}
        <div className="bg-white/90 backdrop-blur-md p-2 rounded-xl shadow-xl flex-1 flex flex-col gap-2 border border-white/50">
          <div className="flex gap-2 items-center">
            {/* Tombol Toggle List */}
            <button 
              onClick={() => setShowList(!showList)}
              className={`btn btn-sm btn-circle ${showList ? 'btn-primary' : 'btn-ghost'}`}
            >
              📋
            </button>

            {/* Input Search */}
            <input 
              type="text" 
              placeholder="Cari Pokemon..." 
              className="input input-sm input-ghost flex-1 text-gray-800 placeholder:text-gray-400 font-medium"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if(e.target.value.length > 0) setShowList(true);
              }}
            />

            {/* Tombol Logout (Kecil aja) */}
            <button onClick={handleLogout} className="btn btn-xs btn-error btn-outline" title="Logout">
              Exit
            </button>
          </div>

          {/* Filter Dropdown (Optional tampilan baris kedua) */}
          <select 
             className="select select-xs select-ghost w-full text-gray-600"
             onChange={(e) => setFilterType(e.target.value)}
          >
             <option value="All">Semua Tipe</option>
             <option value="Fire">Fire 🔥</option>
             <option value="Water">Water 💧</option>
             <option value="Electric">Electric ⚡</option>
             <option value="Grass">Grass 🌿</option>
          </select>
        </div>

        {/* Tombol Tas */}
        <Link 
          href="/storage" 
          className="btn btn-square btn-primary h-14 w-14 shadow-xl text-2xl border-2 border-white"
        >
          🎒
        </Link>
      </div>


      {/* --- MAIN AREA (Map + Sidebar) --- */}
      <div className="flex-1 relative w-full h-full">
        
        {/* A. GAME MAP (Background) */}
        <div className="absolute inset-0 z-0">
          <GameMap 
            spawns={spawns} 
            userLoc={userLoc}
            setUserLoc={setUserLoc}
            onMarkerClick={handleMarkerClick}
            routeTarget={routeTarget}
          />
        </div>

        {/* B. LIST SIDEBAR (Overlay) */}
        {/* Logic: Desktop di kiri, Mobile slide dari bawah */}
        <div className={`
            absolute z-[400] transition-transform duration-300 ease-in-out shadow-2xl
            md:top-24 md:bottom-4 md:left-4 md:w-96 md:rounded-2xl
            bottom-0 left-0 right-0 top-[40%] rounded-t-2xl
            ${showList ? 'translate-y-0 md:translate-x-0' : 'translate-y-[120%] md:-translate-x-[120%]'}
        `}>
          <div className="bg-white/95 backdrop-blur h-full flex flex-col md:rounded-2xl overflow-hidden border border-gray-200">
             {/* Handle buat tutup di mobile */}
             <div 
               className="md:hidden flex justify-center p-3 cursor-pointer bg-gray-50 border-b"
               onClick={() => setShowList(false)}
             >
                <div className="w-12 h-1.5 bg-gray-300 rounded-full"></div>
             </div>

             {/* Component List */}
             <PokemonList 
               spawns={spawns}
               userLoc={userLoc}
               onItemClick={handleListClick}
             />
          </div>
        </div>

      </div>


      {/* --- MODAL DETAIL --- */}
      {selectedPokemon && (
        <PokemonModal 
          pokemon={selectedPokemon}
          onClose={() => setSelectedPokemon(null)}
          onCatch={handleCatch}
          onRoute={(p: any) => {
            setRouteTarget([p.lat, p.lng]);
            setSelectedPokemon(null);
            setShowList(false);
          }}
        />
      )}

      {/* --- GPS & ROLE INDICATOR (Bottom) --- */}
      <div className="absolute bottom-6 left-0 right-0 flex flex-col items-center gap-2 pointer-events-none z-[500]">
         {/* Role Badge */}
         <div className={`badge ${role === 'admin' ? 'badge-error' : 'badge-primary'} shadow-lg font-bold uppercase`}>
            Role: {role}
         </div>

         {/* GPS Badge */}
         {userLoc ? (
           <div className="bg-white/90 backdrop-blur px-4 py-1 rounded-full shadow-md border border-green-400 text-xs font-bold text-green-700 flex items-center gap-2">
             <span className="relative flex h-2 w-2">
               <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
               <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
             </span>
             GPS CONNECTED
           </div>
         ) : (
           <div className="bg-white/90 backdrop-blur px-4 py-1 rounded-full shadow-md border border-yellow-400 text-xs font-bold text-yellow-700 animate-pulse">
             MENCARI LOKASI...
           </div>
         )}
      </div>

    </div>
  );
}