import React, { useEffect } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';

interface PhotoLightboxProps {
  src: string;
  alt?: string;
  onClose: () => void;
}

const PhotoLightbox: React.FC<PhotoLightboxProps> = ({ src, alt, onClose }) => {
  const [zoom, setZoom] = React.useState(1);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-w-[90vw] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 z-10 w-10 h-10 bg-white rounded-full shadow-xl flex items-center justify-center text-slate-600 hover:text-red-500 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Zoom controls */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex gap-2">
          <button
            onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
            className="w-9 h-9 bg-white/90 backdrop-blur rounded-xl flex items-center justify-center text-slate-600 hover:bg-white transition-colors shadow-lg"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="w-14 h-9 bg-white/90 backdrop-blur rounded-xl flex items-center justify-center text-xs font-bold text-slate-700 shadow-lg">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(Math.min(3, zoom + 0.25))}
            className="w-9 h-9 bg-white/90 backdrop-blur rounded-xl flex items-center justify-center text-slate-600 hover:bg-white transition-colors shadow-lg"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Image */}
        <img
          src={src}
          alt={alt || 'Photo'}
          className="rounded-2xl shadow-2xl object-contain max-h-[85vh] transition-transform duration-200"
          style={{ transform: `scale(${zoom})` }}
        />

        {/* Label */}
        {alt && (
          <p className="absolute top-4 left-4 bg-black/60 text-white text-xs font-bold px-3 py-1.5 rounded-lg backdrop-blur">
            {alt}
          </p>
        )}
      </div>
    </div>
  );
};

export default PhotoLightbox;
