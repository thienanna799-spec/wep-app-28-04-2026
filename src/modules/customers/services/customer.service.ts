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

  // ── Excel Import ───────────────────────────────────────
  downloadTemplate: async () => {
    const response = await fetch('/api/customers/import-template', {
      headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` },
    });
    if (!response.ok) throw new Error('Failed to download template');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'customer_import_template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  },

  importExcel: (fileBase64: string) =>
    api.post<{
      summary: { totalRows: number; created: number; updated: number; failed: number };
      errors: { row: number; message: string }[];
    }>('/customers/import-excel', { fileBase64 }),

  // ── Pricing Import ─────────────────────────────────────
  downloadPricingTemplate: async () => {
    const response = await fetch('/api/customers/pricing-template', {
      headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` },
    });
    if (!response.ok) throw new Error('Failed to download template');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pricing_import_template.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  },

  importPricing: (fileBase64: string) =>
    api.post<{
      summary: { totalRows: number; success: number; failed: number; skipped: number };
      errors: { row: number; message: string }[];
    }>('/customers/import-pricing', { fileBase64 }),

  exportPricing: async () => {
    const response = await fetch('/api/customers/export-pricing', {
      headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` },
    });
    if (!response.ok) throw new Error('Failed to export pricing');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customer_pricing_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  },

  getCustomerPricing: (id: string) =>
    api.get<{ id: string; sku: string; price: number; updatedAt: string }[]>(`/customers/${id}/pricing`),

  updatePricingRule: (pricingId: string, price: number) =>
    api.put<any>(`/customers/pricing/${pricingId}`, { price }),
};

export const bankAccountService = {
  getAll: () => api.get<BankAccount[]>('/bank-accounts'),
  getDefault: () => api.get<BankAccount | null>('/bank-accounts/default'),
  create: (data: Partial<BankAccount>) => api.post<BankAccount>('/bank-accounts', data),
  update: (id: string, data: Partial<BankAccount>) => api.put<BankAccount>(`/bank-accounts/${id}`, data),
  delete: (id: string) => api.delete(`/bank-accounts/${id}`),
};
