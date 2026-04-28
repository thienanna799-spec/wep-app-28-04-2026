import React from 'react';
import { MapPin, Navigation, Compass } from 'lucide-react';
import Card from '../../../components/ui/Card';

interface Location {
  driverId: string;
  driverName: string;
  lat: number;
  lng: number;
  status: string;
}

interface MapProps {
  locations: Location[];
}

export const DriverLocationMap: React.FC<MapProps> = ({ locations }) => {
  return (
    <Card className="p-0 overflow-hidden relative border-none shadow-lg h-[600px] bg-slate-100 group">
      {/* Map Background Placeholder */}
      <div className="absolute inset-0 bg-[#f8f9fa]">
         {/* Simplified grid-like background to evoke a map */}
         <div className="w-full h-full opacity-20" style={{ 
           backgroundImage: 'radial-gradient(#ccc 1px, transparent 0)', 
           backgroundSize: '40px 40px' 
         }} />
         
         {/* Mock roads */}
         <div className="absolute top-1/4 left-0 w-full h-[60px] bg-white border-y border-slate-200" />
         <div className="absolute top-0 left-1/3 w-[60px] h-full bg-white border-x border-slate-200" />
         <div className="absolute top-2/3 right-0 w-1/2 h-[40px] bg-white border-y border-slate-200 rotate-12" />
      </div>

      {/* Driver Pins */}
      {locations.map((loc, idx) => (
        <div 
          key={idx}
          className="absolute transition-all duration-1000 transform -translate-x-1/2 -translate-y-full cursor-pointer hover:z-50"
          style={{ 
             top: `${40 + (idx * 15)}%`, 
             left: `${30 + (idx * 20)}%` 
          }}
        >
           <div className="relative group/pin">
              {/* Tooltip */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 bg-white rounded-xl shadow-xl border border-slate-100 whitespace-nowrap opacity-0 group-hover/pin:opacity-100 transition-opacity pointer-events-none z-50">
                 <p className="text-xs font-black text-slate-900">{loc.driverName}</p>
                 <p className="text-[10px] text-slate-500">{loc.status}</p>
              </div>

              {/* Pin UI */}
              <div className="flex flex-col items-center">
                 <div className={`p-1.5 rounded-full shadow-lg ${loc.status === 'Đang giao hàng' ? 'bg-blue-600 text-white animate-bounce' : 'bg-slate-800 text-white'}`}>
                    <Navigation className="w-4 h-4 transform rotate-45" />
                 </div>
                 <div className="w-1 h-3 bg-slate-800 -mt-1 rounded-full opacity-20" />
              </div>
           </div>
        </div>
      ))}

      {/* Map Controls UI Overlay */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
         <div className="w-10 h-10 bg-white rounded-xl shadow-lg border border-slate-100 flex items-center justify-center text-slate-400 hover:text-blue-600 cursor-pointer">
            <Compass className="w-5 h-5" />
         </div>
         <div className="flex flex-col bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden text-slate-500 font-bold">
            <button className="w-10 h-10 hover:bg-slate-50 border-b border-slate-100 text-lg">+</button>
            <button className="w-10 h-10 hover:bg-slate-50 text-xl">−</button>
         </div>
      </div>

      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur p-4 rounded-2xl shadow-xl border border-white/20 max-w-xs">
         <h3 className="text-sm font-black text-slate-900 mb-1 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-rose-500" /> Bản đồ trực tuyến
         </h3>
         <p className="text-[10px] text-slate-500 leading-relaxed italic">
            Hệ thống đang mô phỏng bằng Firestore real-time. Sẵn sàng tích hợp Google Maps API khi có thông tin cấu hình key.
         </p>
      </div>
    </Card>
  );
};
