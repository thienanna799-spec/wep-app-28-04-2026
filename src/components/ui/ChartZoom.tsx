import React, { useState, cloneElement, isValidElement } from 'react';
import { Maximize2, X } from 'lucide-react';

interface ChartZoomProps {
  title: string;
  children: React.ReactNode;
  height?: string;
}

/**
 * Wraps any Recharts chart. Adds a zoom icon on hover.
 * On click, opens a fullscreen modal with the chart rendered larger.
 */
const ChartZoom: React.FC<ChartZoomProps> = ({ title, children, height = '100%' }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Normal view — clickable */}
      <div
        className="relative group cursor-pointer"
        style={{ height }}
        onClick={() => setIsOpen(true)}
        title="Click để phóng to"
      >
        {children}
        {/* Zoom overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all duration-200 rounded-xl pointer-events-none flex items-center justify-center">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 text-xs font-bold text-indigo-600 border border-indigo-100">
            <Maximize2 className="w-3.5 h-3.5" /> Phóng to
          </div>
        </div>
      </div>

      {/* Fullscreen Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 md:p-8"
          onClick={() => setIsOpen(false)}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          {/* Content */}
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[95vw] max-h-[90vh] flex flex-col animate-in"
            onClick={(e) => e.stopPropagation()}
            style={{ animation: 'chartZoomIn 0.2s ease-out' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                📊 {title}
              </h3>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Chart — rendered large */}
            <div className="flex-1 p-6" style={{ height: '70vh', minHeight: 400 }}>
              {children}
            </div>
          </div>
        </div>
      )}

      {/* Animation keyframes */}
      <style>{`
        @keyframes chartZoomIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </>
  );
};

export default ChartZoom;
