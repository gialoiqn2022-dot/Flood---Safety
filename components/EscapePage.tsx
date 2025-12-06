import React from 'react';
import TacticalMap from './TacticalMap';
import { Coordinates, SafeZone } from '../types';
import { Navigation, Mic, Volume2, ShieldCheck, ArrowRight, HeartPulse, Mountain } from 'lucide-react';

interface EscapePageProps {
  location: Coordinates;
  safeZones: SafeZone[];
  guidanceText: string;
  selectedZone: SafeZone | null;
  onSelectZone: (zone: SafeZone) => void;
  onSpeak: (text: string) => void;
}

const EscapePage: React.FC<EscapePageProps> = ({ location, safeZones, guidanceText, selectedZone, onSelectZone, onSpeak }) => {
  
  const getZoneConfig = (type: string) => {
      switch(type) {
          case 'HOSPITAL': 
             return { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', icon: <HeartPulse size={24} /> };
          case 'HIGH_GROUND':
             return { color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30', icon: <Mountain size={24} /> };
          default:
             return { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: <ShieldCheck size={24} /> };
      }
  }

  return (
    <div className="flex flex-col space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <div className="flex justify-between items-center shrink-0">
         <h2 className="text-2xl font-black flex items-center gap-3 text-emerald-400 uppercase tracking-wider">
            <Navigation className="w-7 h-7" /> Lộ Trình 2025
         </h2>
         <span className="text-xs bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-500/40 font-black tracking-widest">
            GPS LIVE
         </span>
      </div>

      {/* Main Map Container - Increased Height to 500px */}
      <div className="w-full h-[500px] shrink-0 rounded-3xl overflow-hidden border-2 border-slate-600 shadow-2xl relative ring-1 ring-white/10">
          <TacticalMap 
             userLocation={location} 
             safeZones={safeZones} 
             selectedZone={selectedZone}
             onZoneSelect={onSelectZone} 
          />
      </div>

      {/* Voice Guidance Card */}
      <div className="shrink-0 bg-slate-900/98 rounded-2xl p-5 border border-slate-600 shadow-xl relative overflow-hidden">
         <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2 text-blue-400 font-black text-xs uppercase tracking-[0.2em]">
               <Mic size={16} /> Trợ lý giọng nói
            </div>
            <button 
                onClick={() => onSpeak(guidanceText || "Chưa có hướng dẫn cụ thể.")}
                className="bg-blue-600 hover:bg-blue-500 p-3 rounded-full text-white shadow-lg active:scale-95 transition-transform"
            >
                <Volume2 size={20} />
            </button>
         </div>
         <p className="text-white text-lg font-bold leading-relaxed">
            "{guidanceText}"
         </p>
      </div>

      {/* Horizontal Scroll Safe Zones */}
      <div className="shrink-0 overflow-x-auto pb-4">
         <div className="flex gap-4 w-max px-1">
             {safeZones.map((zone, idx) => {
                 const config = getZoneConfig(zone.type);
                 const isSelected = selectedZone?.name === zone.name;

                 return (
                     <div 
                        key={idx} 
                        onClick={() => onSelectZone(zone)}
                        className={`p-4 w-56 rounded-2xl border-2 flex flex-col justify-between transition-all duration-300 cursor-pointer group shadow-lg
                          ${isSelected 
                            ? 'bg-slate-800 border-white scale-105 shadow-blue-500/20' 
                            : 'bg-slate-800/60 border-transparent hover:bg-slate-800'
                          }`}
                     >
                         <div className="flex items-center gap-3 mb-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors
                                ${isSelected 
                                  ? `${config.bg} ${config.color} ${config.border}` 
                                  : 'bg-slate-700/50 text-slate-500 border-transparent'
                                }`}>
                                {config.icon}
                            </div>
                            <div className={`font-black text-sm truncate ${isSelected ? 'text-white' : 'text-slate-300'}`}>{zone.name}</div>
                         </div>
                         <div className="flex justify-between items-center text-sm font-bold">
                             <span className="text-slate-400">{zone.distance}m</span>
                             <ArrowRight size={16} className={isSelected ? 'text-white' : 'text-slate-600'} />
                         </div>
                     </div>
                 );
             })}
         </div>
      </div>
    </div>
  );
};

export default EscapePage;