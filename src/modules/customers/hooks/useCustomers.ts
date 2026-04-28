/**
 * useCustomers – Main data hook for customer list
 * ─────────────────────────────────────────────────────────
 * Supports debounced search, type filter, and province filter.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../../services/api';
import { Customer } from '../types';

export const useCustomers = (searchTerm?: string, typeFilter?: string, provinceFilter?: string) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchCustomers = useCallback(async (search?: string, type?: string, province?: string) => {
    setLoading(true);
    try {
      const params: any = {};
      if (search) params.search = search;
      if (type) params.type = type;
      if (province) params.province = province;
      const qs = new URLSearchParams(params).toString();
      const data = await api.get<Customer[]>(`/customers${qs ? `?${qs}` : ''}`);
      setCustomers(data);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search — waits 400ms after last keystroke
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchCustomers(searchTerm, typeFilter, provinceFilter);
    }, searchTerm ? 400 : 0); // Instant for filter changes, debounced for search
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchTerm, typeFilter, provinceFilter, fetchCustomers]);

  return { customers, loading, error, refetch: () => fetchCustomers(searchTerm, typeFilter, provinceFilter) };
};
