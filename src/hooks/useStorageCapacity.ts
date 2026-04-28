import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { StorageCapacity } from '../modules/inventory/types';

export const useStorageCapacity = () => {
  const [capacity, setCapacity] = useState<StorageCapacity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCapacity = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.get<StorageCapacity>('/inventory/storage-capacity');
      setCapacity(data);
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lấy thông tin diện tích kho');
      console.error('Lỗi khi lấy capacity:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCapacity();
  }, [fetchCapacity]);

  return { capacity, loading, error, refetch: fetchCapacity };
};
