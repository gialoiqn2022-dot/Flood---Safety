
import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts';
import { SensorData, RiskLevel } from '../types';
import { Activity, CloudRain, Battery, AlertCircle, Signal, Layers, Cuboid, Wind, Volume2 } from 'lucide-react';

interface SensorMonitorProps {
  data: SensorData;
  history: any[];
  onManualOverride: (key: keyof SensorData, value: number) => void;
  riskLevel: RiskLevel;
  onRequestMotion: () => void;
  onSpeakStatus: () => void;
}

// Custom 3D Cube Shape for Bar Chart
const Bar3D = (props: any) => {
  const { x, y, width, height, fill } = props;
  const depth = 10; // Depth of the 3D effect in pixels

  // Avoid rendering if height is negligible
  if (height < 2) return null;

  // Paths for 3D faces
  const frontFace = `M${x},${y + height} L${x + width},${y + height} L${x + width},${y} L${x},${y} Z`;
  const topFace = `M${x},${y} L${x + width},${y} L${x + width + depth},${y - depth} L${x + depth},${y - depth} Z`;
  const sideFace = `M${x + width},${y} L${x + width + depth},${y - depth} L${x + width + depth},${y + height - depth} L${x + width},${y + height} Z`;

  return (
    <g>
      {/* Front Face */}
      <path d={frontFace} fill={fill} stroke="none" />
      {/* Top Face (Lighter) */}
      <path d={topFace} fill={fill} filter="brightness(1.3)" stroke="none" opacity={0.9} />
      {/* Side Face (Darker) */}
      <path d={sideFace} fill={fill} filter="brightness(0.7)" stroke="none" opacity={0.8} />
    </g>
  );
};

