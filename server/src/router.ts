import { Router } from 'express';
import { requireAuth, requireRole, requireActive } from './middlewares/auth.middleware.js';

// Controllers
import { googleAuth, getMe } from './controllers/auth.controller.js';
import { getUsers, getUser, updateUserRole, updateUserStatus, deleteUser } from './controllers/users.controller.js';
import {
  getOrders, getOrder, createOrder, updateOrder,
  approveOrder, rejectOrder, cancelOrder, updateOrderStatus,
  deleteOrder, getOrderItems, getOrderLogs, updatePaymentStatus
} from './controllers/orders.controller.js';
import {
  pickRollToOrder, assignDriverToOrder, completeDelivery, failDelivery
} from './controllers/orders.dispatch.controller.js';
import {
  getDeliveryProofs, uploadDeliveryProof, deleteDeliveryProof, checkDeliveryProofs
} from './controllers/delivery-proof.controller.js';
import {
  getMaterials, getMaterial, createMaterial, updateMaterial, deleteMaterial,
  getTransactions, createTransaction, getBOM, saveBOM,
} from './controllers/materials.controller.js';
import {
  getProductionOrders, getProductionOrder, createProductionOrder,
  updateProductionOrder, updateProductionOrderStatus, deleteProductionOrder,
} from './controllers/production-orders.controller.js';
import {
  getRolls, getRoll, getRollByQR, createRoll,
  updateRollStatus, scanRollToStock, shipRoll, transferRoll, saveInventoryCheck, getStorageCapacity
} from './controllers/rolls.controller.js';
import {
  getShippingOrders, getShippingOrder, getShippingTracking, createShippingOrder,
  scanRollToShipping, assignDriver, logDeliveryAction, returnShipping,
  previewPickingSlip, downloadPickingSlipPDF, getPickingSlipData
} from './controllers/shipping.controller.js';
import {
  getDrivers, getDriver, createDriver, updateDriver, deleteDriver,
  updateDriverLocation, getDriverLocations, getAllLocations,
  getVehicles, getVehicle, createVehicle, updateVehicle,
  getVehicleMaintenances, addVehicleMaintenance,
  getFuelLogs, addFuelLog,
  getMyDriver, updateMyDriver, uploadMyDocuments,
} from './controllers/drivers.controller.js';
import {
  getDailyLogs, getMyDailyLogs, checkInDailyLog,
  checkOutDailyLog, addFuelDailyLog, deleteDailyLog,
} from './controllers/daily-logs.controller.js';
import {
  getLoginLogs, createLoginLog, getActivityLogs,
  createActivityLog, getReportsOverview,
} from './controllers/admin.controller.js';
import {
  previewInvoice, downloadInvoicePDF, getInvoiceData, sendInvoiceViaTelegram,
} from './controllers/invoice.controller.js';
import {
  getCustomers, getCustomer, searchCustomers, createCustomer, updateCustomer, deleteCustomer,
  getCustomerOrders, getCustomerHistory, checkPhone,
} from './controllers/customers.controller.js';
import {
  downloadCustomerTemplate, importCustomers,
} from './controllers/customers-import.controller.js';
import {
  downloadPricingTemplate, importPricing, getCustomerPricing, exportPricing, updatePricingRule,
} from './controllers/customers-pricing.controller.js';
import {
  getBankAccounts, getDefaultBankAccount, createBankAccount, updateBankAccount, deleteBankAccount,
} from './controllers/bank-accounts.controller.js';
import {
  getCrmProfile, createNote, deleteNote,
  createFollowUp, updateFollowUp, deleteFollowUp,
  getActivities,
} from './controllers/crm.controller.js';
import {
  getReportSummary, getReportProduction, getReportMaterials,
  getReportInventory, getReportDelivery, getReportCustomers,
  exportReport, getReportFilterOptions,
} from './controllers/reports.controller.js';
import {
  createImportBatch, getImportBatches, getImportBatch, scanManualRoll,
  downloadImportTemplate, importExcel,
} from './controllers/import-batch.controller.js';
import {
  getStockSummary, syncStock, lookupSubSku,
} from './controllers/stock-sync.controller.js';
import {
  getProductCatalog, getProductCatalogItem,
} from './controllers/product-catalog.controller.js';
import {
  getContactLogs, createContactLog,
} from './controllers/contact-logs.controller.js';
import {
  getPermissions, updatePermissions,
} from './controllers/permissions.controller.js';

const router = Router();

