import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import crypto from 'crypto';

function emitSync(req: AuthRequest, event: string, payload: any) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

/** POST /api/inventory/import-batch
 *  Creates an import batch + N rolls with unique QR codes.
 *  Body: { productName, specification?, quantity, supplier?, note?, quickImport?, sku?, subSku?, color?, otherSpecs?, costPrice? }
 *  quickImport=true → rolls are created directly as 'trong_kho' (skip scanning step)
 */
export const createImportBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { productName, specification, quantity, supplier, note, quickImport, sku, subSku, color, otherSpecs, costPrice } = req.body as {
    productName: string;
    specification?: string;
    quantity: number;
    supplier?: string;
    note?: string;
    quickImport?: boolean;
    sku?: string;
    subSku?: string;
    color?: string;
    otherSpecs?: string;
    costPrice?: number;
  };

  if (!productName || quantity === undefined || quantity < 0) {
    sendError(res, 'productName is required and quantity must be >= 0', 400);
    return;
  }

  if (quantity > 10000) {
    sendError(res, 'Maximum 10,000 items per batch', 400);
    return;
  }

  const spec = specification || productName;
  const rollStatus = quickImport ? 'trong_kho' : 'dang_san_xuat';
  const scanAction = quickImport ? 'Nhập kho nhanh (Quick Import)' : 'Khởi tạo cuộn — Nhập hàng ngoài';

  // Check if subSku already exists in stock → accumulate quantity
  if (subSku && quickImport) {
    const existing = await prisma.productRoll.findFirst({
      where: { subSku, status: 'trong_kho' },
    });
    if (existing) {
      const updated = await prisma.productRoll.update({
        where: { id: existing.id },
        data: { stockQuantity: existing.stockQuantity + quantity },
      });
      emitSync(req, 'inventory_updated', { rollId: updated.id, type: 'quantity_accumulated' });
      sendSuccess(res, updated, 200, `Đã cộng dồn ${quantity} vào SKU hiện có (tổng: ${updated.stockQuantity})`);
      return;
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    const batch = await tx.importBatch.create({
      data: {
        productName,
        sku: sku || null,
        subSku: subSku || null,
        specification: spec,
        color: color || null,
        otherSpecs: otherSpecs || null,
        costPrice: costPrice != null ? costPrice : null,
        quantity,
        supplier: supplier || null,
        note: note || null,
        createdBy: req.user!.uid,
        createdByName: req.user!.name,
      },
    });

    const batchShort = batch.id.slice(-6).toUpperCase();
    const now = new Date();

    if (quantity > 0) {
      const rollsData = Array.from({ length: quantity }, (_, i) => {
        const uuid = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
        const idx = String(i + 1).padStart(String(quantity).length, '0');
        const qrCode = `IMP-${batchShort}-${idx}-${uuid}`;

        return {
          id: qrCode,
          code: qrCode,
          qrCode,
          productId: `IMPORT-${batch.id}`,
          productName,
          sku: sku || null,
          subSku: subSku || null,
          specification: spec,
          stockQuantity: 1,
          length: 0,
          weight: 0,
          productionDate: now,
          status: rollStatus as any,
          creator: req.user!.uid,
          sourceType: 'manual',
          supplier: supplier || null,
          importBatchId: batch.id,
        };
      });

      await tx.productRoll.createMany({ data: rollsData });

      const scanEntries = rollsData.map((r) => ({
        rollId: r.id,
        action: scanAction,
        operator: req.user!.name,
      }));
      await tx.rollScanHistory.createMany({ data: scanEntries });
    }

    return batch;
  });

  const fullBatch = await prisma.importBatch.findUnique({
    where: { id: result.id },
    include: {
      rolls: {
        select: { id: true, code: true, qrCode: true, productName: true, sku: true, subSku: true, specification: true, status: true, stockQuantity: true },
        orderBy: { code: 'asc' },
      },
      _count: { select: { rolls: true } },
    },
  });

  emitSync(req, 'inventory_updated', { type: 'import_batch_created', batchId: result.id });
  sendSuccess(res, fullBatch, 201, `Đã tạo lô nhập ${quantity} sản phẩm`);
});

