'use client';
import { calculateDistance, calculateETA, getMockAddress } from '@/utils/geoHelper';

interface PokemonListProps {
  spawns: any[];
  userLoc: [number, number] | null;
  onItemClick: (spawn: any) => void;
}

export default function PokemonList({ spawns, userLoc, onItemClick }: PokemonListProps) {
  if (!spawns || spawns.length === 0) return null;

  // Urutin dari yang terdekat (Kalo GPS nyala)
  const sortedSpawns = [...spawns].sort((a, b) => {
    if (!userLoc) return 0;
    const distA = calculateDistance(userLoc[0], userLoc[1], a.lat, a.lng);
    const distB = calculateDistance(userLoc[0], userLoc[1], b.lat, b.lng);
    return distA - distB;
  });

  return (
    <div className="flex flex-col gap-3 p-4 pb-20 overflow-y-auto h-full bg-gray-50/50 backdrop-blur-sm">
      <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">
        Hasil Pencarian ({sortedSpawns.length})
      </h2>

      {sortedSpawns.map((spawn) => {
        // Hitung data real-time
        let distanceText = "??? km";
        let etaText = "-- mnt";
        let address = getMockAddress(spawn.lat, spawn.lng);

        if (userLoc) {
          const dist = calculateDistance(userLoc[0], userLoc[1], spawn.lat, spawn.lng);
          distanceText = dist > 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.floor(dist)} m`;
          etaText = calculateETA(dist);
        }

        return (
          <div 
            key={spawn.id}
            onClick={() => onItemClick(spawn)}
            className="card bg-white shadow-sm border border-gray-100 hover:shadow-md transition-all cursor-pointer rounded-xl flex flex-row overflow-hidden h-32 group"
          >
            {/* Bagian Kiri: Info Text */}
            <div className="flex-1 p-3 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-gray-800 text-lg group-hover:text-blue-600 transition-colors">
                  {spawn.name}
                </h3>
                <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                  <span>⭐ 4.8</span>
                  <span>•</span>
                  <span>{spawn.type}</span>
                  <span>•</span>
                  <span>Rp Free</span>
                </div>
                <p className="text-[10px] text-gray-400 mt-2 line-clamp-1">
                  {address}
                </p>
              </div>

              {/* Info Jarak & Waktu */}
              <div className="flex items-center gap-2 mt-2">
                {userLoc ? (
                    <div className="badge badge-sm badge-ghost gap-1 text-xs text-gray-600">
                        🚗 {etaText}
                    </div>
                ) : <span className="text-[10px] text-red-400">Nyalain GPS bang</span>}
                
                <span className="text-xs font-bold text-gray-600">
                    {distanceText}
                </span>
              </div>
            </div>

            {/* Bagian Kanan: Gambar (Mirip Screenshot) */}
            <div className="w-28 bg-gray-100 relative">
               {/* Image asli Pokemon */}
              <img 
                src={spawn.image_url || "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png"} 
                alt={spawn.name}
                className="w-full h-full object-cover p-4 group-hover:scale-110 transition-transform duration-300"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}