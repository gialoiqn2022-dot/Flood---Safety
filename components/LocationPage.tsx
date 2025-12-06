import React, { useEffect, useRef } from 'react';
import { Coordinates, SensorData } from '../types';
import { MapPin, Compass, Navigation, Signal, Satellite, Crosshair, Mountain } from 'lucide-react';

interface LocationPageProps {
  location: Coordinates;
  sensorData: SensorData;
}

declare global {
  interface Window {
    L: any;
  }
}

const LocationPage: React.FC<LocationPageProps> = ({ location, sensorData }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || !window.L) return;

    // Initialize Map
    if (!mapInstance.current) {
      mapInstance.current = window.L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
        dragging: false, // Fixed view for dashboard feel
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
        boxZoom: false
      }).setView([location.lat, location.lng], 16);

      // Use the same high-contrast HOT tiles as the tactical map
      window.L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
        className: 'map-tiles filter brightness-75 contrast-125' // Darker, higher contrast for dashboard
      }).addTo(mapInstance.current);
    } else {
      mapInstance.current.setView([location.lat, location.lng], 16);
    }

    // Update Marker
    if (markerRef.current) mapInstance.current.removeLayer(markerRef.current);
    
    const customIcon = window.L.divIcon({
        className: 'location-page-marker',
        html: `<div class="relative flex items-center justify-center">
                 <div class="absolute w-32 h-32 border border-blue-500/30 rounded-full animate-[ping_3s_linear_infinite]"></div>
                 <div class="absolute w-16 h-16 border border-blue-400/50 rounded-full"></div>
                 <div class="w-1 h-8 bg-blue-500 absolute"></div>
                 <div class="w-8 h-1 bg-blue-500 absolute"></div>
                 <div class="w-4 h-4 bg-blue-400 rounded-full shadow-[0_0_15px_#3b82f6] z-10"></div>
               </div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    markerRef.current = window.L.marker([location.lat, location.lng], { icon: customIcon }).addTo(mapInstance.current);

    // Update Accuracy Circle
    if (circleRef.current) mapInstance.current.removeLayer(circleRef.current);
    if (location.accuracy) {
        circleRef.current = window.L.circle([location.lat, location.lng], {
            radius: location.accuracy,
            color: '#3b82f6',
            weight: 1,
            fillColor: '#3b82f6',
            fillOpacity: 0.1,
            dashArray: '5, 5'
        }).addTo(mapInstance.current);
        
        // Fit bounds to show accuracy circle if it's large
        if (location.accuracy > 100) {
            mapInstance.current.fitBounds(circleRef.current.getBounds(), { padding: [20, 20] });
        }
    }

  }, [location]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
       <div className="flex justify-between items-end">
         <h2 className="text-xl font-bold flex items-center gap-2 text-blue-400 uppercase tracking-wider">
            <Crosshair className="w-5 h-5 animate-spin-slow" /> Vị Trí Chính Xác
         </h2>
         <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
            <Satellite size={12} className="text-green-500"/>
            GPS LIVE FIX
         </span>
       </div>

      {/* Live Map Container */}
      <div className="relative aspect-square w-full bg-slate-900 rounded-3xl overflow-hidden border-2 border-slate-700 shadow-2xl shadow-blue-900/20">
         
         <div ref={mapRef} className="absolute inset-0 z-0 bg-slate-900" />
         
         {/* HUD Overlay - Updated opacity to 0.98 */}
         <div className="absolute inset-0 z-10 pointer-events-none">
            {/* Corners */}
            <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-blue-500/50 rounded-tl-lg"></div>
            <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-blue-500/50 rounded-tr-lg"></div>
            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-blue-500/50 rounded-bl-lg"></div>
            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-blue-500/50 rounded-br-lg"></div>

            {/* Center Data - Updated Background */}
            <div className="absolute top-6 left-1/2 transform -translate-x-1/2 bg-slate-900/[.98] px-6 py-2.5 rounded-full border border-blue-500/40 backdrop-blur-xl shadow-xl flex flex-col items-center">
                <span className="text-[10px] text-blue-300 font-bold uppercase tracking-widest">Tọa độ mục tiêu</span>
                <span className="text-lg font-mono text-white font-black tracking-tighter">
                    {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
                </span>
            </div>
         </div>
      </div>

      {/* Detailed Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
         {/* Altitude */}
         <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 relative overflow-hidden group">
            <div className="absolute right-0 top-0 p-3 opacity-10">
                <Compass size={40} />
            </div>
            <div className="text-xs text-slate-400 font-bold uppercase mb-1 flex items-center gap-1">
                <Mountain size={14} className="text-emerald-500"/> Độ cao
            </div>
            <div className="text-2xl font-mono font-bold text-emerald-400">
                {(12 - sensorData.waterLevel * 2).toFixed(1)} <span className="text-sm text-slate-500">m</span>
            </div>
            <div className="w-full bg-slate-700 h-1 mt-2 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 w-[60%]"></div>
            </div>
         </div>

         {/* Accuracy */}
         <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 relative overflow-hidden">
             <div className="absolute right-0 top-0 p-3 opacity-10">
                <Navigation size={40} />
            </div>
            <div className="text-xs text-slate-400 font-bold uppercase mb-1 flex items-center gap-1">
                <Crosshair size={14} className="text-orange-500"/> Sai số
            </div>
            <div className="text-2xl font-mono font-bold text-orange-400">
                ±{Math.round(location.accuracy || 0)} <span className="text-sm text-slate-500">m</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
                {location.accuracy && location.accuracy < 10 ? 'Tuyệt đối' : 'Chấp nhận được'}
            </div>
         </div>

         {/* Region */}
         <div className="col-span-2 bg-slate-800 p-4 rounded-2xl border border-slate-700 flex items-center justify-between">
            <div>
                <div className="text-xs text-slate-400 font-bold uppercase mb-1 flex items-center gap-1">
                    <MapPin size={14} className="text-blue-500"/> Khu vực
                </div>
                <div className="text-lg font-bold text-white">
                    Quy Nhơn, Bình Định
                </div>
            </div>
            <div className="text-right">
                <div className="text-[10px] text-slate-500 font-mono">UTM ZONE 49P</div>
                <div className="text-[10px] text-slate-500 font-mono">DATUM WGS-84</div>
            </div>
         </div>
      </div>

      <button 
        onClick={() => navigator.clipboard.writeText(`${location.lat}, ${location.lng}`)}
        className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl shadow-lg shadow-blue-600/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
      >
        <Signal size={18} /> GỬI TỌA ĐỘ CHO CỨU HỘ
      </button>
    </div>
  );
};

export default LocationPage;