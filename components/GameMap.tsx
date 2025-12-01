'use client';

import { MapContainer, TileLayer, Marker, useMap, useMapEvents, Polyline, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import { useState, useEffect } from 'react';
import L from 'leaflet';

// --- ICON SETUP (Pake CDN biar anti-ribet) ---
const pokeIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png',
  iconSize: [45, 45],
  iconAnchor: [22, 22],
  popupAnchor: [0, -20],
});

const userIcon = new L.DivIcon({
  className: 'bg-transparent',
  html: '<div style="background-color: #3b82f6; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>',
});

// --- SUB-COMPONENT: GPS TRACKER ---
function UserLocationHandler({ setUserLoc }: { setUserLoc: (loc: [number, number]) => void }) {
  const map = useMap();
  const [position, setPosition] = useState<L.LatLng | null>(null);

  useMapEvents({
    locationfound(e) {
      setPosition(e.latlng);
      setUserLoc([e.latlng.lat, e.latlng.lng]);
      // Sekali ketemu, map langsung geser ke user (optional, gue disable biar ga ganggu navigasi map)
      // map.flyTo(e.latlng, 15); 
    },
  });

  useEffect(() => {
    // Request GPS High Accuracy
    map.locate({ watch: true, enableHighAccuracy: true }); 
  }, [map]);

  return position === null ? null : (
    <>
      <Marker position={position} icon={userIcon} />
      {/* Lingkaran area 50m (Radius tangkap) */}
      <Circle center={position} radius={50} pathOptions={{ color: '#22c55e', fillColor: '#22c55e', fillOpacity: 0.1, weight: 1, dashArray: '5,5' }} />
    </>
  );
}

// --- SUB-COMPONENT: RUTE GARIS ---
function RouteLayer({ userLoc, targetLoc }: { userLoc: [number, number] | null, targetLoc: [number, number] | null }) {
  const [positions, setPositions] = useState<[number, number][]>([]);
  const map = useMap();

  useEffect(() => {
    if (!userLoc || !targetLoc) {
      setPositions([]);
      return;
    }

    const fetchRoute = async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${userLoc[1]},${userLoc[0]};${targetLoc[1]},${targetLoc[0]}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
          const coords = data.routes[0].geometry.coordinates.map((c: number[]) => [c[1], c[0]]);
          setPositions(coords);
          // Zoom biar rute keliatan semua
          const bounds = L.latLngBounds(coords);
          map.fitBounds(bounds, { padding: [50, 50] });
        }
      } catch (err) {
        console.error("Gagal ambil rute:", err);
      }
    };

    fetchRoute();
  }, [userLoc, targetLoc, map]);

  return positions.length > 0 ? <Polyline positions={positions} color="#ef4444" weight={5} opacity={0.8} /> : null;
}

// --- MAIN COMPONENT ---
interface GameMapProps {
  spawns: any[];
  userLoc: [number, number] | null;
  setUserLoc: (loc: [number, number]) => void;
  onMarkerClick: (spawn: any) => void;
  routeTarget: [number, number] | null;
}

export default function GameMap({ spawns, userLoc, setUserLoc, onMarkerClick, routeTarget }: GameMapProps) {
  // Default Map: Tugu Jogja
  const defaultCenter: [number, number] = [-7.7829, 110.3670];

  return (
    <MapContainer 
      center={defaultCenter} 
      zoom={14} 
      style={{ height: '100%', width: '100%' }} 
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <UserLocationHandler setUserLoc={setUserLoc} />
      <RouteLayer userLoc={userLoc} targetLoc={routeTarget} />

      {/* Render Marker pake data bersih dari VIEW */}
      {spawns.map((spawn) => (
        <Marker 
          key={spawn.id} 
          position={[spawn.lat, spawn.lng]} 
          icon={pokeIcon}
          eventHandlers={{
            click: () => onMarkerClick(spawn),
          }}
        />
      ))}
    </MapContainer>
  );
}