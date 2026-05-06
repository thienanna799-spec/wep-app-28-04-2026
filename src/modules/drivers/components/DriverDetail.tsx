import React, { useState } from 'react';
import { 
  User, 
  MapPin, 
  Calendar, 
  CreditCard, 
  Phone, 
  Mail, 
  Clock, 
  Truck, 
  CheckCircle, 
  XCircle, 
  Fuel, 
  History,
  Image,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  AlertTriangle,
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import { Driver, Vehicle } from '../types';
import { DriverStatusBadge } from './StatusBadges';
import { formatCurrency } from '../../../utils/format';

interface DriverDetailProps {
  driver: Driver;
  vehicle?: Vehicle;
  onClose: () => void;
}

/* ── Photo Lightbox ─────────────────────────────────────────────── */
interface PhotoItem {
  label: string;
  src: string;
}

const PhotoLightbox: React.FC<{
  photos: PhotoItem[];
  initialIndex: number;
  onClose: () => void;
}> = ({ photos, initialIndex, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const current = photos[currentIndex];

  const goNext = () => setCurrentIndex(i => (i + 1) % photos.length);
  const goPrev = () => setCurrentIndex(i => (i - 1 + photos.length) % photos.length);

  return (
    <div 
      className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center"
      onClick={onClose}
    >
      <div 
        className="relative max-w-[90vw] max-h-[90vh] flex flex-col items-center"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between w-full mb-4 px-2">
          <div className="flex items-center gap-3">
            <span className="text-white/60 text-xs font-mono">{currentIndex + 1}/{photos.length}</span>
            <span className="text-white font-bold text-sm">{current.label}</span>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Image */}
        <div className="relative">
          <img 
            src={current.src} 
            alt={current.label} 
            className="max-w-[85vw] max-h-[75vh] object-contain rounded-2xl shadow-2xl border border-white/10"
          />
          
          {/* Navigation arrows */}
          {photos.length > 1 && (
            <>
              <button 
                onClick={goPrev}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
              >
                <ChevronLeft size={20} />
              </button>
              <button 
                onClick={goNext}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails */}
        {photos.length > 1 && (
          <div className="flex gap-2 mt-4">
            {photos.map((p, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                  i === currentIndex 
                    ? 'border-blue-500 shadow-lg shadow-blue-500/30 scale-110' 
                    : 'border-white/20 opacity-60 hover:opacity-100'
                }`}
              >
                <img src={p.src} alt={p.label} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ── Photo Thumbnail Card ───────────────────────────────────────── */
const PhotoThumb: React.FC<{
  label: string;
  sublabel: string;
  src?: string;
  onClick: () => void;
}> = ({ label, sublabel, src, onClick }) => {
  if (!src) {
    return (
      <div className="flex flex-col items-center justify-center h-28 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50">
        <AlertTriangle className="w-5 h-5 text-slate-300 mb-1" />
        <p className="text-[9px] font-bold text-slate-400 uppercase">{label}</p>
        <p className="text-[8px] text-slate-300">{sublabel}</p>
        <p className="text-[8px] text-amber-400 mt-1">Chưa có ảnh</p>
      </div>
    );
  }

  return (
    <button
      onClick={onClick}
      className="group relative h-28 rounded-xl overflow-hidden border-2 border-slate-200 hover:border-blue-400 transition-all cursor-pointer"
    >
      <img src={src} alt={label} className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2">
        <div>
          <p className="text-[9px] font-bold text-white uppercase">{label}</p>
          <p className="text-[8px] text-white/70">{sublabel}</p>
        </div>
        <ZoomIn className="w-4 h-4 text-white/80" />
      </div>
    </button>
  );
};

/* ── Main Component ─────────────────────────────────────────────── */
export const DriverDetail: React.FC<DriverDetailProps> = ({ driver, vehicle, onClose }) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Build photo list for lightbox
  const allPhotos: PhotoItem[] = [];
  if (driver.idCardPhoto) allPhotos.push({ label: 'CCCD — Mặt trước', src: driver.idCardPhoto });
  if (driver.idCardPhotoBack) allPhotos.push({ label: 'CCCD — Mặt sau', src: driver.idCardPhotoBack });
  if (driver.licensePhoto) allPhotos.push({ label: 'GPLX — Mặt trước', src: driver.licensePhoto });
  if (driver.licensePhotoBack) allPhotos.push({ label: 'GPLX — Mặt sau', src: driver.licensePhotoBack });

  const openLightbox = (src: string) => {
    const idx = allPhotos.findIndex(p => p.src === src);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  const hasAnyPhoto = allPhotos.length > 0;

  return (
    <div className="space-y-6">
      {/* Lightbox */}
      {lightboxIndex !== null && allPhotos.length > 0 && (
        <PhotoLightbox 
          photos={allPhotos} 
          initialIndex={lightboxIndex} 
          onClose={() => setLightboxIndex(null)} 
        />
      )}

      <div className="flex flex-col md:flex-row gap-6">
        {/* Left: Avatar & Basic Info */}
        <div className="md:w-1/3 flex flex-col items-center">
          <img 
            src={driver.avatar || `https://ui-avatars.com/api/?name=${driver.name}&size=256`} 
            alt={driver.name} 
            className="w-32 h-32 rounded-full border-4 border-slate-50 shadow-sm mb-4 object-cover" 
            referrerPolicy="no-referrer"
          />
          <h3 className="text-xl font-black text-slate-900">{driver.name}</h3>
          <p className="text-xs font-mono font-bold text-blue-600 mb-2">{driver.code}</p>
          <DriverStatusBadge status={driver.status} />
          
          <div className="w-full mt-6 space-y-3 pt-6 border-t border-slate-100">
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{driver.phone}</span>
             </div>
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <Mail className="w-4 h-4 text-slate-400" />
                <span className="truncate">{driver.email}</span>
             </div>
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span className="text-xs">{driver.address}</span>
             </div>
          </div>
        </div>

        {/* Right: Detailed Tabs/Groups */}
        <div className="flex-1 space-y-6">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4 bg-slate-50 border-none">
                 <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <CreditCard className="w-3 h-3" /> Hồ sơ năng lực
                 </h4>
                 <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                       <span className="text-slate-500">Bằng lái:</span>
                       <span className="font-bold text-slate-900 uppercase">{driver.licenseNo} ({driver.licenseType})</span>
                    </div>
                    <div className="flex justify-between">
                       <span className="text-slate-500">Hết hạn:</span>
                       <span className="font-bold text-rose-600">{driver.licenseExpiry}</span>
                    </div>
                    <div className="flex justify-between">
                       <span className="text-slate-500">CMND/CCCD:</span>
                       <span className="font-bold text-slate-900">{driver.idCard}</span>
                    </div>
                    <div className="flex justify-between">
                       <span className="text-slate-500">Ngày sinh:</span>
                       <span className="font-bold text-slate-900">{driver.dob}</span>
                    </div>
                 </div>
              </Card>

              <Card className="p-4 bg-slate-50 border-none">
                 <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Truck className="w-3 h-3" /> Phương tiện đang dùng
                 </h4>
                 {vehicle ? (
                   <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                         <span className="text-slate-500">Biển số:</span>
                         <span className="font-mono font-bold text-indigo-600 uppercase">{vehicle.plateNumber}</span>
                      </div>
                      <div className="flex justify-between">
                         <span className="text-slate-500">Loại xe:</span>
                         <span className="font-bold text-slate-900">{vehicle.type}</span>
                      </div>
                      <div className="flex justify-between">
                         <span className="text-slate-500">Tải trọng:</span>
                         <span className="font-bold text-slate-900">{vehicle.capacity} kg</span>
                      </div>
                   </div>
                 ) : (
                   <p className="text-xs text-slate-400 italic">Chưa gán phương tiện</p>
                 )}
              </Card>
           </div>

           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Giao hàng', val: '124', sub: 'Đơn', icon: CheckCircle, color: 'text-emerald-500' },
                { label: 'Thành công', val: '98%', sub: 'Tỷ lệ', icon: TrendingUp, color: 'text-blue-500' },
                { label: 'Nhiên liệu', val: '4.2M', sub: 'VNĐ', icon: Fuel, color: 'text-orange-500' },
                { label: 'GPS Lần cuối', val: '15p', sub: 'trước', icon: Clock, color: 'text-slate-500' },
              ].map((stat, i) => (
                <div key={i} className="text-center p-3 rounded-2xl bg-white border border-slate-100">
                   <stat.icon className={`w-4 h-4 mx-auto mb-1 ${stat.color}`} />
                   <p className="text-lg font-black text-slate-900 leading-tight">{stat.val}</p>
                   <p className="text-[9px] font-bold text-slate-400 uppercase">{stat.label}</p>
                </div>
              ))}
           </div>

           {/* ── Document Photos (CCCD + GPLX, front + back) ──────────── */}
           <Card className="p-4 bg-slate-50 border-none">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                 <Image className="w-3 h-3" /> Giấy tờ tài xế
                 {hasAnyPhoto && (
                   <span className="text-[9px] bg-blue-50 text-blue-600 font-bold px-2 py-0.5 rounded-full ml-auto">
                     {allPhotos.length} ảnh · Click để xem
                   </span>
                 )}
              </h4>

              {/* CCCD Row */}
              <div className="mb-3">
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CreditCard className="w-3 h-3" /> CCCD / Căn cước công dân
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <PhotoThumb 
                    label="Mặt trước" 
                    sublabel="CCCD Front" 
                    src={driver.idCardPhoto} 
                    onClick={() => driver.idCardPhoto && openLightbox(driver.idCardPhoto)} 
                  />
                  <PhotoThumb 
                    label="Mặt sau" 
                    sublabel="CCCD Back" 
                    src={driver.idCardPhotoBack} 
                    onClick={() => driver.idCardPhotoBack && openLightbox(driver.idCardPhotoBack)} 
                  />
                </div>
              </div>

              {/* GPLX Row */}
              <div>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <CreditCard className="w-3 h-3" /> GPLX / Giấy phép lái xe
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <PhotoThumb 
                    label="Mặt trước" 
                    sublabel="GPLX Front" 
                    src={driver.licensePhoto} 
                    onClick={() => driver.licensePhoto && openLightbox(driver.licensePhoto)} 
                  />
                  <PhotoThumb 
                    label="Mặt sau" 
                    sublabel="GPLX Back" 
                    src={driver.licensePhotoBack} 
                    onClick={() => driver.licensePhotoBack && openLightbox(driver.licensePhotoBack)} 
                  />
                </div>
              </div>

              {!hasAnyPhoto && (
                <div className="mt-3 text-center py-4 bg-amber-50 rounded-xl border border-amber-100">
                  <AlertTriangle className="w-5 h-5 text-amber-400 mx-auto mb-1" />
                  <p className="text-xs font-bold text-amber-700">Chưa có ảnh giấy tờ</p>
                  <p className="text-[10px] text-amber-500 mt-0.5">Tài xế cần tải lên từ ứng dụng DriverGo</p>
                </div>
              )}
           </Card>

           <Card className="p-4">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center justify-between">
                 <span className="flex items-center gap-2"><History className="w-3 h-3" /> Lịch sử giao hàng gần đây</span>
                 <button className="text-blue-600 hover:underline">Tất cả</button>
              </h4>
              <div className="space-y-3">
                 {[1, 2, 3].map(i => (
                   <div key={i} className="flex items-center justify-between p-2 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100">
                      <div className="flex items-center gap-3 text-xs">
                         <div className="w-2 h-2 rounded-full bg-emerald-500" />
                         <div>
                            <p className="font-bold text-slate-900">ORD-992{i}</p>
                            <p className="text-[10px] text-slate-400">12/04/2026</p>
                         </div>
                      </div>
                      <Badge variant="green" className="text-[9px]">Thành công</Badge>
                   </div>
                 ))}
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
};

const TrendingUp = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
);