const SensorMonitor: React.FC<SensorMonitorProps> = ({ data, history, onManualOverride, riskLevel, onRequestMotion, onSpeakStatus }) => {
  
  const getRiskStatus = () => {
    switch (riskLevel) {
      case RiskLevel.CRITICAL: 
        return { 
            gradient: 'from-red-600 to-rose-700', 
            label: 'NGUY HIỂM', 
            icon: <AlertCircle className="w-8 h-8 animate-ping"/>,
            shadow: 'shadow-red-500/50'
        };
      case RiskLevel.HIGH: 
        return { 
            gradient: 'from-orange-500 to-red-600', 
            label: 'CẢNH BÁO CAO', 
            icon: <AlertCircle className="w-8 h-8 animate-bounce"/>,
            shadow: 'shadow-orange-500/50'
        };
      case RiskLevel.MODERATE: 
        return { 
            gradient: 'from-yellow-400 to-orange-500', 
            label: 'CẨN TRỌNG', 
            icon: <Activity className="w-8 h-8 animate-pulse"/>,
            shadow: 'shadow-yellow-500/50'
        };
      default: 
        return { 
            gradient: 'from-emerald-600 to-teal-700', 
            label: 'AN TOÀN', 
            icon: <Activity className="w-8 h-8"/>,
            shadow: 'shadow-emerald-500/50'
        };
    }
  };

  const status = getRiskStatus();
  const waterPercentage = Math.min((data.waterLevel / 2) * 100, 100); 

  return (
    <div className="space-y-6 pb-24 animate-in fade-in slide-in-from-bottom-4 duration-500 perspective-1000">
      
      {/* Header Status Card */}
      <div className={`p-6 rounded-3xl bg-gradient-to-br ${status.gradient} shadow-2xl ${status.shadow} text-white relative overflow-hidden border-t border-white/20 transform hover:scale-[1.02] transition-transform duration-300`}>
         <div className="absolute -top-6 -right-6 p-4 opacity-20 transform rotate-12 scale-150 text-white">
            {status.icon}
         </div>
         <div className="relative z-10 flex items-center justify-between">
            <div>
                <h2 className="text-[10px] font-black opacity-80 uppercase tracking-[0.3em] mb-2 flex items-center gap-2">
                   Trạng thái môi trường
                </h2>
                <div className="text-3xl font-black tracking-tighter flex items-center gap-3 drop-shadow-lg">
                   {status.icon} <span>{status.label}</span>
                </div>
            </div>
            
            <div className="flex gap-2">
                <button 
                  onClick={onSpeakStatus}
                  className="bg-black/20 hover:bg-white/20 active:scale-95 transition-all backdrop-blur-md rounded-2xl p-2 flex flex-col items-center justify-center min-w-[60px] border border-white/10"
                >
                    <Volume2 size={18} className="text-white" />
                    <span className="text-[10px] font-bold mt-1">Đọc</span>
                </button>
                <div className="bg-black/20 backdrop-blur-md rounded-2xl p-2 flex flex-col items-center justify-center min-w-[60px] border border-white/10">
                    <Signal size={18} className={data.signalStrength < 30 ? "text-red-300" : "text-white"} />
                    <span className="text-[10px] font-bold mt-1">{data.signalStrength}%</span>
                </div>
                <div className="bg-black/20 backdrop-blur-md rounded-2xl p-2 flex flex-col items-center justify-center min-w-[60px] border border-white/10">
                    <Battery size={18} className={data.batteryLevel < 20 ? "text-red-300 animate-pulse" : "text-white"} />
                    <span className="text-[10px] font-bold mt-1">{data.batteryLevel}%</span>
                </div>
            </div>
         </div>
      </div>

      {/* 3D Dashboard Section */}
      <div className="grid grid-cols-12 gap-4">
        
        {/* Left Column: 3D Water Model */}
        <div className="col-span-5 bg-slate-800 rounded-3xl border border-slate-700 p-4 flex flex-col items-center justify-center relative overflow-hidden shadow-inner bg-opacity-50">
             <div className="text-[10px] text-blue-300 font-bold uppercase tracking-widest mb-4 z-10 text-center">Mô hình<br/>ngập lụt</div>
             
             {/* 3D Cylinder Tank Simulation */}
             <div className="relative w-20 h-44 preserve-3d group perspective-500">
                {/* Tank Back Wall */}
                <div className="absolute inset-0 rounded-full border border-slate-600 bg-slate-900/80 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] z-10"></div>
                
                {/* Water Liquid Column */}
                <div 
                    className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-blue-600 via-cyan-500 to-blue-600 rounded-b-full transition-all duration-1000 ease-out z-20 overflow-hidden"
                    style={{ height: `${waterPercentage}%`, opacity: 0.9, boxShadow: '0 0 20px #3b82f6' }}
                >
                    {/* Bubbles */}
                    <div className="absolute w-2 h-2 bg-white/30 rounded-full left-1/4 top-1/2 animate-ping-slow"></div>
                    <div className="absolute w-1 h-1 bg-white/40 rounded-full left-3/4 top-3/4 animate-bounce"></div>
                    
                    {/* Surface Ellipse */}
                    <div className="absolute top-0 left-0 right-0 h-3 bg-cyan-200 rounded-[100%] opacity-60 blur-[1px] transform scale-x-90 -translate-y-1/2"></div>
                </div>
                
                {/* Glass Highlights */}
                <div className="absolute inset-0 rounded-full border-r-2 border-white/10 z-30 pointer-events-none"></div>

                {/* Measurement Lines */}
                <div className="absolute inset-0 z-40 flex flex-col justify-between py-4 px-2">
                    {[2.0, 1.5, 1.0, 0.5, 0].map(h => (
                        <div key={h} className="w-full border-t border-white/20 text-[8px] text-right text-white/70 pr-1 flex items-center justify-end gap-1">
                             <span className="bg-slate-900/80 px-1 rounded">{h}m</span>
                        </div>
                    ))}
                </div>
             </div>
             
             <div className="mt-4 text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 font-mono z-10 drop-shadow-md">
                 {data.waterLevel.toFixed(1)}<span className="text-sm text-slate-500">m</span>
             </div>
        </div>

        {/* Right Column: Key Metrics */}
        <div className="col-span-7 grid grid-cols-1 gap-3 content-start">
             {/* Rainfall */}
             <div className="bg-slate-800/80 p-4 rounded-3xl border-l-4 border-cyan-500 shadow-lg relative overflow-hidden h-full">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] text-cyan-300 font-bold uppercase tracking-widest flex items-center gap-1">
                        <CloudRain size={12}/> Lượng Mưa
                    </span>
                </div>
                <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white font-mono">{data.rainfall}</span>
                    <span className="text-[10px] text-slate-400 font-mono">mm/h</span>
                </div>
                <div className="w-full bg-slate-700/50 h-2 rounded-full mt-3 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 shadow-[0_0_10px_#22d3ee]" style={{ width: `${Math.min(data.rainfall, 100)}%` }}></div>
                </div>
             </div>

             {/* Wind Speed - NEW */}
             <div className="bg-slate-800/80 p-4 rounded-3xl border-l-4 border-emerald-500 shadow-lg relative overflow-hidden h-full">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest flex items-center gap-1">
                        <Wind size={12}/> Tốc độ gió
                    </span>
                </div>
                <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white font-mono">{data.windSpeed}</span>
                    <span className="text-[10px] text-slate-400 font-mono">km/h</span>
                </div>
                <div className="w-full bg-slate-700/50 h-2 rounded-full mt-3 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-emerald-400 to-teal-500" style={{ width: `${Math.min(data.windSpeed, 100)}%` }}></div>
                </div>
             </div>

             {/* Motion Sensor */}
             <div 
                onClick={onRequestMotion}
                className="bg-slate-800/80 p-4 rounded-3xl border-l-4 border-purple-500 shadow-lg relative overflow-hidden active:bg-slate-700 transition-colors h-full"
             >
                <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] text-purple-300 font-bold uppercase tracking-widest flex items-center gap-1">
                        <Activity size={12}/> Rung Lắc
                    </span>
                </div>
                 <div className="flex items-baseline gap-1">
                    <span className={`text-3xl font-black font-mono ${data.acceleration > 15 ? "text-red-500 animate-pulse" : "text-white"}`}>
                        {data.acceleration.toFixed(1)}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">G</span>
                </div>
             </div>
        </div>
      </div>

      {/* 3D Bar Chart Section */}
      <div className="relative group">
        <div className="absolute inset-0 bg-blue-600/5 blur-3xl rounded-full"></div>
        
        {/* 3D Container */}
        <div 
            className="bg-slate-900/90 rounded-3xl p-4 border border-slate-600 shadow-2xl backdrop-blur-xl relative overflow-visible"
        >
            <h3 className="text-xs text-blue-400 font-black uppercase tracking-[0.2em] mb-6 flex items-center gap-2 pl-2">
                <Cuboid size={16}/> Lịch sử mực nước (3D Voxel)
            </h3>
            
            <div className="h-64 w-full -ml-4">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={history} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.3} />
                        <XAxis dataKey="time" hide />
                        <YAxis hide domain={[0, 2.5]} />
                        <Tooltip 
                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', borderColor: '#60a5fa', borderRadius: '8px', fontSize: '12px', fontWeight: 'bold' }}
                            itemStyle={{ color: '#60a5fa' }}
                        />
                        <ReferenceLine y={0.5} stroke="#ef4444" strokeWidth={1} strokeDasharray="4 4" label={{ value: 'DANGER', fill: '#ef4444', fontSize: 10, position: 'right' }} />
                        
                        {/* The 3D Bar Custom Shape */}
                        <Bar 
                            dataKey="waterLevel" 
                            shape={<Bar3D />}
                            animationDuration={1000}
                        >
                            {history.map((entry, index) => (
                                <Cell 
                                    key={`cell-${index}`} 
                                    fill={entry.waterLevel > 0.5 ? '#ef4444' : (entry.waterLevel > 0.3 ? '#f97316' : '#3b82f6')} 
                                />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
      </div>
      
      {/* Manual Input (Demo) */}
      <div className="bg-slate-800 p-4 rounded-2xl flex items-center gap-4 border border-slate-700 opacity-50 hover:opacity-100 transition-opacity">
         <span className="text-[10px] font-bold text-slate-400 uppercase">Simulator:</span>
         <input 
            type="range" min="0" max="2" step="0.1" 
            value={data.waterLevel}
            onChange={(e) => onManualOverride('waterLevel', parseFloat(e.target.value))}
            className="flex-1 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
         />
      </div>

    </div>
  );
};

export default SensorMonitor;
