import { useState, useEffect, useCallback } from 'react';
import api from '../../../services/api';
import { Driver } from '../types';

export const useDrivers = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<Driver[]>('/drivers');
      setDrivers(data);
    } catch (e) {
      console.error('Error fetching drivers:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return { drivers, loading, refetch: fetch };
};
