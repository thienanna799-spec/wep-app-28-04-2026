import React, { useState } from 'react';
import { Package, PackagePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ProductCatalogTab from '../inventory/components/ProductCatalogTab';
import ManualImportTab from '../inventory/components/ManualImportTab';

const ProductsPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'catalog' | 'manual_import'>('catalog');

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 gap-8 overflow-x-auto custom-scrollbar">
        {[
          { key: 'catalog' as const, label: t('inventory.product_catalog_tab', 'Khai báo SKU'), icon: Package },
          { key: 'manual_import' as const, label: t('inventory.manual_import_tab', 'Khai báo sản phẩm'), icon: PackagePlus },
        ].map(tab => (
          <button 
            key={tab.key} 
            onClick={() => setActiveTab(tab.key)} 
            className={`pb-4 text-sm font-bold flex items-center gap-2 transition-colors relative ${activeTab === tab.key ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <tab.icon className="w-4 h-4" />{tab.label}
            {activeTab === tab.key && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-full" />}
          </button>
        ))}
      </div>

      {activeTab === 'catalog' && <ProductCatalogTab />}
      {activeTab === 'manual_import' && <ManualImportTab />}
    </div>
  );
};

export default ProductsPage;