// ── Health ──────────────────────────────────────────────
router.get('/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ── Auth ────────────────────────────────────────────────
router.post('/auth/google', googleAuth);
router.get('/me', requireAuth, requireActive, getMe);

// ── Users ───────────────────────────────────────────────
router.get('/users', requireAuth, requireActive, requireRole('super_admin', 'admin'), getUsers);
router.get('/users/:uid', requireAuth, requireActive, getUser);
router.put('/users/:uid/role', requireAuth, requireActive, requireRole('super_admin', 'admin'), updateUserRole);
router.put('/users/:uid/status', requireAuth, requireActive, requireRole('super_admin', 'admin'), updateUserStatus);
router.delete('/users/:uid', requireAuth, requireActive, requireRole('super_admin'), deleteUser);

// ── Orders ──────────────────────────────────────────────
router.get('/orders', requireAuth, requireActive, getOrders);
router.get('/orders/:id', requireAuth, requireActive, getOrder);
router.post('/orders', requireAuth, requireActive, createOrder);
router.put('/orders/:id', requireAuth, requireActive, updateOrder);
router.put('/orders/:id/approve', requireAuth, requireActive, requireRole('super_admin', 'admin'), approveOrder);
router.put('/orders/:id/reject', requireAuth, requireActive, requireRole('super_admin', 'admin'), rejectOrder);
router.put('/orders/:id/cancel', requireAuth, requireActive, cancelOrder);
router.put('/orders/:id/status', requireAuth, requireActive, updateOrderStatus);
router.delete('/orders/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), deleteOrder);
router.post('/orders/:id/pick-roll', requireAuth, requireActive, pickRollToOrder);
router.post('/orders/:id/assign-driver', requireAuth, requireActive, assignDriverToOrder);
router.post('/orders/:id/complete-delivery', requireAuth, requireActive, completeDelivery);
router.post('/orders/:id/fail-delivery', requireAuth, requireActive, failDelivery);
router.get('/orders/:id/items', requireAuth, requireActive, getOrderItems);
router.get('/orders/:id/logs', requireAuth, requireActive, getOrderLogs);
router.put('/orders/:id/payment-status', requireAuth, requireActive, updatePaymentStatus);
router.get('/orders/:id/delivery-proofs', requireAuth, requireActive, getDeliveryProofs);
router.post('/orders/:id/delivery-proofs', requireAuth, requireActive, uploadDeliveryProof);
router.delete('/orders/:id/delivery-proofs/:proofId', requireAuth, requireActive, deleteDeliveryProof);
router.get('/orders/:id/delivery-proofs/check', requireAuth, requireActive, checkDeliveryProofs);
router.get('/orders/:id/contact-logs', requireAuth, requireActive, getContactLogs);
router.post('/orders/:id/contact-logs', requireAuth, requireActive, createContactLog);

// ── Materials ───────────────────────────────────────────
router.get('/materials', requireAuth, requireActive, getMaterials);
router.get('/materials/transactions', requireAuth, requireActive, getTransactions);
router.post('/materials/transactions', requireAuth, requireActive, createTransaction);
router.get('/materials/bom/:productId', requireAuth, requireActive, getBOM);
router.post('/materials/bom', requireAuth, requireActive, saveBOM);
router.get('/materials/:id', requireAuth, requireActive, getMaterial);
router.post('/materials', requireAuth, requireActive, createMaterial);
router.put('/materials/:id', requireAuth, requireActive, updateMaterial);
router.delete('/materials/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), deleteMaterial);

// ── Production Orders ───────────────────────────────────
router.get('/production-orders', requireAuth, requireActive, getProductionOrders);
router.get('/production-orders/:id', requireAuth, requireActive, getProductionOrder);
router.post('/production-orders', requireAuth, requireActive, createProductionOrder);
router.put('/production-orders/:id', requireAuth, requireActive, updateProductionOrder);
router.put('/production-orders/:id/status', requireAuth, requireActive, updateProductionOrderStatus);
router.delete('/production-orders/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), deleteProductionOrder);

// ── Rolls / Inventory ───────────────────────────────────
router.get('/rolls', requireAuth, requireActive, getRolls);
router.get('/rolls/qr/:qrCode', requireAuth, requireActive, getRollByQR);
router.get('/rolls/:id', requireAuth, requireActive, getRoll);
router.post('/rolls', requireAuth, requireActive, createRoll);
router.put('/rolls/:id/status', requireAuth, requireActive, updateRollStatus);
router.put('/rolls/:id/scan-to-stock', requireAuth, requireActive, scanRollToStock);
router.put('/rolls/:id/ship', requireAuth, requireActive, shipRoll);
router.put('/rolls/:id/transfer', requireAuth, requireActive, transferRoll);
router.post('/rolls/inventory-check', requireAuth, requireActive, saveInventoryCheck);
router.get('/inventory/storage-capacity', requireAuth, requireActive, getStorageCapacity);

// ── Manual Import ───────────────────────────────────────
router.post('/inventory/import-batch', requireAuth, requireActive, createImportBatch);
router.get('/inventory/import-batch', requireAuth, requireActive, getImportBatches);
router.get('/inventory/import-batch/:id', requireAuth, requireActive, getImportBatch);
router.post('/inventory/scan-manual', requireAuth, requireActive, scanManualRoll);
router.get('/inventory/import-template', requireAuth, requireActive, downloadImportTemplate);
router.post('/inventory/import-excel', requireAuth, requireActive, importExcel);

// ── Stock Sync (Tổng hợp tồn) ──────────────────────────
router.get('/inventory/stock-summary', requireAuth, requireActive, getStockSummary);
router.post('/inventory/sync-stock', requireAuth, requireActive, syncStock);
router.get('/inventory/lookup-subsku', requireAuth, requireActive, lookupSubSku);

// ── Product Catalog (Tổng sản phẩm) ────────────────────
router.get('/inventory/products', requireAuth, requireActive, getProductCatalog);
router.get('/inventory/products/:id', requireAuth, requireActive, getProductCatalogItem);

// ── Shipping ────────────────────────────────────────────
router.get('/shipping', requireAuth, requireActive, getShippingOrders);
router.get('/shipping/:id', requireAuth, requireActive, getShippingOrder);
router.get('/shipping/:id/tracking', requireAuth, requireActive, getShippingTracking);
router.post('/shipping', requireAuth, requireActive, createShippingOrder);
router.post('/shipping/:id/scan', requireAuth, requireActive, scanRollToShipping);
router.put('/shipping/:id/assign-driver', requireAuth, requireActive, assignDriver);
router.post('/shipping/:id/delivery-log', requireAuth, requireActive, logDeliveryAction);
router.put('/shipping/:id/return', requireAuth, requireActive, returnShipping);
router.get('/shipping/:id/picking-slip/preview', requireAuth, requireActive, previewPickingSlip);
router.get('/shipping/:id/picking-slip/pdf', requireAuth, requireActive, downloadPickingSlipPDF);
router.get('/shipping/:id/picking-slip/data', requireAuth, requireActive, getPickingSlipData);

// ── Drivers ─────────────────────────────────────────────
// Self-service endpoints (must come before :id routes)
router.get('/drivers/me', requireAuth, requireActive, getMyDriver);
router.put('/drivers/me', requireAuth, requireActive, updateMyDriver);
router.post('/drivers/me/documents', requireAuth, requireActive, uploadMyDocuments);

router.get('/drivers', requireAuth, requireActive, getDrivers);
router.get('/drivers/locations', requireAuth, requireActive, getAllLocations);
router.get('/drivers/:id', requireAuth, requireActive, getDriver);
router.post('/drivers', requireAuth, requireActive, createDriver);
router.put('/drivers/:id', requireAuth, requireActive, updateDriver);
router.delete('/drivers/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), deleteDriver);
router.put('/drivers/:id/location', requireAuth, requireActive, updateDriverLocation);
router.get('/drivers/:id/locations', requireAuth, requireActive, getDriverLocations);

// ── Vehicles ────────────────────────────────────────────
router.get('/vehicles', requireAuth, requireActive, getVehicles);
router.get('/vehicles/:id', requireAuth, requireActive, getVehicle);
router.post('/vehicles', requireAuth, requireActive, createVehicle);
router.put('/vehicles/:id', requireAuth, requireActive, updateVehicle);
router.get('/vehicles/:id/maintenances', requireAuth, requireActive, getVehicleMaintenances);
router.post('/vehicles/:id/maintenances', requireAuth, requireActive, addVehicleMaintenance);

// ── Fuel Logs ────────────────────────────────────────────
router.get('/fuel-logs', requireAuth, requireActive, getFuelLogs);
router.post('/fuel-logs', requireAuth, requireActive, addFuelLog);

// ── Daily Vehicle Logs ──────────────────────────────────
router.get('/daily-logs', requireAuth, requireActive, getDailyLogs);
router.get('/daily-logs/me', requireAuth, requireActive, getMyDailyLogs);
router.post('/daily-logs/check-in', requireAuth, requireActive, checkInDailyLog);
router.put('/daily-logs/:id/check-out', requireAuth, requireActive, checkOutDailyLog);
router.post('/daily-logs/fuel', requireAuth, requireActive, addFuelDailyLog);
router.delete('/daily-logs/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), deleteDailyLog);

// ── Admin / Reports ─────────────────────────────────────
router.get('/admin/login-logs', requireAuth, requireActive, requireRole('super_admin', 'admin'), getLoginLogs);
router.post('/admin/login-logs', requireAuth, requireActive, createLoginLog);
router.get('/admin/activity-logs', requireAuth, requireActive, requireRole('super_admin', 'admin'), getActivityLogs);
router.post('/admin/activity-logs', requireAuth, requireActive, createActivityLog);
router.get('/admin/reports/overview', requireAuth, requireActive, requireRole('super_admin', 'admin'), getReportsOverview);

// ── Permissions (role matrix) ───────────────────────────
router.get('/admin/permissions', requireAuth, requireActive, getPermissions);
router.put('/admin/permissions', requireAuth, requireActive, requireRole('super_admin'), updatePermissions);

// ── Reports & Analytics ─────────────────────────────────
router.get('/reports/filters', requireAuth, requireActive, getReportFilterOptions);
router.get('/reports/summary', requireAuth, requireActive, getReportSummary);
router.get('/reports/production', requireAuth, requireActive, getReportProduction);
router.get('/reports/materials', requireAuth, requireActive, getReportMaterials);
router.get('/reports/inventory', requireAuth, requireActive, getReportInventory);
router.get('/reports/delivery', requireAuth, requireActive, getReportDelivery);
router.get('/reports/customers', requireAuth, requireActive, getReportCustomers);
router.get('/reports/export/:type', requireAuth, requireActive, exportReport);

// ── Invoices ────────────────────────────────────────────
router.get('/invoices/:orderId/preview', requireAuth, requireActive, previewInvoice);
router.get('/invoices/:orderId/pdf', requireAuth, requireActive, downloadInvoicePDF);
router.get('/invoices/:orderId/data', requireAuth, requireActive, getInvoiceData);
router.post('/invoices/:orderId/send-telegram', requireAuth, requireActive, requireRole('super_admin', 'admin'), sendInvoiceViaTelegram);

// ── Customers ───────────────────────────────────────────
router.get('/customers', requireAuth, requireActive, getCustomers);
router.get('/customers/search', requireAuth, requireActive, searchCustomers);
router.get('/customers/import-template', requireAuth, requireActive, downloadCustomerTemplate);
router.get('/customers/pricing-template', requireAuth, requireActive, downloadPricingTemplate);
router.get('/customers/export-pricing', requireAuth, requireActive, exportPricing);
router.post('/customers/import-excel', requireAuth, requireActive, importCustomers);
router.post('/customers/import-pricing', requireAuth, requireActive, importPricing);
router.put('/customers/pricing/:pricingId', requireAuth, requireActive, updatePricingRule);
router.post('/customers/check-phone', requireAuth, requireActive, checkPhone);
router.post('/customers', requireAuth, requireActive, createCustomer);
// ── Customers :id routes (MUST be after specific paths) ──
router.get('/customers/:id', requireAuth, requireActive, getCustomer);
router.get('/customers/:id/orders', requireAuth, requireActive, getCustomerOrders);
router.get('/customers/:id/history', requireAuth, requireActive, getCustomerHistory);
router.get('/customers/:id/pricing', requireAuth, requireActive, getCustomerPricing);
router.put('/customers/:id', requireAuth, requireActive, updateCustomer);
router.delete('/customers/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), deleteCustomer);

// ── Bank Accounts ───────────────────────────────────────
router.get('/bank-accounts', requireAuth, requireActive, getBankAccounts);
router.get('/bank-accounts/default', requireAuth, requireActive, getDefaultBankAccount);
router.post('/bank-accounts', requireAuth, requireActive, requireRole('super_admin', 'admin'), createBankAccount);
router.put('/bank-accounts/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), updateBankAccount);
router.delete('/bank-accounts/:id', requireAuth, requireActive, requireRole('super_admin', 'admin'), deleteBankAccount);

// ── CRM ─────────────────────────────────────────────────
router.get('/customers/:id/crm', requireAuth, requireActive, getCrmProfile);
router.post('/customers/:id/notes', requireAuth, requireActive, createNote);
router.delete('/customers/:id/notes/:noteId', requireAuth, requireActive, deleteNote);
router.post('/customers/:id/follow-ups', requireAuth, requireActive, createFollowUp);
router.put('/customers/:id/follow-ups/:followUpId', requireAuth, requireActive, updateFollowUp);
router.delete('/customers/:id/follow-ups/:followUpId', requireAuth, requireActive, deleteFollowUp);
router.get('/customers/:id/activities', requireAuth, requireActive, getActivities);

export default router;
