
import React, { useState, useEffect, useRef } from 'react';
import { AlertTriangle, Zap, Activity, Phone, MapPin, Navigation as NavIcon, Menu, X, Shield, Download, CheckCircle2 } from 'lucide-react';
import SensorMonitor from './components/SensorMonitor';
import SOSOverlay from './components/SOSOverlay';
import ContactsPage from './components/ContactsPage';
import LocationPage from './components/LocationPage';
import EscapePage from './components/EscapePage';
import { AppState, RiskLevel, SensorData, Coordinates, SafeZone, Contact } from './types';
import { analyzeSituation, generateSOSContent, generateNavigation } from './services/geminiService';
import { fetchRealWeatherData } from './services/weatherService';

// Constants
const DANGER_WATER_THRESHOLD = 0.5;
const DANGER_RAIN_THRESHOLD = 80;
const FALL_THRESHOLD = 20; // m/s^2 approx 2g

const App: React.FC = () => {
  // --- State ---
  const [activeTab, setActiveTab] = useState<number>(0); 
  const [appState, setAppState] = useState<AppState>(AppState.MONITORING);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(RiskLevel.SAFE);
  const [countdown, setCountdown] = useState(10); // Changed to 10s
  const [sosMessage, setSosMessage] = useState<string>('');
  const [guidanceText, setGuidanceText] = useState<string>('Vui lòng chọn điểm trú ẩn trên bản đồ để nhận chỉ đường.');
  
  // PWA Install State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  
  // Contacts State
  const [contacts, setContacts] = useState<Contact[]>([
    { id: '1', name: 'Mẹ', number: '0901234567', relation: 'Gia đình' },
    { id: '2', name: 'Anh trai', number: '0912345678', relation: 'Gia đình' },
    { id: '3', name: 'Trưởng thôn', number: '0987654321', relation: 'Chính quyền' },
  ]);

  // Hardware Data
  const [sensorData, setSensorData] = useState<SensorData>({
    waterLevel: 0.0,
    rainfall: 0,
    windSpeed: 0,
    acceleration: 0, // 0 means stable, 9.8 is gravity (if including gravity)
    isMoving: false,
    batteryLevel: 92,
    signalStrength: 60
  });

  const [location, setLocation] = useState<Coordinates>({ 
    lat: 13.7820, 
    lng: 109.2192, 
    accuracy: 20,
    altitude: 10,
    speed: 0,
    heading: 0
  }); // Default Quy Nhon
  const [history, setHistory] = useState<{time: string, waterLevel: number}[]>([]);
  
  // Dynamic Safe Zones
  const [safeZones, setSafeZones] = useState<SafeZone[]>([]);
  const [selectedSafeZone, setSelectedSafeZone] = useState<SafeZone | null>(null);
  
  // Motion Refs
  const lastMotionTime = useRef<number>(Date.now());

  // --- Effects ---

  // 0. PWA Installation Handler
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Online/Offline Status
    const handleOnline = () => { setIsOffline(false); setAppState(AppState.MONITORING); };
    const handleOffline = () => { setIsOffline(true); setAppState(AppState.OFFLINE_MODE); };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  // 1. Real Geolocation Tracking (with Speed & Altitude)
  useEffect(() => {
    if ('geolocation' in navigator) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const newLat = position.coords.latitude;
          const newLng = position.coords.longitude;
          const accuracy = position.coords.accuracy;
          const altitude = position.coords.altitude;
          const speed = position.coords.speed;
          const heading = position.coords.heading;
          
          setLocation({ lat: newLat, lng: newLng, accuracy, altitude, speed, heading });
          
          // Generate Safe Zones dynamically relative to user
          if (safeZones.length === 0) {
            setSafeZones([
               { 
                 name: 'Nhà Văn Hóa', 
                 coords: { lat: newLat + 0.002, lng: newLng + 0.002 }, 
                 distance: 350, 
                 type: 'SHELTER' 
               },
               { 
                 name: 'Trường THCS', 
                 coords: { lat: newLat - 0.0015, lng: newLng + 0.003 }, 
                 distance: 500, 
                 type: 'HIGH_GROUND' 
               },
               { 
                 name: 'Trạm Y Tế', 
                 coords: { lat: newLat + 0.001, lng: newLng - 0.002 }, 
                 distance: 420, 
                 type: 'HOSPITAL' 
               }
            ]);
          }
        },
        (error) => console.warn("GPS Signal Weak", error),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [safeZones.length]);

  // 2. Real Battery Status
  useEffect(() => {
    if ('getBattery' in navigator) {
      // @ts-ignore
      navigator.getBattery().then((battery) => {
        const updateBattery = () => {
          setSensorData(prev => ({ ...prev, batteryLevel: Math.round(battery.level * 100) }));
        };
        updateBattery();
        battery.addEventListener('levelchange', updateBattery);
      });
    }
  }, []);

  // 3. Real Weather & Simulated Signal
  useEffect(() => {
    const updateEnvironment = async () => {
        const realWeather = await fetchRealWeatherData(location.lat, location.lng);
        
        // Simulate Signal Strength fluctuation (since web API for raw signal dBm is limited)
        const simulatedSignal = Math.floor(Math.random() * (100 - 60) + 60);

        setSensorData(prev => {
            const currentWater = prev.waterLevel; 
            const newWater = Math.max(0, currentWater + (realWeather.waterLevel || 0));
            setHistory(h => {
                const newH = [...h, { time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}), waterLevel: newWater }];
                return newH.slice(-20);
            });
            return {
                ...prev,
                rainfall: realWeather.rainfall ?? prev.rainfall,
                waterLevel: parseFloat(newWater.toFixed(2)),
                windSpeed: realWeather.windSpeed ?? prev.windSpeed,
                signalStrength: simulatedSignal
            };
        });
    };
    const interval = setInterval(updateEnvironment, 10000); 
    updateEnvironment();
    return () => clearInterval(interval);
  }, [location.lat, location.lng]);

  // 4. Fall Detection / Motion Logic
  const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      
      const x = acc.x || 0;
      const y = acc.y || 0;
      const z = acc.z || 0;
      
      const magnitude = Math.sqrt(x*x + y*y + z*z);
      
      // Check for Fall (Spike > 20 m/s^2)
      if (magnitude > FALL_THRESHOLD) {
          if (appState === AppState.MONITORING) {
             setAppState(AppState.SOS_COUNTDOWN);
             speak("Phát hiện va chạm mạnh. Hệ thống sẽ gửi SOS sau 10 giây."); // Updated voice alert
          }
      }

      // Check Movement
      const isMoving = Math.abs(magnitude - 9.8) > 0.5; // Roughly stationary if near 1g (9.8)

      setSensorData(prev => ({
          ...prev,
          acceleration: magnitude,
          isMoving: isMoving
      }));
  };

  const requestMotionPermission = async () => {
    if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
        try {
            const response = await (DeviceMotionEvent as any).requestPermission();
            if (response === 'granted') {
                window.addEventListener('devicemotion', handleMotion);
            }
        } catch (e) {
            console.error(e);
        }
    } else {
        window.addEventListener('devicemotion', handleMotion);
    }
  };

  // 5. Risk Analysis
  useEffect(() => {
    const checkRisk = async () => {
      let localRisk = RiskLevel.SAFE;
      if (sensorData.waterLevel > DANGER_WATER_THRESHOLD || sensorData.rainfall > DANGER_RAIN_THRESHOLD) {
        localRisk = RiskLevel.CRITICAL;
      } else if (sensorData.waterLevel > 0.3 && !sensorData.isMoving) {
        localRisk = RiskLevel.HIGH;
      }
      setRiskLevel(localRisk);

      if (localRisk === RiskLevel.CRITICAL && appState === AppState.MONITORING) {
        setAppState(AppState.SOS_COUNTDOWN);
        const aiAnalysis = await analyzeSituation(sensorData, location);
        speak(aiAnalysis.advice);
      }
    };
    checkRisk();
  }, [sensorData, location, appState]);

  // 6. Countdown Logic & Auto SMS
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    
    if (appState === AppState.SOS_COUNTDOWN) {
      if (countdown > 0) {
        timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      } else {
        // COUNTDOWN FINISHED -> TRIGGER REAL SOS SEQUENCE
        triggerSOS();
      }
    } else if (appState === AppState.MONITORING) {
      setCountdown(10); // Reset to 10s
    }
    
    return () => clearTimeout(timer);
  }, [appState, countdown]);

  const generateCurrentMessage = () => {
    // Use Real GPS Data if available, fallback to simulation/calculation
    const altitudeVal = location.altitude !== null && location.altitude !== undefined
        ? `${location.altitude.toFixed(1)}m`
        : "N/A"; 
        
    // Speed: m/s -> km/h
    const speedVal = (location.speed !== null && location.speed !== undefined)
        ? `${(location.speed * 3.6).toFixed(1)}km/h` 
        : "0km/h";

    const timeStr = new Date().toLocaleTimeString('vi-VN', { hour12: false });

    return `🆘 SOS KHẨN CẤP!
Tôi cần cứu hộ NGAY LẬP TỨC.

📍 Vị trí: https://maps.google.com/?q=${location.lat},${location.lng}
(Chính xác: ±${Math.round(location.accuracy || 0)}m)

⚠️ Mức độ nguy hiểm: ${riskLevel}

📉 Môi trường:
- Mực nước: ${sensorData.waterLevel.toFixed(2)}m
- Lượng mưa: ${sensorData.rainfall}mm/h
- Gió: ${sensorData.windSpeed}km/h

📱 Trạng thái:
- Pin: ${sensorData.batteryLevel}% | Tín hiệu: ${sensorData.signalStrength}%
- Độ cao: ${altitudeVal} | Tốc độ: ${speedVal}

🕒 Thời gian: ${timeStr}`;
  }

  // --- Functions ---
  const triggerSOS = () => {
    // 1. Generate the latest message immediately
    const message = generateCurrentMessage();
    setSosMessage(message);
    setAppState(AppState.SOS_ACTIVE);
    
    // 2. Prepare recipients
    const recipientNumbers = contacts.length > 0 ? contacts.map(c => c.number).join(',') : '';

    // ACTION 1: CALL 113 (PRIORITY)
    // We try to initiate the call immediately
    window.location.href = 'tel:113';
    
    // ACTION 2: OPEN SMS APP (AUTOMATIC ATTEMPT)
    setTimeout(() => {
        if (recipientNumbers) {
            // Using encodeURIComponent ensures proper handling of newlines and special chars
            window.location.href = `sms:${recipientNumbers}?body=${encodeURIComponent(message)}`;
        }
    }, 4000); // Wait 4s to allow the call dialer to appear first
  };

  const handleSelectSafeZone = async (zone: SafeZone) => {
      setSelectedSafeZone(zone);
      const text = `Đã tìm thấy đường đi đến ${zone.name}. Di chuyển theo đường màu cam trên bản đồ.`;
      setGuidanceText(text);
      speak(text);
  };

  const speak = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = 1.0; 
    utterance.volume = 1.0; 
    window.speechSynthesis.speak(utterance);
  };

  const speakStatus = () => {
      const riskText = riskLevel === RiskLevel.SAFE ? 'An toàn' : riskLevel === RiskLevel.MODERATE ? 'Cẩn trọng' : 'Nguy hiểm';
      const statusText = `Báo cáo trạng thái hệ thống. Mức độ cảnh báo: ${riskText}. 
      Mực nước hiện tại ${sensorData.waterLevel.toFixed(1)} mét. 
      Lượng mưa ${sensorData.rainfall} milimét một giờ. 
      Tốc độ gió ${sensorData.windSpeed} km/h.
      Pin điện thoại còn ${sensorData.batteryLevel} phần trăm.
      ${riskLevel === RiskLevel.SAFE ? 'Mọi chỉ số trong ngưỡng bình thường.' : 'Vui lòng chú ý diễn biến thời tiết.'}`;
      speak(statusText);
  };

  // Contact Management
  const addContact = (c: Contact) => setContacts([...contacts, c]);
  const deleteContact = (id: string) => setContacts(contacts.filter(c => c.id !== id));

  // Get recipient string for passing to UI
  const recipientString = contacts.map(c => c.number).join(',');

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans pb-24 overflow-x-hidden">
      
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-slate-900/90 backdrop-blur-md z-40 px-4 py-3 border-b border-slate-800 flex justify-between items-center shadow-lg safe-top">
        <div className="flex items-center gap-2">
           <div className={`w-3 h-3 rounded-full ${appState === AppState.MONITORING ? 'bg-emerald-500 animate-pulse' : (isOffline ? 'bg-slate-500' : 'bg-red-500 animate-ping')}`}></div>
           <h1 className="text-lg font-bold tracking-tight text-white">ResQ<span className="text-blue-500">AI</span></h1>
        </div>
        
        <div className="flex items-center gap-2">
           {/* PWA Install Button */}
           {isInstallable && (
               <button 
                onClick={handleInstallClick}
                className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-lg animate-bounce"
               >
                  <Download size={14} /> Tải App
               </button>
           )}

           {isOffline && (
             <div className="bg-slate-700 text-slate-300 px-3 py-1 rounded-full text-xs font-bold">
               OFFLINE
             </div>
           )}

           {!isOffline && riskLevel !== RiskLevel.SAFE && (
             <div className="bg-red-600/20 border border-red-500 text-red-400 px-3 py-1 rounded-full text-xs font-bold animate-pulse-fast">
               {riskLevel}
             </div>
           )}
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 px-4 mx-auto h-full flex flex-col">
         {activeTab === 0 && (
           <SensorMonitor 
             data={sensorData} 
             history={history} 
             riskLevel={riskLevel} 
             onManualOverride={(k,v) => setSensorData(p => ({...p, [k]: v}))} 
             onRequestMotion={requestMotionPermission}
             onSpeakStatus={speakStatus}
           />
         )}
         {activeTab === 1 && (
             <ContactsPage 
               contacts={contacts} 
               onAddContact={addContact} 
               onDeleteContact={deleteContact} 
             />
         )}
         {activeTab === 2 && <LocationPage location={location} sensorData={sensorData} />}
         {activeTab === 3 && (
            <EscapePage 
               location={location} 
               safeZones={safeZones}
               guidanceText={guidanceText}
               selectedZone={selectedSafeZone}
               onSelectZone={handleSelectSafeZone}
               onSpeak={speak}
            />
         )}
      </main>

      {/* Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/95 border-t border-slate-800 backdrop-blur-lg pb-safe z-40">
        <div className="flex justify-around items-center h-16 max-w-lg mx-auto px-2">
            {[
              { id: 0, icon: Activity, label: 'Giám Sát' },
              { id: 1, icon: Phone, label: 'Danh Bạ' },
              { id: 2, icon: MapPin, label: 'Vị Trí' },
              { id: 3, icon: NavIcon, label: 'Thoát Hiểm' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-300 ${
                  activeTab === tab.id 
                    ? 'bg-blue-600/20 text-blue-400 translate-y-[-8px]' 
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <tab.icon size={activeTab === tab.id ? 24 : 20} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
                <span className={`text-[10px] mt-1 font-medium ${activeTab === tab.id ? 'opacity-100' : 'opacity-0'}`}>
                  {tab.label}
                </span>
              </button>
            ))}
        </div>
      </nav>

      {/* SOS Button */}
      <div className="fixed bottom-20 right-4 z-30">
        <button 
          onClick={() => setAppState(AppState.SOS_COUNTDOWN)}
          className="w-16 h-16 bg-gradient-to-br from-red-500 to-red-700 rounded-full shadow-[0_0_20px_rgba(239,68,68,0.6)] flex items-center justify-center text-white border-4 border-slate-900 active:scale-90 transition-transform"
        >
          <AlertTriangle size={28} className="fill-white" />
        </button>
      </div>

      <SOSOverlay 
        appState={appState} 
        countdown={countdown} 
        sosMessage={sosMessage}
        recipients={recipientString}
        onCancel={() => setAppState(AppState.MONITORING)} 
        onConfirm={triggerSOS} 
      />
    </div>
  );
};

export default App;
