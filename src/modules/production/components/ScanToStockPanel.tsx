import React, { useState } from 'react';
import { CheckCircle2, Settings, XCircle, QrCode, PackageCheck, AlertTriangle, Ban } from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

type RollQuality = 'new' | 'loi' | 'hong';

interface ScanToStockPanelProps {
  onScan: (code: string, quality: RollQuality) => Promise<boolean>;
}

const QUALITY_OPTIONS: { value: RollQuality; label: string; desc: string; icon: any; color: string; bgColor: string; borderColor: string }[] = [
  { value: 'new', label: 'Hàng mới (OK)', desc: 'Đạt chất lượng', icon: PackageCheck, color: 'text-green-600', bgColor: 'bg-green-50', borderColor: 'border-green-500 ring-green-500/30' },
  { value: 'loi', label: 'Hàng lỗi', desc: 'Có lỗi nhỏ', icon: AlertTriangle, color: 'text-amber-600', bgColor: 'bg-amber-50', borderColor: 'border-amber-500 ring-amber-500/30' },
  { value: 'hong', label: 'Hàng hỏng', desc: 'Không sử dụng được', icon: Ban, color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-500 ring-red-500/30' },
];

const ScanToStockPanel: React.FC<ScanToStockPanelProps> = ({ onScan }) => {
  const [showScanner, setShowScanner] = useState(false);
  const [scanInput, setScanInput] = useState('');
  const [quality, setQuality] = useState<RollQuality>('new');
  const [scanMessage, setScanMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  const handleScanRoll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput) return;
    const currentScan = scanInput;
    const selectedQuality = quality;
    const qualityLabel = QUALITY_OPTIONS.find(q => q.value === selectedQuality)?.label || 'Hàng mới';
    const success = await onScan(scanInput, selectedQuality);
    if (success) {
      setScanMessage({ type: 'success', text: `✅ Nhập kho: ${currentScan} — ${qualityLabel}` });
    } else {
      setScanMessage({ type: 'error', text: '❌ Mã QR không hợp lệ hoặc lỗi nhập kho!' });
    }
    setScanInput('');
    setTimeout(() => setScanMessage(null), 4000);
    setTimeout(() => { document.getElementById('scan-input')?.focus(); }, 10);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-green-600" />
          Nhập kho (Scan QR)
        </h3>
        <Button variant="ghost" onClick={() => setShowScanner(!showScanner)} className="text-blue-600 text-xs">
          {showScanner ? <XCircle className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
          {showScanner ? ' Đóng cài đặt' : ' Cài đặt máy scan'}
        </Button>
      </div>
      <Card className="p-6 space-y-5">
        {/* Quality Classification */}
        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
            <PackageCheck className="w-4 h-4 text-slate-500" />
            Phân loại chất lượng
          </label>
          <div className="grid grid-cols-3 gap-2">
            {QUALITY_OPTIONS.map(opt => {
              const Icon = opt.icon;
              const isSelected = quality === opt.value;
              return (
                <button key={opt.value} type="button" onClick={() => setQuality(opt.value)}
                  className={`p-3 rounded-xl border-2 transition-all duration-200 text-left ${isSelected ? `${opt.borderColor} ${opt.bgColor} ring-2 shadow-sm` : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className={`w-4 h-4 ${isSelected ? opt.color : 'text-slate-400'}`} />
                    <span className={`text-sm font-bold ${isSelected ? opt.color : 'text-slate-600'}`}>{opt.label}</span>
                  </div>
                  <p className={`text-[10px] ${isSelected ? opt.color : 'text-slate-400'}`}>{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scan Form */}
        <form onSubmit={handleScanRoll} className="space-y-4">
          <div className="relative">
            <Input
              id="scan-input" label="Quét mã QR tại đây" autoFocus
              value={scanInput} onChange={(e: any) => setScanInput(e.target.value)}
              placeholder="Ghi nhận mã từ máy quét..."
              className="pl-4 h-14 text-lg font-mono border-2 focus:border-blue-600"
            />
            <div className="absolute right-3 top-9 p-2 bg-blue-50 text-blue-600 rounded">
              <QrCode className="w-5 h-5 animate-pulse" />
            </div>
          </div>
          {scanMessage && (
            <div className={`p-3 rounded-lg text-sm font-bold ${scanMessage.type === 'success' ? 'bg-green-100 text-green-700 border border-green-200' : 'bg-red-100 text-red-700 border border-red-200'}`}>
              {scanMessage.text}
            </div>
          )}
          <Button type="submit" className={`w-full h-12 ${quality === 'new' ? 'bg-green-600 hover:bg-green-700' : quality === 'loi' ? 'bg-amber-500 hover:bg-amber-600' : 'bg-red-600 hover:bg-red-700'}`}>
            Xác nhận nhập kho — {QUALITY_OPTIONS.find(q => q.value === quality)?.label}
          </Button>
        </form>
        <div className="p-4 bg-blue-50 rounded-xl text-xs text-blue-700 border border-blue-100 leading-relaxed">
          <p className="flex items-start gap-2">
            <span className="font-bold flex-shrink-0">LƯU Ý:</span>
            Máy scan cầm tay sẽ tự động điền mã vào ô trên và thực hiện lệnh Enter để nhập liệu nhanh.
            Mặc định phân loại là <strong>Hàng mới (OK)</strong>.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default ScanToStockPanel;
