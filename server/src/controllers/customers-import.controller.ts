/**
 * Customer Import Controller (v2 — CRM Mini)
 * ─────────────────────────────────────────────────────────
 * Excel bulk import for customers with upsert (customerCode = unique key).
 *   GET  /api/customers/template     → download Excel template
 *   POST /api/customers/import       → parse + validate + upsert
 */

import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';

// ── Column header → canonical field mapping ─────────────
const COLUMN_MAP: Record<string, string> = {
  // DATE OF ORIGIN
  'date of origin': 'dateOfOrigin',
  'ngày tạo': 'dateOfOrigin',

  // CUSTOMER CODE
  'customer code': 'code',
  'mã kh': 'code',
  'ma kh': 'code',
  'mã khách hàng': 'code',

  // CUSTOMER NAME
  'customer name': 'name',
  'tên khách hàng': 'name',
  'ten khach hang': 'name',
  'tên kh': 'name',
  'customer_name': 'name',
  'name': 'name',

  // RECIPIENT'S NAME
  "recipient's name": 'recipientName',
  'người nhận': 'recipientName',
  'nguoi nhan': 'recipientName',

  // Phone number
  'phone number': 'phone',
  'phone': 'phone',
  'sđt': 'phone',
  'sdt': 'phone',
  'số điện thoại': 'phone',
  'so dien thoai': 'phone',
  'điện thoại': 'phone',

  // ADDRESS
  'address': 'address',
  'địa chỉ': 'address',
  'dia chi': 'address',

  // GROUP NAME
  'group name': 'groupName',
  'nhóm': 'groupName',
  'nhom': 'groupName',

  // OPERATING PLATFORM
  'operating platform': 'operatingPlatform',
  'nền tảng': 'operatingPlatform',
  'nen tang': 'operatingPlatform',
  'platform': 'operatingPlatform',

  // CUSTOMER CHARACTERISTICS
  'customer characteristics': 'customerCharacteristics',
  'đặc điểm kh': 'customerCharacteristics',
  'dac diem kh': 'customerCharacteristics',

  // GIP code
  'gip code (if applicable)': 'gipCode',
  'gip code': 'gipCode',
  'gip': 'gipCode',

  // PRODUCT
  'product': 'product',
  'sản phẩm': 'product',
  'san pham': 'product',

  // OPERATIONAL STATUS
  'operational status': 'operationalStatus',
  'trạng thái': 'operationalStatus',
  'trang thai': 'operationalStatus',
  'status': 'operationalStatus',

  // NOTE
  'note': 'notes',
  'notes': 'notes',
  'ghi chú': 'notes',
  'ghi chu': 'notes',

  // BOSS
  'boss': 'boss',
  'người phụ trách': 'boss',
  'nguoi phu trach': 'boss',
  'phụ trách': 'boss',

  // Date of confirmation of cessation
  'date of confirmation of cessation of operations': 'cessationDate',
  'date of confirmation of cessation': 'cessationDate',
  'ngày ngừng hoạt động': 'cessationDate',

  // Legacy columns
  'email': 'email',
  'company': 'company',
  'công ty': 'company',
  'province': 'province',
  'tỉnh': 'province',
  'district': 'district',
  'quận/huyện': 'district',
  'customer_type': 'customerType',
  'loại kh': 'customerType',
  'tax_code': 'taxCode',
  'mã số thuế': 'taxCode',
  'contact_person': 'contactPerson',
  'người liên hệ': 'contactPerson',
};

function normalizeHeaders(rawHeaders: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  rawHeaders.forEach((h) => {
    const key = h.trim().toLowerCase();
    const canonical = COLUMN_MAP[key];
    if (canonical) map[h] = canonical;
  });
  return map;
}

function normalizePhone(phone: string): string {
  let p = phone.replace(/[\s\-\.\(\)]/g, '');
  if (p.startsWith('+84')) p = '0' + p.slice(3);
  if (p.startsWith('84') && p.length > 9) p = '0' + p.slice(2);
  return p;
}

