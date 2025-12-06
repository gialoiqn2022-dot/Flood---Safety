
import React, { useEffect, useRef, useState } from 'react';
import { Coordinates, SafeZone } from '../types';
import { fetchRoute } from '../services/routingService';

interface TacticalMapProps {
  userLocation: Coordinates;
  safeZones: SafeZone[];
  selectedZone: SafeZone | null;
  onZoneSelect: (zone: SafeZone) => void;
  locationHistory?: Coordinates[]; // For drawing path
}

declare global {
  interface Window {
    L: any;
  }
}

const TacticalMap: React.FC<TacticalMapProps> = ({ userLocation, safeZones, selectedZone, onZoneSelect, locationHistory = [] }) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const routeLineRef = useRef<any>(null);
  const pathLineRef = useRef<any>(null);
  const accuracyCircleRef = useRef<any>(null);

  useEffect(() => {
    if (!mapContainer.current || !window.L) return;

    // Initialize Map if not already done
    if (!mapInstance.current) {
      mapInstance.current = window.L.map(mapContainer.current, {
        zoomControl: false,
        attributionControl: false,
        // Maximize interactivity for 2D map
        touchZoom: true,
        scrollWheelZoom: true,
        dragging: true,
        doubleClickZoom: true, // Enabled
        boxZoom: true,         // Enabled
        keyboard: true,        // Enabled
        tap: true,             // Enabled for mobile
        trackResize: true
      }).setView([userLocation.lat, userLocation.lng], 19); // High zoom (19) shows building footprints

      // Use OSM HOT style for better building/street contrast and color
      window.L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: 'map-tiles' 
      }).addTo(mapInstance.current);
    }

    // --- USER MARKER & ACCURACY ---
    if (accuracyCircleRef.current) mapInstance.current.removeLayer(accuracyCircleRef.current);

    // Accuracy Circle
    if (userLocation.accuracy) {
        accuracyCircleRef.current = window.L.circle([userLocation.lat, userLocation.lng], {
            radius: userLocation.accuracy,
            color: '#3b82f6',
            fillColor: '#3b82f6',
            fillOpacity: 0.1,
            weight: 1,
            dashArray: '4, 4'
        }).addTo(mapInstance.current);
    }

    // --- DRAW TRAVELED PATH (History) ---
    if (pathLineRef.current) mapInstance.current.removeLayer(pathLineRef.current);
    if (locationHistory.length > 1) {
        const pathLatLngs = locationHistory.map(loc => [loc.lat, loc.lng]);
        pathLineRef.current = window.L.polyline(pathLatLngs, {
            color: '#3b82f6', // Blue
            weight: 4,
            opacity: 0.6,
            lineCap: 'round'
        }).addTo(mapInstance.current);
    }

    // --- SAFE ZONES ---
    markersRef.current.forEach(m => mapInstance.current.removeLayer(m));
    markersRef.current = [];

    // Re-add User Marker
    const userIcon = window.L.divIcon({
      className: 'custom-user-icon',
      html: `
        <div class="relative flex items-center justify-center">
            <div class="w-20 h-20 bg-blue-500/30 rounded-full animate-ping absolute"></div>
            <div class="w-6 h-6 bg-blue-600 rounded-full border-[3px] border-white shadow-[0_0_20px_rgba(37,99,235,0.8)] relative z-10"></div>
            <div class="absolute -bottom-9 bg-blue-700 text-xs text-white font-black px-3 py-1 rounded-full whitespace-nowrap shadow-lg border border-white/20">TÔI</div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
    const userMarker = window.L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 }).addTo(mapInstance.current);
    markersRef.current.push(userMarker);

    safeZones.forEach(zone => {
      const isSelected = selectedZone?.name === zone.name;
      
      let colorClass = '';
      let shadowClass = '';
      let iconSvg = '';

      if (zone.type === 'HOSPITAL') {
          colorClass = 'bg-red-600'; 
          shadowClass = 'shadow-red-600/60';
          iconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
      } else if (zone.type === 'HIGH_GROUND') {
          colorClass = 'bg-orange-600';
          shadowClass = 'shadow-orange-600/60';
          iconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>';
      } else {
          colorClass = 'bg-emerald-600';
          shadowClass = 'shadow-emerald-600/60';
          iconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
      }

      const zoneIcon = window.L.divIcon({
        className: 'custom-zone-icon',
        html: `
          <div class="flex flex-col items-center group cursor-pointer transition-transform duration-300 ${isSelected ? 'scale-125 z-50' : 'scale-100'}">
             <div class="w-14 h-14 rounded-full ${colorClass} ${isSelected ? 'animate-bounce' : ''} flex items-center justify-center text-white border-[4px] border-white shadow-2xl ${shadowClass}">
                ${iconSvg}
             </div>
             <div class="${colorClass} text-white text-xs font-black px-3 py-1 rounded-full mt-2 whitespace-nowrap border-2 border-white shadow-lg transform -translate-y-1">
                ${zone.name}
             </div>
          </div>
        `,
        iconSize: [56, 80],
        iconAnchor: [28, 70]
      });

      const marker = window.L.marker([zone.coords.lat, zone.coords.lng], { icon: zoneIcon })
        .addTo(mapInstance.current)
        .on('click', () => onZoneSelect(zone));
      
      markersRef.current.push(marker);
    });

  }, [userLocation, safeZones, selectedZone, locationHistory]);

  // --- ROUTING EFFECT (Separate from Map Init) ---
  useEffect(() => {
    if (!mapInstance.current || !window.L) return;
    
    if (routeLineRef.current) mapInstance.current.removeLayer(routeLineRef.current);

    const drawRoute = async () => {
      if (selectedZone) {
        const path = await fetchRoute(userLocation, selectedZone.coords);
        
        let latlngs: any[] = path;
        
        if (path.length === 0) {
           latlngs = [
            [userLocation.lat, userLocation.lng],
            [selectedZone.coords.lat, selectedZone.coords.lng]
          ];
        }

        // Draw Route Line - Enhanced Visualization
        routeLineRef.current = window.L.polyline(latlngs, {
          color: '#f59e0b', // Amber/Orange
          weight: 8, 
          opacity: 0.9, 
          lineCap: 'round',
          dashArray: '1, 15', // Dashed line
          className: 'animate-pulse'
        }).addTo(mapInstance.current);
        
        mapInstance.current.fitBounds(window.L.latLngBounds(latlngs), { padding: [80, 80] });
      }
    };

    drawRoute();

  }, [selectedZone, userLocation]);

  return (
    <div className="w-full h-full bg-slate-900 relative">
      <div ref={mapContainer} className="w-full h-full z-0" style={{ filter: 'brightness(0.95)' }} />
      
      {/* Overlay HUD - Improved Opacity and Font Size */}
      <div className="absolute top-5 left-5 z-[400] flex flex-col gap-3">
         <div className="bg-slate-900/[.98] backdrop-blur-xl px-4 py-2.5 rounded-2xl border border-blue-500/50 shadow-2xl flex items-center gap-3">
            <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse shadow-[0_0_12px_#3b82f6]"></div>
            <span className="text-xs text-blue-400 font-black tracking-widest">
               {userLocation.accuracy ? `GPS ±${userLocation.accuracy.toFixed(0)}m` : 'ĐANG ĐỊNH VỊ...'}
            </span>
         </div>
      </div>
      
      <div className="absolute bottom-2 right-2 z-[400] text-[10px] text-slate-600 font-bold bg-white/70 px-2 py-0.5 rounded backdrop-blur-sm">
        OpenStreetMap • OSRM Routing
      </div>
    </div>
  );
};

export default TacticalMap;