/** GET /api/inventory/import-batch
 *  Lists all import batches with roll counts and status summary
 */
export const getImportBatches = asyncHandler(async (req: AuthRequest, res: Response) => {
  const batches = await prisma.importBatch.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { rolls: true } },
    },
  });

  // Enrich with status counts
  const enriched = await Promise.all(
    batches.map(async (batch) => {
      const statusCounts = await prisma.productRoll.groupBy({
        by: ['status'],
        where: { importBatchId: batch.id },
        _count: true,
      });
      const statusMap: Record<string, number> = {};
      statusCounts.forEach((s) => {
        statusMap[s.status] = s._count;
      });
      return { ...batch, statusCounts: statusMap };
    })
  );

  sendSuccess(res, enriched);
});

/** GET /api/inventory/import-batch/:id
 *  Single batch detail with all rolls
 */
export const getImportBatch = asyncHandler(async (req: AuthRequest, res: Response) => {
  const batch = await prisma.importBatch.findUnique({
    where: { id: req.params.id },
    include: {
      rolls: {
        include: { scanHistory: { orderBy: { timestamp: 'desc' }, take: 1 } },
        orderBy: { code: 'asc' },
      },
      _count: { select: { rolls: true } },
    },
  });

  if (!batch) {
    sendError(res, 'Import batch not found', 404);
    return;
  }

  // Add status summary
  const statusCounts: Record<string, number> = {};
  batch.rolls.forEach((r) => {
    statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
  });

  sendSuccess(res, { ...batch, statusCounts });
});

/** POST /api/inventory/scan-manual
 *  Scan a manual-import QR code to stock.
 *  Body: { qrCode, quality? }
 *  Reuses the same logic as scanRollToStock but validates it's a manual import roll.
 */
export const scanManualRoll = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { qrCode, quality } = req.body as { qrCode: string; quality?: string };

  if (!qrCode) {
    sendError(res, 'qrCode is required', 400);
    return;
  }

  const roll = await prisma.productRoll.findUnique({ where: { qrCode } });

  if (!roll) {
    sendError(res, 'Mã QR không tồn tại trong hệ thống', 404);
    return;
  }

  // Allow scanning for manual imports that are still in dang_san_xuat
  if (roll.status !== 'dang_san_xuat') {
    sendError(res, `Cuộn này đã ở trạng thái: ${roll.status}. Không thể nhập kho lại.`, 400);
    return;
  }

  const rollQuality = quality || 'new';
  const isDefective = rollQuality === 'loi' || rollQuality === 'hong';
  const statusToSet = isDefective ? 'loi_hong' : 'trong_kho';
  const qualityLabels: Record<string, string> = { new: 'Hàng mới (OK)', loi: 'Hàng lỗi', hong: 'Hàng hỏng' };
  const qualityLabel = qualityLabels[rollQuality] || 'Hàng mới (OK)';

  const updated = await prisma.productRoll.update({
    where: { id: roll.id },
    data: {
      status: statusToSet as any,
      scanHistory: {
        create: {
          action: `Nhập kho (thủ công) — ${qualityLabel}`,
          operator: req.user!.name,
        },
      },
    },
  });

  emitSync(req, 'inventory_updated', { rollId: updated.id, type: 'manual_scan' });
  sendSuccess(res, updated, 200, `Nhập kho: ${qualityLabel}`);
});

// ═══════════════════════════════════════════════════════
// EXCEL IMPORT
// ═══════════════════════════════════════════════════════

/** GET /api/inventory/import-template
 *  Download Excel template for manual import
 */
