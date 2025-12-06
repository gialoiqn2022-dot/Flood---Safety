
import React, { useEffect, useState } from 'react';
import { AlertTriangle, Phone, Volume2, XCircle, MessageSquare, ShieldCheck } from 'lucide-react';
import { AppState } from '../types';

interface SOSOverlayProps {
  appState: AppState;
  countdown: number;
  onCancel: () => void;
  onConfirm: () => void;
  sosMessage?: string;
  recipients?: string; // Comma-separated phone numbers
}

const SOSOverlay: React.FC<SOSOverlayProps> = ({ appState, countdown, onCancel, onConfirm, sosMessage, recipients }) => {
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (appState === AppState.SOS_COUNTDOWN || appState === AppState.SOS_ACTIVE) {
      const interval = setInterval(() => setFlash(p => !p), 500);
      return () => clearInterval(interval);
    }
  }, [appState]);

  if (appState !== AppState.SOS_COUNTDOWN && appState !== AppState.SOS_ACTIVE) return null;

  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 ${flash ? 'bg-red-900/95' : 'bg-slate-900/95'} transition-colors duration-300 backdrop-blur-md`}>
      
      {appState === AppState.SOS_COUNTDOWN && (
        <div className="text-center w-full max-w-md animate-in zoom-in duration-300">
          <AlertTriangle className="w-24 h-24 text-yellow-400 mx-auto mb-6 animate-bounce" />
          <h1 className="text-4xl font-black text-white mb-2 uppercase tracking-widest">Cảnh Báo</h1>
          <p className="text-lg text-white/90 mb-8 font-medium">Phát hiện nguy hiểm. Kích hoạt cứu hộ sau:</p>
          
          <div className="relative w-32 h-32 mx-auto flex items-center justify-center rounded-full border-4 border-white/30 bg-white/10 mb-8 backdrop-blur">
            <span className="text-6xl font-black text-white tabular-nums">{countdown}</span>
          </div>

          <div className="flex flex-col gap-4 w-full">
            <button 
              onClick={onConfirm}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-5 px-6 rounded-2xl text-xl shadow-[0_0_30px_rgba(220,38,38,0.6)] flex items-center justify-center gap-3 animate-pulse"
            >
              <Phone size={28} className="fill-white" />
              KÍCH HOẠT NGAY
            </button>
            
            <button 
              onClick={onCancel}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 px-6 rounded-2xl text-lg flex items-center justify-center gap-3 shadow-lg"
            >
              <ShieldCheck size={24} />
              TÔI AN TOÀN
            </button>
          </div>
        </div>
      )}

      {appState === AppState.SOS_ACTIVE && (
        <div className="text-center w-full max-w-md animate-in slide-in-from-bottom duration-500">
           <div className="w-20 h-20 bg-red-600 rounded-full mx-auto flex items-center justify-center animate-ping-slow mb-4 shadow-[0_0_40px_rgba(220,38,38,0.6)]">
              <Phone className="w-10 h-10 text-white fill-white" />
           </div>
           <h2 className="text-2xl font-black text-white mb-1 uppercase tracking-wider">ĐÃ GỬI TÍN HIỆU</h2>
           <p className="text-slate-300 mb-6 text-sm px-4">Hệ thống đang tự động kết nối. Nhấn nút dưới đây nếu ứng dụng chưa mở.</p>
           
           <div className="grid grid-cols-1 gap-4 mb-6">
              <a 
                href="tel:113"
                className="bg-blue-600 hover:bg-blue-500 text-white py-4 px-6 rounded-2xl flex items-center justify-between shadow-lg shadow-blue-900/40 border border-blue-400/20 active:scale-[0.98] transition-all"
              >
                  <div className="flex items-center gap-4">
                    <div className="bg-white/20 p-2 rounded-xl"><Phone size={24} className="fill-white"/></div>
                    <div className="text-left">
                        <div className="font-black text-lg">GỌI 113</div>
                        <div className="text-[10px] opacity-80 uppercase font-bold">Số đã điền sẵn</div>
                    </div>
                  </div>
                  <div className="bg-white/20 px-3 py-1 rounded-lg text-xs font-bold">MỞ NGAY</div>
              </a>
              
              <a 
                href={`sms:${recipients}?body=${encodeURIComponent(sosMessage || '')}`}
                className="bg-emerald-600 hover:bg-emerald-500 text-white py-4 px-6 rounded-2xl flex items-center justify-between shadow-lg shadow-emerald-900/40 border border-emerald-400/20 active:scale-[0.98] transition-all"
              >
                  <div className="flex items-center gap-4">
                    <div className="bg-white/20 p-2 rounded-xl"><MessageSquare size={24} className="fill-white"/></div>
                    <div className="text-left">
                        <div className="font-black text-lg">GỬI TIN NHẮN</div>
                        <div className="text-[10px] opacity-80 uppercase font-bold">Gửi đến người thân</div>
                    </div>
                  </div>
                  <div className="bg-white/20 px-3 py-1 rounded-lg text-xs font-bold">MỞ APP</div>
              </a>
           </div>

           <div className="bg-slate-800/80 p-4 rounded-xl mb-6 text-left border border-white/10 backdrop-blur">
              <p className="text-[10px] text-slate-400 mb-2 uppercase tracking-wider font-bold flex items-center gap-2">
                 <MessageSquare size={12}/> Nội dung tin nhắn (Tự động):
              </p>
              <div className="font-mono text-emerald-400 text-[10px] leading-relaxed overflow-y-auto max-h-20 whitespace-pre-wrap bg-black/40 p-2 rounded-lg border border-white/5">
                  {sosMessage || "Đang lấy dữ liệu GPS & Cảm biến..."}
              </div>
           </div>

           <button 
             onClick={onCancel}
             className="mt-4 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 px-6 rounded-full flex items-center justify-center gap-2 mx-auto w-full text-sm font-bold border border-slate-700 transition-colors"
           >
             <XCircle size={18}/> HỦY BỎ TRẠNG THÁI KHẨN CẤP
           </button>
        </div>
      )}
    </div>
  );
};

export default SOSOverlay;
