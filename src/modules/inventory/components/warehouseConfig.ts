/**
 * Warehouse configuration and constants
 */

export const WAREHOUSE = {
  width: 10,   // meters
  length: 50,  // meters
  area: 500,   // m²
  zones: [
    { id: 'A', name: 'Khu A - Thành phẩm', x: 0, y: 0, w: 10, h: 15, color: '#3b82f6', shelves: 4 },
    { id: 'B', name: 'Khu B - Bán thành phẩm', x: 0, y: 17, w: 10, h: 15, color: '#8b5cf6', shelves: 4 },
    { id: 'C', name: 'Khu C - Nguyên liệu', x: 0, y: 34, w: 10, h: 12, color: '#f59e0b', shelves: 3 },
  ],
  facilities: [
    { name: 'Cổng xuất hàng', x: 3, y: -2, w: 4, h: 2, icon: '🚛' },
    { name: 'Văn phòng', x: 0, y: 48, w: 4, h: 2, icon: '🏢' },
    { name: 'WC', x: 8, y: 48, w: 2, h: 2, icon: '🚻' },
  ]
};

export const STATUS_COLORS: Record<string, { bg: string; border: string; label: string }> = {
  trong_kho: { bg: '#22c55e', border: '#16a34a', label: 'Trong kho' },
  da_giu_cho_don: { bg: '#3b82f6', border: '#2563eb', label: 'Đã giữ đơn' },
  loi_hong: { bg: '#ef4444', border: '#dc2626', label: 'Lỗi/Hỏng' },
  da_xuat_kho: { bg: '#94a3b8', border: '#64748b', label: 'Đã xuất' },
  dang_san_xuat: { bg: '#eab308', border: '#ca8a04', label: 'Đang SX' },
};

export interface WarehouseRoll {
  id: string;
  code: string;
  productName: string;
  status: string;
  positionArea?: string;
  positionShelf?: string;
  positionSlot?: string;
}
