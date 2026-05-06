import React, { useState, useEffect, useCallback } from 'react';
import {
  Package, RefreshCw, Search, Eye, ChevronRight, Boxes,
  DollarSign, TrendingUp, Archive, AlertTriangle, CheckCircle2,
  X, Clock, FileText, QrCode, MapPin
} from 'lucide-react';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { inventoryService } from '../services/inventory.service';
import { formatDate } from '../../../utils/format';
import { useTranslation } from 'react-i18next';

interface CatalogProduct {
  id: string;
  sku: string;
  supplier: string;
  productName: string;
  subSku: string;
  color: string;
  specification: string;
  otherSpecs: string;
  costPrice: number | null;
  totalDeclared: number;
  inStock: number;
  exported: number;
  defective: number;
  totalRolls: number;
  createdAt: string;
  batches: { id: string; quantity: number; createdAt: string; note: string | null }[];
}

const ProductCatalogTab: React.FC = () => {
  const { t } = useTranslation();
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [detailData, setDetailData] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await inventoryService.getProductCatalog();
      setProducts(result.products || []);
    } catch (err: any) {
      console.error('Error fetching product catalog:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const fetchDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const data = await inventoryService.getProductCatalogItem(id);
      setDetailData(data);
    } catch (err: any) {
      console.error('Error fetching product detail:', err);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleSelectProduct = (product: CatalogProduct) => {
    setSelectedProduct(product);
    fetchDetail(product.id);
  };

  const filteredProducts = products.filter(p => {
    if (!searchTerm) return true;
    const s = searchTerm.toLowerCase();
    return (p.sku || '').toLowerCase().includes(s)
      || (p.productName || '').toLowerCase().includes(s)
      || (p.supplier || '').toLowerCase().includes(s)
      || (p.subSku || '').toLowerCase().includes(s)
      || (p.color || '').toLowerCase().includes(s);
  });

  // Summary stats
  const stats = {
    totalProducts: products.length,
    totalDeclared: products.reduce((a, p) => a + p.totalDeclared, 0),
    totalInStock: products.reduce((a, p) => a + p.inStock, 0),
    totalExported: products.reduce((a, p) => a + p.exported, 0),
    totalDefective: products.reduce((a, p) => a + p.defective, 0),
  };

  if (loading && products.length === 0) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-teal-200">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">{t('inventory.product_catalog.title')}</h3>
            <p className="text-xs text-slate-500">{t('inventory.product_catalog.subtitle')}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={fetchProducts} className="gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> {t('common.refresh')}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { label: t('inventory.product_catalog.total_products'), value: stats.totalProducts, color: 'slate', icon: Boxes, suffix: t('common.products') },
        ].map((s, i) => (
          <Card key={i} className={`p-3 border-l-4 border-${s.color}-400 bg-${s.color}-50/20`}>
            <div className="flex items-center gap-2">
              <s.icon className={`w-4 h-4 text-${s.color}-500`} />
              <p className={`text-[10px] font-bold text-${s.color}-500 uppercase tracking-wider`}>{s.label}</p>
            </div>
            <p className={`text-xl font-black text-${s.color}-700 mt-1`}>
              {s.value.toLocaleString('vi-VN')}
              {s.suffix && <span className="text-xs font-normal text-slate-400 ml-1">{s.suffix}</span>}
            </p>
          </Card>
        ))}
      </div>

      {/* Search */}
      <Card className="p-4 bg-white shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder={t('inventory.product_catalog.search_placeholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100 transition-all"
          />
        </div>
      </Card>

      {/* Product Table */}
      <Card className="overflow-hidden shadow-md">
        <div className="px-4 py-3 bg-gradient-to-r from-slate-50 to-teal-50/30 border-b border-slate-100 flex justify-between items-center">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <Package className="w-4 h-4 text-teal-500" /> {t('inventory.product_catalog.catalog_list')} ({filteredProducts.length})
          </h4>
        </div>
        <div className="max-h-[500px] overflow-auto">
          {filteredProducts.length === 0 ? (
            <div className="px-4 py-12 text-center text-slate-400 text-sm italic">
              {products.length === 0
                ? t('inventory.product_catalog.no_products')
                : t('inventory.product_catalog.no_results')}
            </div>
          ) : (
            <table className="w-full text-left text-xs min-w-[900px]">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <tr className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                  <th className="px-3 py-2.5 sticky left-0 bg-slate-50 z-20">#</th>
                  <th className="px-3 py-2.5">SKU</th>
                  <th className="px-3 py-2.5">{t('inventory.product_catalog.col_supplier')}</th>
                  <th className="px-3 py-2.5">{t('inventory.product_catalog.col_product_name')}</th>
                  <th className="px-3 py-2.5">SUB-SKU</th>
                  <th className="px-3 py-2.5">{t('inventory.product_catalog.col_color')}</th>
                  <th className="px-3 py-2.5">{t('inventory.product_catalog.col_spec')}</th>
                  <th className="px-3 py-2.5">{t('inventory.product_catalog.col_other_specs')}</th>
                  <th className="px-3 py-2.5 text-right">{t('inventory.product_catalog.col_cost_price')}</th>
                  <th className="px-3 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product, idx) => {
                  const isActive = selectedProduct?.id === product.id;
                  return (
                    <tr
                      key={product.id}
                      onClick={() => handleSelectProduct(product)}
                      className={`cursor-pointer transition-all hover:bg-teal-50/40 group ${
                        isActive ? 'bg-teal-50 ring-1 ring-inset ring-teal-300' : ''
                      }`}
                    >
                      <td className="px-3 py-2.5 text-slate-400 font-mono sticky left-0 bg-white border-r border-slate-100 group-hover:bg-teal-50/40">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-700 font-medium whitespace-nowrap">
                        {product.sku || <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{product.supplier || '—'}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-900 max-w-[180px] truncate group-hover:text-teal-700 transition-colors">
                        {product.productName}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">{product.subSku || '—'}</td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">
                        {product.color ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-full border border-slate-300" style={{ background: product.color.toLowerCase().includes('đen') ? '#1e293b' : product.color.toLowerCase().includes('trắng') ? '#fff' : product.color.toLowerCase().includes('đỏ') ? '#ef4444' : product.color.toLowerCase().includes('xanh') ? '#3b82f6' : '#94a3b8' }}></span>
                            {product.color}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{product.specification || '—'}</td>
                      <td className="px-3 py-2.5 text-slate-500 max-w-[120px] truncate">{product.otherSpecs || '—'}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700 whitespace-nowrap">
                        {product.costPrice != null ? product.costPrice.toLocaleString('vi-VN') : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button className="p-1.5 text-slate-400 hover:bg-teal-100 hover:text-teal-700 rounded-lg transition-colors">
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {/* Product Detail Panel */}
      {selectedProduct && (
        <Card className="overflow-hidden border-2 border-teal-200 bg-gradient-to-b from-teal-50/30 to-white animate-in fade-in slide-in-from-bottom-2">
          <div className="px-5 py-4 bg-gradient-to-r from-teal-50 to-emerald-50 border-b border-teal-200 flex justify-between items-center">
            <div>
              <p className="text-[10px] font-bold text-teal-600 uppercase tracking-wider">
                {t('inventory.product_catalog.product_detail')}
              </p>
              <p className="text-lg font-black text-slate-900 mt-0.5">{selectedProduct.productName}</p>
            </div>
            <button
              onClick={() => { setSelectedProduct(null); setDetailData(null); }}
              className="p-2 rounded-lg hover:bg-teal-100 text-teal-500 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            {/* Info grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'SKU', value: selectedProduct.sku },
                { label: 'SUB-SKU', value: selectedProduct.subSku },
                { label: t('inventory.product_catalog.col_supplier'), value: selectedProduct.supplier },
                { label: t('inventory.product_catalog.col_color'), value: selectedProduct.color },
                { label: t('inventory.product_catalog.col_spec'), value: selectedProduct.specification },
                { label: t('inventory.product_catalog.col_other_specs'), value: selectedProduct.otherSpecs },
                { label: t('inventory.product_catalog.col_cost_price'), value: selectedProduct.costPrice != null ? '₱' + selectedProduct.costPrice.toLocaleString('en-PH') : '—' },
              ].map((item, i) => (
                <div key={i} className="p-3 bg-white rounded-xl border border-slate-100 hover:border-teal-200 transition-colors">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{item.label}</p>
                  <p className="text-sm font-bold text-slate-800 mt-1 truncate">{item.value || '—'}</p>
                </div>
              ))}
            </div>


            {/* Import batches list */}
            {selectedProduct.batches && selectedProduct.batches.length > 0 && (
              <div>
                <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> {t('inventory.product_catalog.import_history')} ({selectedProduct.batches.length})
                </h5>
                <div className="space-y-2">
                  {selectedProduct.batches.map((batch, i) => (
                    <div key={batch.id} className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-slate-100 hover:border-teal-200 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600 text-xs font-bold">
                          #{i + 1}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            {t('inventory.product_catalog.batch')} — {batch.quantity} {t('common.items')}
                          </p>
                          <p className="text-[10px] text-slate-400">{formatDate(batch.createdAt)}</p>
                        </div>
                      </div>
                      {batch.note && (
                        <div className="flex items-center gap-1 text-[10px] text-slate-500">
                          <FileText className="w-3 h-3" />
                          <span className="max-w-[150px] truncate">{batch.note}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}


          </div>
        </Card>
      )}
    </div>
  );
};

export default ProductCatalogTab;
