/**
 * Customer API Service
 * ─────────────────────────────────────────────────────────
 * All API calls for Customer management + CRM features.
 */

import api from '../../../services/api';
import { Customer, BankAccount, CustomerHistory, CrmProfile, CustomerNote, CustomerFollowUp } from '../types';

export const customerService = {
  // ── Core CRUD ──────────────────────────────────────────
  getAll: (params?: { search?: string; type?: string; active?: string; province?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return api.get<Customer[]>(`/customers${qs ? `?${qs}` : ''}`);
  },
  getById: (id: string) => api.get<Customer>(`/customers/${id}`),
  search: (q: string) => api.get<Customer[]>(`/customers/search?q=${encodeURIComponent(q)}`),
  create: (data: Partial<Customer>) => api.post<Customer>('/customers', data),
  update: (id: string, data: Partial<Customer>) => api.put<Customer>(`/customers/${id}`, data),
  delete: (id: string) => api.delete(`/customers/${id}`),
  getOrders: (id: string) => api.get<any[]>(`/customers/${id}/orders`),
  getHistory: (id: string) => api.get<CustomerHistory>(`/customers/${id}/history`),
  checkPhone: (phone: string, excludeId?: string) =>
    api.post<{ exists: boolean; customer?: { id: string; name: string; code: string } }>(
      '/customers/check-phone', { phone, excludeId }
    ),

  // ── CRM ────────────────────────────────────────────────
  getCrmProfile: (id: string) => api.get<CrmProfile>(`/customers/${id}/crm`),

  createNote: (id: string, content: string) =>
    api.post<CustomerNote>(`/customers/${id}/notes`, { content }),

  deleteNote: (customerId: string, noteId: string) =>
    api.delete(`/customers/${customerId}/notes/${noteId}`),

  createFollowUp: (id: string, data: { title: string; description?: string; dueDate: string; type?: string }) =>
    api.post<CustomerFollowUp>(`/customers/${id}/follow-ups`, data),

  updateFollowUp: (customerId: string, followUpId: string, data: Partial<CustomerFollowUp>) =>
    api.put<CustomerFollowUp>(`/customers/${customerId}/follow-ups/${followUpId}`, data),

  deleteFollowUp: (customerId: string, followUpId: string) =>
    api.delete(`/customers/${customerId}/follow-ups/${followUpId}`),

  getActivities: (id: string) => api.get<any[]>(`/customers/${id}/activities`),
};

export const bankAccountService = {
  getAll: () => api.get<BankAccount[]>('/bank-accounts'),
  getDefault: () => api.get<BankAccount | null>('/bank-accounts/default'),
  create: (data: Partial<BankAccount>) => api.post<BankAccount>('/bank-accounts', data),
  update: (id: string, data: Partial<BankAccount>) => api.put<BankAccount>(`/bank-accounts/${id}`, data),
  delete: (id: string) => api.delete(`/bank-accounts/${id}`),
};