export const downloadImportTemplate = asyncHandler(async (_req: AuthRequest, res: Response) => {
  // Dynamic import for xlsx (ESM compatibility)
  const XLSX = await import('xlsx');

  const templateData = [
    {
      'STT': 1,
      'SKU': 'BWP-TH-BLACK-4inch',
      'XƯỞNG': 'TT',
      'TÊN SP': 'BWP',
      'SUB-SKU': 'TT-BWP-BLACK-Half',
      'MÀU SẮC': 'BLACK',
      'QUY CÁCH': 'Halfx60',
      'SỐ LƯỢNG': 10,
      'THÔNG SỐ KHÁC': '3,3',
      'GIÁ VỐN': 320,
      'Ghi chú': '23/03/2026',
      'NOTE': 'Half'
    },
    {
      'STT': 2,
      'SKU': 'BWP-TK-WHITE-4inch',
      'XƯỞNG': 'PP',
      'TÊN SP': 'BWP',
      'SUB-SKU': 'PP-BWP-WHITE-Full',
      'MÀU SẮC': 'WHITE',
      'QUY CÁCH': 'Fullx70',
      'SỐ LƯỢNG': 5,
      'THÔNG SỐ KHÁC': '3,7',
      'GIÁ VỐN': 350,
      'Ghi chú': '',
      'NOTE': 'Whole'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);

  // Column widths
  ws['!cols'] = [
    { wch: 5 },  // STT
    { wch: 30 }, // SKU
    { wch: 10 }, // XƯỞNG
    { wch: 15 }, // TÊN SP
    { wch: 30 }, // SUB-SKU
    { wch: 15 }, // MÀU SẮC
    { wch: 20 }, // QUY CÁCH
    { wch: 12 }, // SỐ LƯỢNG
    { wch: 20 }, // THÔNG SỐ KHÁC
    { wch: 15 }, // GIÁ VỐN
    { wch: 20 }, // Ghi chú
    { wch: 20 }  // NOTE
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Import Template');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="import_template.xlsx"');
  res.send(buffer);
});

/** POST /api/inventory/import-excel
 *  Import inventory from uploaded Excel file.
 *  Body: { fileBase64: string, quickImport?: boolean }
 *  Returns: { batchIds, summary: { totalRows, success, failed }, errors: [] }
 */
export const importExcel = asyncHandler(async (req: AuthRequest, res: Response) => {
  const XLSX = await import('xlsx');

  const { fileBase64, quickImport } = req.body as {
    fileBase64: string;
    quickImport?: boolean;
  };

  if (!fileBase64) {
    sendError(res, 'fileBase64 is required', 400);
    return;
  }

  // 1. Parse the Excel file
  let workbook;
  try {
    const buffer = Buffer.from(fileBase64, 'base64');
    workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  } catch {
    sendError(res, 'File không hợp lệ. Vui lòng upload file .xlsx', 400);
    return;
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    sendError(res, 'File Excel trống — không có sheet nào', 400);
    return;
  }

  const sheet = workbook.Sheets[sheetName];
  const rows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });

  if (rows.length === 0) {
    sendError(res, 'File Excel trống — không có dữ liệu', 400);
    return;
  }

  if (rows.length > 1000) {
    sendError(res, `Tối đa 1000 dòng mỗi lần upload. File có ${rows.length} dòng.`, 400);
    return;
  }

  // 2. Validate required columns
  const firstRow = rows[0];
  const hasProductName = ('product_name' in firstRow) || ('TÊN SP' in firstRow);

  if (!hasProductName) {
    sendError(res, `Thiếu cột bắt buộc: TÊN SP (hoặc product_name). Vui lòng tải template mẫu.`, 400);
    return;
  }

  // 3. Validate each row
  interface RowError { row: number; message: string }
  interface ValidRow {
    rowNum: number;
    productName: string;
    sku: string;
    subSku: string;
    specification: string;
    color: string;
    otherSpecs: string;
    costPrice: number | null;
    quantity: number;
    supplier: string;
    note: string;
  }

  const errors: RowError[] = [];
  const validRows: ValidRow[] = [];

  rows.forEach((row, idx) => {
    const rowNum = idx + 2; // +2 because row 1 is header in Excel
    const productName = String(row['TÊN SP'] || row.product_name || '').trim();
    const sku = String(row['SKU'] || row.sku || '').trim();
    const subSku = String(row['SUB-SKU'] || row.sub_sku || '').trim();
    const specification = String(row['QUY CÁCH'] || row.specification || '').trim();
    const color = String(row['MÀU SẮC'] || row.color || '').trim();
    const otherSpecs = String(row['THÔNG SỐ KHÁC'] || row.otherSpecs || '').trim();
    const costPriceRaw = row['GIÁ VỐN'] ?? row.costPrice ?? null;
    const costPrice = costPriceRaw !== null && costPriceRaw !== '' ? Number(costPriceRaw) : null;
    const supplier = String(row['XƯỞNG'] || row.supplier || '').trim();
    
    // Gom các cột ghi chú lại (convert Excel serial dates)
    const formatNoteVal = (v: any) => {
      if (!v && v !== 0) return '';
      const s = String(v).trim();
      const n = Number(s);
      if (!isNaN(n) && n >= 40000 && n <= 60000 && Number.isInteger(n)) {
        const d = new Date((n - 25569) * 86400 * 1000);
        return d.toLocaleDateString('vi-VN');
      }
      return s;
    };
    const notes = [
      formatNoteVal(row['Ghi chú']),
      formatNoteVal(row['NOTE']),
      row['THÔNG SỐ KHÁC'] ? `Thông số khác: ${row['THÔNG SỐ KHÁC']}` : '',
      formatNoteVal(row.note)
    ].filter(Boolean).join(' | ');

    // Skip completely empty rows
    if (!productName) return;

    if (!productName) {
      errors.push({ row: rowNum, message: 'Thiếu tên sản phẩm (TÊN SP)' });
      return;
    }

    validRows.push({
      rowNum,
      productName,
      sku,
      subSku,
      specification,
      color,
      otherSpecs,
      costPrice: costPrice !== null && !isNaN(costPrice) ? costPrice : null,
      quantity: 0,
      supplier,
      note: notes,
    });
  });

  // If ALL rows failed validation
  if (validRows.length === 0) {
    sendSuccess(res, {
      batchIds: [],
      summary: { totalRows: rows.length, success: 0, failed: errors.length },
      errors,
    }, 200, 'Không có dòng nào hợp lệ');
    return;
  }


  // 5. Create batches + rolls — with SKU/SUB-SKU dedup logic
  const rollStatus = quickImport ? 'trong_kho' : 'dang_san_xuat';
  const scanAction = quickImport ? 'Nhập kho nhanh (Excel Import)' : 'Khởi tạo cuộn — Excel Import';
  const now = new Date();

  const batchIds: string[] = [];
  let accumulatedCount = 0;
  let newRollsCreated = 0;

  await prisma.$transaction(async (tx) => {
    for (const row of validRows) {

      // Create batch for each row
      const batch = await tx.importBatch.create({
        data: {
          productName: row.productName,
          sku: row.sku || null,
          subSku: row.subSku || null,
          specification: row.specification,
          color: row.color || null,
          otherSpecs: row.otherSpecs || null,
          costPrice: row.costPrice,
          quantity: row.quantity,
          supplier: row.supplier || null,
          note: row.note || null,
          createdBy: req.user!.uid,
          createdByName: req.user!.name,
        },
      });
      batchIds.push(batch.id);

    }
  });

  emitSync(req, 'inventory_updated', { type: 'excel_import', batchIds });

  const accMsg = accumulatedCount > 0 ? `, cộng dồn ${accumulatedCount} SP vào mã cũ` : '';
  sendSuccess(res, {
    batchIds,
    summary: {
      totalRows: rows.length,
      success: validRows.length,
      failed: errors.length,
      totalRollsCreated: newRollsCreated,
      accumulated: accumulatedCount,
    },
    errors,
  }, 201, `Import thành công: ${validRows.length} dòng, ${newRollsCreated} SP mới${accMsg}`);
});
