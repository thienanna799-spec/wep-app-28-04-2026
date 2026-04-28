import React, { useState } from 'react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import { Driver, Vehicle } from '../types';

interface AssignDriverModalProps {
  isOpen: boolean;
  onClose: () => void;
  driver: Driver;
  vehicles: Vehicle[];
  onAssign: (vehicleId: string) => void;
  loading?: boolean;
}

export const AssignDriverModal: React.FC<AssignDriverModalProps> = ({ 
  isOpen, 
  onClose, 
  driver, 
  vehicles, 
  onAssign,
  loading 
}) => {
  const [selectedVehicleId, setSelectedVehicleId] = useState(driver.currentVehicleId || '');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Gán phương tiện cho ${driver.name}`}>
      <div className="space-y-6 py-4">
        <div className="space-y-4">
           <label className="text-sm font-bold text-slate-700">Chọn phương tiện có sẵn</label>
           <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {vehicles.filter(v => v.status === 'available' || v.id === driver.currentVehicleId).map(vehicle => (
                <div 
                  key={vehicle.id}
                  onClick={() => setSelectedVehicleId(vehicle.id)}
                  className={`
                    p-4 rounded-2xl border-2 cursor-pointer transition-all flex justify-between items-center
                    ${selectedVehicleId === vehicle.id 
                      ? 'border-blue-600 bg-blue-50 shadow-sm' 
                      : 'border-slate-100 hover:border-slate-200 bg-white'
                    }
                  `}
                >
                  <div>
                    <p className="font-mono font-bold text-slate-900 uppercase">{vehicle.plateNumber}</p>
                    <p className="text-[10px] text-slate-500 capitalize">{vehicle.type} • {vehicle.capacity} kg</p>
                  </div>
                  {selectedVehicleId === vehicle.id && (
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                       <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                       </svg>
                    </div>
                  )}
                </div>
              ))}
              {vehicles.length === 0 && (
                <p className="text-sm text-slate-400 italic text-center py-8">Không có phương tiện nào khả dụng</p>
              )}
           </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
          <Button variant="outline" onClick={onClose} disabled={loading}>Hủy</Button>
          <Button 
            onClick={() => onAssign(selectedVehicleId)} 
            disabled={!selectedVehicleId || loading}
            loading={loading}
          >
            Xác nhận gán
          </Button>
        </div>
      </div>
    </Modal>
  );
};
