import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

// Setup Supabase manual buat di API Route (Server Side)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Batas Koordinat JOGJA (Kira-kira kotak ngelilingin ringroad + dikit)
const JOGJA_BOUNDS = {
  minLat: -7.8300, // Selatan
  maxLat: -7.7400, // Utara
  minLng: 110.3200, // Barat
  maxLng: 110.4200, // Timur
};

export async function GET() {
  // 1. Cek dulu ada berapa pokemon idup
  const { count } = await supabase
    .from('active_spawns')
    .select('*', { count: 'exact', head: true });

  // 2. Kalo udah 15, gausah spawn lagi (Biar ga penuh)
  if (count && count >= 15) {
    return NextResponse.json({ message: 'Map penuh bang, udah 15 biji.' });
  }

  // 3. Logic Random Koordinat
  const randomLat = JOGJA_BOUNDS.minLat + Math.random() * (JOGJA_BOUNDS.maxLat - JOGJA_BOUNDS.minLat);
  const randomLng = JOGJA_BOUNDS.minLng + Math.random() * (JOGJA_BOUNDS.maxLng - JOGJA_BOUNDS.minLng);

  // 4. Ambil 1 Pokemon Random dari Pokedex buat dimunculin
  // (Asumsi ID pokedex 1-3 udah ada di database lo)
  const randomDexId = Math.floor(Math.random() * 3) + 1; 

  // 5. Masukin ke Database Spasial
  const { data, error } = await supabase
    .from('active_spawns')
    .insert({
      pokedex_id: randomDexId,
      // Format PostGIS: ST_SetSRID(ST_MakePoint(LNG, LAT), 4326)
      location: `SRID=4326;POINT(${randomLng} ${randomLat})` 
    })
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ message: 'Pokemon baru muncul!', data });
}