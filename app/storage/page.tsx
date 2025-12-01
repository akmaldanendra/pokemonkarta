'use client';
import { supabase } from '@/utils/supabase'; // GANTI JADI INI
import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function StoragePage() {
  const [myPokemons, setMyPokemons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getStorage() {
      // Join table user_storage sama pokedex
      const { data, error } = await supabase
        .from('user_storage')
        .select(`
          id,
          caught_at,
          pokedex ( name, type, image_url, description )
        `)
        .order('caught_at', { ascending: false });

      if (data) setMyPokemons(data);
      setLoading(false);
    }

    getStorage();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-4 pb-20">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Tas Saya 🎒</h1>
        <Link href="/" className="btn btn-sm btn-ghost">← Kembali ke Map</Link>
      </div>

      {loading ? (
        <div className="text-center mt-20">Loading tas...</div>
      ) : myPokemons.length === 0 ? (
        <div className="text-center mt-20 text-gray-400">
          <p className="text-4xl mb-2">🕸️</p>
          <p>Belum ada tangkapan nih, Bang. Gas cari!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {myPokemons.map((item) => (
            <div key={item.id} className="card bg-white shadow-md border border-gray-100 compact">
              <div className="card-body p-4 text-center">
                <div className="text-4xl mb-2">👾</div>
                <h2 className="card-title justify-center text-sm">{item.pokedex.name}</h2>
                <div className="badge badge-outline badge-xs mb-2">{item.pokedex.type}</div>
                <p className="text-[10px] text-gray-400">
                  Ditangkap: {new Date(item.caught_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}