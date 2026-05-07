import React, { useState } from 'react';
import { History } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import { Driver, Vehicle } from '../types';

// Sub-components
import { DriverProfileCard } from './driver-detail/DriverProfileCard';
import { DriverInfoCards } from './driver-detail/DriverInfoCards';
import { DriverDocumentsCard } from './driver-detail/DriverDocumentsCard';

// Lightbox from shared component
import { PhotoLightboxGallery } from './PhotoLightbox';

interface PhotoItem {
  label: string;
  src: string;
}

interface DriverDetailProps {
  driver: Driver;
  vehicle?: Vehicle;
  onClose: () => void;
}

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

  return (
    <div className="space-y-6">
      {/* Lightbox */}
      {lightboxIndex !== null && allPhotos.length > 0 && (
        <PhotoLightboxGallery 
          photos={allPhotos} 
          initialIndex={lightboxIndex} 
          onClose={() => setLightboxIndex(null)} 
        />
      )}

      <div className="flex flex-col md:flex-row gap-6">
        {/* Left: Avatar & Basic Info */}
        <DriverProfileCard driver={driver} />

        {/* Right: Detailed info */}
        <div className="flex-1 space-y-6">
          <DriverInfoCards driver={driver} vehicle={vehicle} />
          <DriverDocumentsCard driver={driver} allPhotos={allPhotos} onOpenLightbox={openLightbox} />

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
