/**
 * useOrderCreateForm — State & logic for order creation modal
 */
import { useState, useEffect, useRef } from 'react';
import { Order } from '../../../types/order.types';
import { bankAccountService } from '../../customers/services/customer.service';
import { BankAccount } from '../../customers/types';
import { inventoryService } from '../../inventory/services/inventory.service';
import api from '../../../services/api';

interface SubSkuResult {
  subSku: string; sku: string; productName: string; specification: string; supplier: string;
}
interface PricingRule { sku: string; price: number; }

export interface OrderFormItem {
  subSku: string; sku: string; productName: string; specification: string;
  quantity: number; unitPrice: number; unit: string;
}

const defaultForm = (): Partial<Order> => ({
  code: `ORD-${Date.now().toString().slice(-6)}`,
  customerName: '', customerPhone: '', customerAddress: '', customerEmail: '',
  note: '', status: 'cho_duyet', priority: 'trung_binh', quantity: 0,
});

export function useOrderCreateForm(isOpen: boolean) {
  const [formData, setFormData] = useState<Partial<Order>>(defaultForm());
  const [formItems, setFormItems] = useState<OrderFormItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [customerPricing, setCustomerPricing] = useState<PricingRule[]>([]);
  const pricingRef = useRef<PricingRule[]>([]);
  const customerIdRef = useRef<string>('');

  const [skuSearchIdx, setSkuSearchIdx] = useState<number | null>(null);
  const [skuResults, setSkuResults] = useState<SubSkuResult[]>([]);
  const [skuSearching, setSkuSearching] = useState(false);
  const skuTimerRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen) {
      bankAccountService.getAll().then(setBankAccounts).catch(() => {});
      setFormData(defaultForm());
      setFormItems([]);
      setCustomerPricing([]);
      pricingRef.current = [];
      customerIdRef.current = '';
    }
  }, [isOpen]);

  const selectCustomer = async (c: any) => {
    customerIdRef.current = c.id;
    setFormData(prev => ({
      ...prev, customerName: c.name, customerPhone: c.phone,
      customerEmail: c.email || '', customerAddress: c.address || '',
      customerId: c.id, paymentMethod: c.preferredPayment || 'cod',
      bankAccountNumber: c.bankAccountNumber || '',
      bankName: c.bankName || '', bankAccountHolder: c.bankAccountHolder || '',
    }));
    try {
      const pricing: PricingRule[] = await api.get(`/customers/${c.id}/pricing`);
      setCustomerPricing(pricing); pricingRef.current = pricing;
      setFormItems(prev => prev.map(item => {
        if (item.sku) {
          const rule = pricing.find(p => p.sku.toUpperCase() === item.sku.toUpperCase());
          if (rule) return { ...item, unitPrice: rule.price };
        }
        return item;
      }));
    } catch { setCustomerPricing([]); pricingRef.current = []; }
  };

  const addFormItem = () => setFormItems(prev => [...prev, {
    subSku: '', sku: '', productName: '', specification: '', quantity: 1, unitPrice: 0, unit: 'cuộn',
  }]);

  const removeFormItem = (idx: number) => setFormItems(prev => prev.filter((_, i) => i !== idx));

  const handleSubSkuChange = (idx: number, val: string) => {
    setFormItems(prev => prev.map((item, i) => i === idx ? { ...item, subSku: val } : item));
    setSkuSearchIdx(idx);
    if (skuTimerRef.current) clearTimeout(skuTimerRef.current);
    if (val.trim().length < 2) { setSkuResults([]); return; }
    setSkuSearching(true);
    skuTimerRef.current = setTimeout(async () => {
      try { setSkuResults(await inventoryService.lookupSubSku(val.trim())); }
      catch { setSkuResults([]); }
      finally { setSkuSearching(false); }
    }, 300);
  };

  const selectSubSku = async (idx: number, result: SubSkuResult) => {
    let pricing = pricingRef.current;
    const custId = customerIdRef.current;
    if (pricing.length === 0 && custId) {
      try { pricing = await api.get(`/customers/${custId}/pricing`); setCustomerPricing(pricing); pricingRef.current = pricing; } catch {}
    }
    const sku = (result.sku || '').trim();
    const rule = pricing.find(p => p.sku.trim().toUpperCase() === sku.toUpperCase());
    setFormItems(prev => prev.map((item, i) => i === idx ? {
      ...item, subSku: result.subSku || '', sku, productName: result.productName || '',
      specification: result.specification || '', unitPrice: rule ? rule.price : item.unitPrice,
    } : item));
    setSkuResults([]); setSkuSearchIdx(null);
  };

  return {
    formData, setFormData, formItems, setFormItems, bankAccounts,
    skuSearchIdx, setSkuSearchIdx, skuResults, skuSearching,
    selectCustomer, addFormItem, removeFormItem,
    handleSubSkuChange, selectSubSku,
  };
}