function parseDate(val: any): Date | null {
  if (!val) return null;
  // Excel serial number
  if (typeof val === 'number') {
    const d = new Date((val - 25569) * 86400 * 1000);
    if (!isNaN(d.getTime())) return d;
  }
  const s = String(val).trim();
  if (!s) return null;
  // Try DD/MM/YYYY
  const ddmm = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (ddmm) {
    const d = new Date(Number(ddmm[3]), Number(ddmm[2]) - 1, Number(ddmm[1]));
    if (!isNaN(d.getTime())) return d;
  }
  // Try YYYY-MM-DD or ISO
  const d = new Date(s);
  if (!isNaN(d.getTime())) return d;
  return null;
}

function resolveStatus(val: string): string {
  const s = val.toLowerCase().trim();
  if (['active', 'hoạt động', 'hoat dong'].includes(s)) return 'active';
  if (['inactive', 'không hoạt động', 'khong hoat dong', 'tạm dừng'].includes(s)) return 'inactive';
  if (['stopped', 'ngừng', 'ngung', 'đã ngừng'].includes(s)) return 'stopped';
  return 'active';
}

// ═══════════════════════════════════════════════════════
// GET /api/customers/template
// ═══════════════════════════════════════════════════════

export const downloadCustomerTemplate = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const XLSX = await import('xlsx');

  const templateData = [
    {
      'DATE OF ORIGIN': '15/01/2025',
      'CUSTOMER CODE': 'KH-0001',
      'CUSTOMER NAME': 'Công ty ABC',
      "RECIPIENT'S NAME": 'Nguyễn Văn A',
      'Phone number': '0901234567',
      'ADDRESS': '123 Nguyễn Huệ, Q1, TP.HCM',
      'GROUP NAME': 'Đại lý cấp 1',
      'OPERATING PLATFORM': 'Shopee',
      'CUSTOMER CHARACTERISTICS': 'Khách hàng VIP, mua sỉ',
      'GIP code (if applicable)': 'GIP-001',
      'PRODUCT': 'Băng dính đen',
      'OPERATIONAL STATUS': 'active',
      'NOTE': 'Thanh toán đúng hạn',
      'BOSS': 'Trần B',
      'Date of confirmation of cessation of operations': '',
    },
    {
      'DATE OF ORIGIN': '20/03/2025',
      'CUSTOMER CODE': 'KH-0002',
      'CUSTOMER NAME': 'Trần Thị B',
      "RECIPIENT'S NAME": 'Trần Thị B',
      'Phone number': '0987654321',
      'ADDRESS': '456 Lê Lợi, Q3, TP.HCM',
      'GROUP NAME': 'Khách lẻ',
      'OPERATING PLATFORM': 'Facebook',
      'CUSTOMER CHARACTERISTICS': 'Khách mới, tiềm năng',
      'GIP code (if applicable)': '',
      'PRODUCT': 'Màng co PE',
      'OPERATIONAL STATUS': 'active',
      'NOTE': '',
      'BOSS': 'Nguyễn C',
      'Date of confirmation of cessation of operations': '',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(templateData);

  ws['!cols'] = [
    { wch: 18 }, // DATE OF ORIGIN
    { wch: 18 }, // CUSTOMER CODE
    { wch: 25 }, // CUSTOMER NAME
    { wch: 22 }, // RECIPIENT'S NAME
    { wch: 15 }, // Phone number
    { wch: 35 }, // ADDRESS
    { wch: 18 }, // GROUP NAME
    { wch: 20 }, // OPERATING PLATFORM
    { wch: 30 }, // CUSTOMER CHARACTERISTICS
    { wch: 20 }, // GIP code
    { wch: 20 }, // PRODUCT
    { wch: 20 }, // OPERATIONAL STATUS
    { wch: 30 }, // NOTE
    { wch: 18 }, // BOSS
    { wch: 40 }, // Date of cessation
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Customer Template');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="customer_import_template_v2.xlsx"');
  res.send(buffer);
});

