'use client';

export default function PokemonModal({ pokemon, onClose, onRoute, onCatch }: any) {
  if (!pokemon) return null;

  // Warna background based on Type (Biar detail kecil tapi asik)
  const bgColors: any = {
    Fire: 'bg-red-100 text-red-800',
    Water: 'bg-blue-100 text-blue-800',
    Electric: 'bg-yellow-100 text-yellow-800',
    Grass: 'bg-green-100 text-green-800',
  };

  const themeColor = bgColors[pokemon.pokedex.type] || 'bg-gray-100 text-gray-800';

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden relative">
        
        {/* Header Gambar */}
        <div className={`h-32 ${themeColor.split(' ')[0]} flex items-center justify-center relative`}>
           {/* Tombol Close */}
          <button 
            onClick={onClose}
            className="absolute top-2 right-2 btn btn-circle btn-sm btn-ghost bg-white/50"
          >✕</button>
          
          {/* Placeholder Gambar (Nanti ganti URL asli) */}
          <div className="text-6xl">👾</div> 
        </div>

        {/* Content */}
        <div className="p-5 text-center">
          <h2 className="text-2xl font-bold mb-1">{pokemon.pokedex.name}</h2>
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${themeColor}`}>
            {pokemon.pokedex.type}
          </span>
          
          <p className="text-gray-500 text-sm mt-4 min-h-[60px]">
            {pokemon.pokedex.description || "Pokemon misterius yang berkeliaran di Jogja."}
          </p>

          <div className="divider my-2"></div>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-center">
            <button 
              className="btn flex-1 btn-outline btn-info"
              onClick={() => onRoute(pokemon)}
            >
              📍 Rute
            </button>
            <button 
              className="btn flex-1 btn-primary"
              onClick={() => onCatch(pokemon)}
            >
              🕸️ Tangkap
            </button>
          </div>
          
          <div className="text-xs text-gray-400 mt-4">
            Koordinat: {pokemon.lat.toFixed(4)}, {pokemon.lng.toFixed(4)}
          </div>
        </div>
      </div>
    </div>
  );
}