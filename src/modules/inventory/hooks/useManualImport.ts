/**
 * useManualImport — Business logic for manual import tab
 * ──────────────────────────────────────────────────────
 * Manages batch list, form state, creation, and scanning.
 */

import { useState, useEffect, useCallback } from 'react';
import { inventoryService } from '../services/inventory.service';
import { ImportBatch } from '../types';

export function useManualImport() {
  const [batches, setBatches] = useState<ImportBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [activeBatch, setActiveBatch] = useState<ImportBatch | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [sku, setSku] = useState('');
  const [productName, setProductName] = useState('');
  const [subSku, setSubSku] = useState('');
  const [specification, setSpecification] = useState('');
  const [color, setColor] = useState('');
  const [otherSpecs, setOtherSpecs] = useState('');
  const [costPrice, setCostPrice] = useState<string>('');
  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [quickImport, setQuickImport] = useState(false);

  // Data fetching
  const fetchBatches = useCallback(async () => {
    setLoading(true);
    try {
      const data = await inventoryService.getImportBatches();
      setBatches(data);
    } catch (err: any) {
      console.error('Error fetching import batches:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchBatchDetail = useCallback(async (id: string) => {
    try {
      const data = await inventoryService.getImportBatch(id);
      setActiveBatch(data);
    } catch (err: any) {
      console.error('Error fetching batch detail:', err);
    }
  }, []);

  useEffect(() => { fetchBatches(); }, [fetchBatches]);

  const resetForm = () => {
    setSku(''); setProductName(''); setSubSku(''); setSpecification('');
    setColor(''); setOtherSpecs(''); setCostPrice('');
    setSupplier(''); setNote(''); setQuickImport(false);
  };

  const handleCreateBatch = async () => {
    if (!productName.trim()) { alert('Vui lòng nhập tên sản phẩm'); return; }
    setCreating(true);
    try {
      const batch = await inventoryService.createImportBatch({
        productName: productName.trim(),
        sku: sku.trim() || undefined,
        subSku: subSku.trim() || undefined,
        specification: specification.trim() || undefined,
        color: color.trim() || undefined,
        otherSpecs: otherSpecs.trim() || undefined,
        costPrice: costPrice ? Number(costPrice) : undefined,
        quantity: 0,
        supplier: supplier.trim() || undefined,
        note: note.trim() || undefined,
        quickImport,
      });
      setActiveBatch(batch);
      setShowForm(false);
      resetForm();
      fetchBatches();
    } catch (err: any) {
      alert('Lỗi tạo lô: ' + (err.message || err));
    } finally {
      setCreating(false);
    }
  };

  const handleScanManual = async (code: string, quality: 'new' | 'loi' | 'hong') => {
    try {
      await inventoryService.scanManualRoll(code, quality);
      if (activeBatch) fetchBatchDetail(activeBatch.id);
      fetchBatches();
      return true;
    } catch {
      return false;
    }
  };

  const getBatchStatusSummary = (batch: ImportBatch) => {
    const sc = batch.statusCounts || {};
    const inStock = (sc['trong_kho'] || 0) + (sc['da_giu_cho_don'] || 0) + (sc['da_xuat_kho'] || 0);
    const pending = sc['dang_san_xuat'] || 0;
    const defective = sc['loi_hong'] || 0;
    return { inStock, pending, defective, total: batch.quantity };
  };

  return {
    batches, loading, creating, activeBatch, showForm,
    setShowForm, setActiveBatch,
    // Form fields
    sku, setSku, productName, setProductName,
    subSku, setSubSku, specification, setSpecification,
    color, setColor, otherSpecs, setOtherSpecs,
    costPrice, setCostPrice, supplier, setSupplier,
    note, setNote, quickImport, setQuickImport,
    // Actions
    fetchBatches, fetchBatchDetail, handleCreateBatch,
    handleScanManual, resetForm, getBatchStatusSummary,
  };
}