// ═══════════════════════════════════════════════════════
// POST /api/customers/import
// ═══════════════════════════════════════════════════════

interface RowError { row: number; message: string }
interface ValidCustomerRow {
  rowNum: number;
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  dateOfOrigin: Date | null;
  recipientName: string;
  groupName: string;
  operatingPlatform: string;
  customerCharacteristics: string;
  gipCode: string;
  product: string;
  operationalStatus: string;
  boss: string;
  cessationDate: Date | null;
  notes: string;
  // Legacy
  province: string;
  district: string;
  company: string;
  customerType: string;
  taxCode: string;
  contactPerson: string;
}

export const importCustomers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const XLSX = await import('xlsx');

  const { fileBase64 } = req.body as { fileBase64: string };

  if (!fileBase64) {
    sendError(res, 'fileBase64 is required', 400);
    return;
  }

  // 1. Parse file
  let workbook;
  try {
    const buffer = Buffer.from(fileBase64, 'base64');
    workbook = XLSX.read(buffer, { type: 'buffer' });
  } catch {
    sendError(res, 'Invalid file format. Please upload .xlsx or .csv', 400);
    return;
  }

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    sendError(res, 'Empty file — no sheets found', 400);
    return;
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (rawRows.length === 0) {
    sendError(res, 'Empty file — no data rows', 400);
    return;
  }

  if (rawRows.length > 2000) {
    sendError(res, `Max 2000 rows per upload. File has ${rawRows.length} rows.`, 400);
    return;
  }

  // 2. Map column headers
  const rawHeaders = Object.keys(rawRows[0]);
  const headerMap = normalizeHeaders(rawHeaders);
  const mappedCols = Object.values(headerMap);

  // Need at least name or code
  if (!mappedCols.includes('name') && !mappedCols.includes('code')) {
    sendError(res, 'Missing required column: CUSTOMER NAME or CUSTOMER CODE. Please download the template.', 400);
    return;
  }

  // Helper to read cell value by canonical key
  const getVal = (row: Record<string, any>, canonical: string): string => {
    for (const [raw, mapped] of Object.entries(headerMap)) {
      if (mapped === canonical) return String(row[raw] || '').trim();
    }
    return '';
  };
  const getRaw = (row: Record<string, any>, canonical: string): any => {
    for (const [raw, mapped] of Object.entries(headerMap)) {
      if (mapped === canonical) return row[raw];
    }
    return '';
  };

  // 3. Validate each row
  const errors: RowError[] = [];
  const validRows: ValidCustomerRow[] = [];
  const seenCodes = new Set<string>();

  rawRows.forEach((row, idx) => {
    const rowNum = idx + 2;
    const name = getVal(row, 'name');
    const code = getVal(row, 'code');
    const rawPhone = getVal(row, 'phone');
    const email = getVal(row, 'email');
    const address = getVal(row, 'address');
    const recipientName = getVal(row, 'recipientName');
    const groupName = getVal(row, 'groupName');
    const operatingPlatform = getVal(row, 'operatingPlatform');
    const customerCharacteristics = getVal(row, 'customerCharacteristics');
    const gipCode = getVal(row, 'gipCode');
    const product = getVal(row, 'product');
    const operationalStatusRaw = getVal(row, 'operationalStatus');
    const boss = getVal(row, 'boss');
    const notes = getVal(row, 'notes');
    const province = getVal(row, 'province');
    const district = getVal(row, 'district');
    const company = getVal(row, 'company');
    const customerType = getVal(row, 'customerType');
    const taxCode = getVal(row, 'taxCode');
    const contactPerson = getVal(row, 'contactPerson');

    // Parse dates
    const dateOfOrigin = parseDate(getRaw(row, 'dateOfOrigin'));
    const cessationDate = parseDate(getRaw(row, 'cessationDate'));

    // Skip blank rows
    if (!name && !code && !rawPhone) return;

    // Validate: must have customerCode
    if (!code) {
      errors.push({ row: rowNum, message: 'Thiếu CUSTOMER CODE — bỏ qua dòng này' });
      return;
    }

    // Duplicate code in file → only keep first
    if (seenCodes.has(code.toUpperCase())) {
      errors.push({ row: rowNum, message: `Duplicate CUSTOMER CODE trong file: ${code}` });
      return;
    }
    seenCodes.add(code.toUpperCase());

    // Normalize phone
    const phone = rawPhone ? normalizePhone(rawPhone) : '';

    // Resolve status
    const operationalStatus = resolveStatus(operationalStatusRaw || 'active');

    validRows.push({
      rowNum,
      code,
      name: name || code, // fallback name to code
      phone,
      email,
      address,
      dateOfOrigin,
      recipientName,
      groupName,
      operatingPlatform,
      customerCharacteristics,
      gipCode,
      product,
      operationalStatus,
      boss,
      cessationDate,
      notes,
      province,
      district,
      company,
      customerType,
      taxCode,
      contactPerson,
    });
  });

  if (validRows.length === 0) {
    sendSuccess(res, {
      summary: { totalRows: rawRows.length, created: 0, updated: 0, failed: errors.length },
      errors,
    }, 200, 'Không có dòng nào hợp lệ');
    return;
  }

  // 4. Upsert in transaction: code = unique key
  let created = 0;
  let updated = 0;

  await prisma.$transaction(async (tx) => {
    for (const row of validRows) {
      // Check if code already exists
      const existing = await tx.customer.findFirst({
        where: { code: row.code },
      });

      const dataFields: any = {
        name: row.name,
        ...(row.phone && { phone: row.phone }),
        ...(row.email && { email: row.email }),
        ...(row.address && { address: row.address }),
        ...(row.dateOfOrigin && { dateOfOrigin: row.dateOfOrigin }),
        ...(row.recipientName && { recipientName: row.recipientName }),
        ...(row.groupName && { groupName: row.groupName }),
        ...(row.operatingPlatform && { operatingPlatform: row.operatingPlatform }),
        ...(row.customerCharacteristics && { customerCharacteristics: row.customerCharacteristics }),
        ...(row.gipCode && { gipCode: row.gipCode }),
        ...(row.product && { product: row.product }),
        operationalStatus: row.operationalStatus,
        ...(row.boss && { boss: row.boss }),
        ...(row.cessationDate && { cessationDate: row.cessationDate }),
        ...(row.notes && { notes: row.notes }),
        ...(row.province && { province: row.province }),
        ...(row.district && { district: row.district }),
        ...(row.company && { company: row.company }),
        ...(row.taxCode && { taxCode: row.taxCode }),
        ...(row.contactPerson && { contactPerson: row.contactPerson }),
        isActive: row.operationalStatus !== 'stopped',
      };

      if (existing) {
        await tx.customer.update({
          where: { id: existing.id },
          data: dataFields,
        });
        updated++;
      } else {
        await tx.customer.create({
          data: {
            code: row.code,
            phone: row.phone || '',
            address: row.address || '',
            ...dataFields,
          },
        });
        created++;
      }
    }
  });

  // Activity log
  await prisma.userActivityLog.create({
    data: {
      userId: req.user!.uid,
      email: req.user!.email,
      action: 'Import customers (Excel v2)',
      module: 'Khách hàng',
      description: `Imported ${created} new, updated ${updated} existing customers from Excel (CRM v2)`,
    },
  });

  const io = req.app.get('io');
  if (io) io.emit('customer_updated', { type: 'excel_import', created, updated });

  sendSuccess(res, {
    summary: {
      totalRows: rawRows.length,
      created,
      updated,
      failed: errors.length,
    },
    errors,
  }, 201, `Import complete: ${created} tạo mới, ${updated} cập nhật`);
});
