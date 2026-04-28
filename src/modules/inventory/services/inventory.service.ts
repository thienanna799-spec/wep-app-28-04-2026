import api from '../../../services/api';
import { ProductRoll } from '../types';

export const inventoryService = {
  createRoll: async (data: Omit<ProductRoll, 'id' | 'createdAt' | 'updatedAt' | 'scanHistory'>): Promise<ProductRoll> =>
    api.post<ProductRoll>('/rolls', data),

  updateRollStatus: async (id: string, status: ProductRoll['status'], _operator: string, actionNote: string): Promise<void> => {
    await api.put(`/rolls/${id}/status`, { status, actionNote });
  },

  transferRoll: async (rollId: string, fromPos: any, toPos: any, operator: string, reason: string): Promise<void> => {
    await api.put(`/rolls/${rollId}/transfer`, { fromPosition: fromPos, toPosition: toPos, operator, reason });
  },

  shipRoll: async (qrCode: string, orderId: string, operator: string): Promise<void> => {
    // Find roll by QR first, then ship
    const roll = await api.get<ProductRoll>(`/rolls/qr/${encodeURIComponent(qrCode)}`);
    if (!roll) throw new Error('Mã QR không tồn tại');
    await api.put(`/rolls/${roll.id}/ship`, { orderId, operator });
  },

  saveCheckResult: async (check: any): Promise<void> => {
    await api.post('/rolls/inventory-check', check);
  },

  getRollByQR: async (qrCode: string): Promise<ProductRoll | null> => {
    try {
      return await api.get<ProductRoll>(`/rolls/qr/${encodeURIComponent(qrCode)}`);
    } catch {
      return null;
    }
  },
};
