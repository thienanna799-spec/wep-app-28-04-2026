import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { autoSendInvoiceOnShipping } from './invoice.controller.js';
import { sendDeliveryProofNotification } from '../services/telegram.service.js';

/** Emit socket event to all connected clients */
function emitSync(req: AuthRequest, event: string, payload: any) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

/** GET /api/orders?status=  (supports comma-separated for multi-status filter) */
export const getOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status } = req.query as { status?: string };
  let where: any = undefined;
  if (status && status !== 'All') {
    const statuses = status.split(',').map(s => s.trim());
    where = statuses.length === 1 ? { status: statuses[0] as any } : { status: { in: statuses as any[] } };
  }

  // ── Driver role: only show orders assigned to this driver ──
  if (req.user!.role === 'driver') {
    // Find driver record linked to this user
    const driver = await prisma.driver.findFirst({
      where: { userId: req.user!.uid },
      select: { id: true },
    });
    if (driver) {
      // Get order IDs that have a shipping order assigned to this driver
      const shippingOrders = await prisma.shippingOrder.findMany({
        where: { assignedDriverId: driver.id },
        select: { orderId: true },
      });
      const orderIds = shippingOrders.map(s => s.orderId);
      where = { ...where, id: { in: orderIds } };
    } else {
      // No driver record → no orders
      sendSuccess(res, []);
      return;
    }
  }

  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      items: true,
      customer: { select: { id: true, googleMapsLink: true } },
    },
  });
  sendSuccess(res, orders);
});

/** GET /api/orders/:id */
export const getOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: true, logs: { orderBy: { createdAt: 'desc' } } },
  });
  if (!order) { sendError(res, 'Order not found', 404); return; }
  sendSuccess(res, order);
});

/** POST /api/orders */
export const createOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { items, ...rawData } = req.body;

  // Whitelist only valid Order fields to prevent Prisma validation errors
  const orderData: Record<string, any> = {};
  const validFields = [
    'customerId', 'code', 'customerId', 'customerName', 'customerPhone', 'customerEmail',
    'customerAddress', 'status', 'priority', 'paymentMethod', 'bankAccountId',
    'paymentStatus', 'note', 'quantity', 'deliveryDeadline', 'totalRevenue',
    'totalCost', 'profit'
  ];
  for (const key of validFields) {
    if (rawData[key] !== undefined && rawData[key] !== '') {
      orderData[key] = rawData[key];
    }
  }

  // Also whitelist item fields
  const validItemFields = ['productName', 'specification', 'quantity', 'unit', 'unitPrice', 'subSku', 'sku', 'note'];
  const cleanItems = items?.map((item: Record<string, any>) => {
    const clean: Record<string, any> = {};
    for (const key of validItemFields) {
      if (item[key] !== undefined) clean[key] = item[key];
    }
    return clean;
  });

  const order = await prisma.order.create({
    data: {
      ...orderData,
      createdBy: req.user!.uid,
      createdByName: req.user!.name,
      code: orderData.code || `DH-${Date.now().toString().slice(-8)}`,
      items: cleanItems?.length ? { create: cleanItems } : undefined,
      logs: {
        create: {
          action: 'Tạo đơn hàng',
          createdBy: req.user!.name || req.user!.email,
        },
      },
    } as any,
    include: { items: true },
  });

  await prisma.userActivityLog.create({
    data: {
      userId: req.user!.uid,
      email: req.user!.email,
      action: 'Tạo đơn hàng mới',
      module: 'Quản lý đơn hàng',
      referenceId: order.id,
      description: `Đơn hàng #${order.code} của ${order.customerName}`,
    },
  });

  // Update customer stats if linked
  if (order.customerId) {
    await prisma.customer.update({
      where: { id: order.customerId },
      data: {
        totalOrders: { increment: 1 },
        totalRevenue: { increment: order.totalRevenue || 0 },
      },
    }).catch(() => {}); // Non-critical
  }

  emitSync(req, 'order_updated', { orderId: order.id, type: 'created' });
  sendSuccess(res, order, 201, 'Order created');
});

/** PUT /api/orders/:id */
export const updateOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { items, ...updateData } = req.body;
  const order = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      ...updateData,
      logs: {
        create: {
          action: 'Cập nhật thông tin đơn hàng',
          createdBy: req.user!.name || req.user!.email,
        },
      },
    },
    include: { items: true },
  });
  emitSync(req, 'order_updated', { orderId: order.id, type: 'updated' });
  sendSuccess(res, order, 200, 'Order updated');
});

/** PUT /api/orders/:id/approve */
export const approveOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const orderId = req.params.id;
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) { sendError(res, 'Order not found', 404); return; }

  // Check inventory for each item (two-tier: ProductRoll first, then ImportBatch fallback)
  const inventoryToReserve: string[] = [];
  const batchDeductions: { batchId: string, quantity: number }[] = [];
  const missingItems: { productName: string, missing: number, unit: string }[] = [];

  for (const item of order.items) {
    // Tier 1: Check individual ProductRoll records
    const availableRolls = await prisma.productRoll.findMany({
      where: {
        productName: item.productName,
        specification: item.specification,
        status: 'trong_kho'
      },
      take: item.quantity,
    });

    if (availableRolls.length >= item.quantity) {
      // Enough rolls available – reserve them
      inventoryToReserve.push(...availableRolls.map(r => r.id));
    } else {
      // Tier 2: Not enough rolls – check ImportBatch stock (tonKho)
      const neededFromBatch = item.quantity - availableRolls.length;

      // Build ImportBatch query – match by subSku or productName
      const batchWhere: any = { tonKho: { gte: neededFromBatch } };
      if (item.subSku) {
        batchWhere.subSku = item.subSku;
      } else {
        batchWhere.productName = item.productName;
      }

      const batch = await prisma.importBatch.findFirst({
        where: batchWhere,
        orderBy: { createdAt: 'desc' },
      });

      if (batch) {
        // ImportBatch has enough stock – reserve available rolls + plan batch deduction
        if (availableRolls.length > 0) {
          inventoryToReserve.push(...availableRolls.map(r => r.id));
        }
        batchDeductions.push({ batchId: batch.id, quantity: neededFromBatch });
      } else {
        // Neither source has enough stock
        missingItems.push({
          productName: item.productName,
          missing: neededFromBatch,
          unit: item.unit || 'cuộn',
        });
      }
    }
  }

  if (missingItems.length > 0) {
    const msg = missingItems.map(m => `${m.productName} (thiếu ${m.missing} ${m.unit})`).join(', ');
    sendError(res, `Không đủ tồn kho: ${msg}. Vui lòng tạo Lệnh sản xuất!`, 400);
    return;
  }

  const updatedOrder = await prisma.$transaction(async (tx) => {
    if (inventoryToReserve.length > 0) {
      await tx.productRoll.updateMany({
        where: { id: { in: inventoryToReserve } },
        data: { status: 'da_giu_cho_don', orderId: order.id }
      });

      const scanHistories = inventoryToReserve.map(id => ({
        rollId: id,
        action: `Được giữ cho đơn hàng ${order.code}`,
        operator: req.user!.name,
      }));
      await tx.rollScanHistory.createMany({ data: scanHistories });
    }

    // Deduct from ImportBatch for items that used batch-level stock
    for (const deduction of batchDeductions) {
      await tx.importBatch.update({
        where: { id: deduction.batchId },
        data: {
          xuatKho: { increment: deduction.quantity },
          tonKho: { decrement: deduction.quantity },
        },
      });
    }

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: 'da_duyet' as any,
        approvedBy: req.user!.uid,
        approvedByName: req.user!.name,
        approvedAt: new Date(),
        logs: {
          create: { action: 'Duyệt đơn hàng và giữ hàng', createdBy: req.user!.name || req.user!.email },
        },
      },
    });
  });

  emitSync(req, 'order_updated', { orderId: order.id, type: 'approved' });
  emitSync(req, 'inventory_updated', { orderId: order.id });
  sendSuccess(res, updatedOrder, 200, 'Order approved and inventory reserved');
});

/** PUT /api/orders/:id/reject */
export const rejectOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { reason } = req.body as { reason?: string };
  const order = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      status: 'tu_choi' as any,
      note: reason,
      logs: {
        create: { action: 'Từ chối đơn hàng', note: reason, createdBy: req.user!.name || req.user!.email },
      },
    },
  });
  sendSuccess(res, order, 200, 'Order rejected');
});

/** PUT /api/orders/:id/cancel — also releases reserved rolls */
export const cancelOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { reason } = req.body as { reason?: string };
  const existing = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!existing) { sendError(res, 'Order not found', 404); return; }

  if (['dang_giao', 'hoan_thanh'].includes(existing.status)) {
    sendError(res, 'Không thể hủy đơn hàng đã xuất kho hoặc hoàn thành', 400);
    return;
  }

  const order = await prisma.$transaction(async (tx) => {
    // Release reserved rolls back to stock
    await tx.productRoll.updateMany({
      where: { orderId: req.params.id },
      data: { status: 'trong_kho' as any, orderId: null },
    });
    return tx.order.update({
      where: { id: req.params.id },
      data: {
        status: 'huy' as any, note: reason,
        logs: { create: { action: 'Hủy đơn hàng', note: reason, createdBy: req.user!.name || req.user!.email } },
      },
    });
  });

  emitSync(req, 'order_updated', { orderId: order.id, type: 'cancelled' });
  emitSync(req, 'inventory_updated', { orderId: order.id });
  sendSuccess(res, order, 200, 'Order cancelled');
});

/** PUT /api/orders/:id/status */
export const updateOrderStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status } = req.body as { status: string };
  const orderId = req.params.id;

  // When shipping (dang_giao), deduct inventory from ImportBatch
  if (status === 'dang_giao') {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) { sendError(res, 'Order not found', 404); return; }

    // Deduct from ImportBatch for each item that has a subSku
    await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        if (!item.subSku) continue;
        // Find the matching ImportBatch by supplier prefix + subSku
        const supplier = item.subSku.split('-')[0] || '';
        const batch = await tx.importBatch.findFirst({
          where: { subSku: item.subSku },
          orderBy: { createdAt: 'desc' },
        });
        if (batch) {
          await tx.importBatch.update({
            where: { id: batch.id },
            data: {
              xuatKho: { increment: item.quantity },
              tonKho: { decrement: item.quantity },
            },
          });
        }
      }
    });
  }

  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: {
      status: status as any,
      logs: {
        create: { action: `Cập nhật trạng thái: ${status}`, createdBy: req.user!.name || req.user!.email },
      },
    },
  });

  // Auto-send invoice via Telegram when delivery starts
  if (status === 'dang_giao') {
    autoSendInvoiceOnShipping(updatedOrder.id, req.user!.name || req.user!.email)
      .catch(err => console.error('[Invoice] Auto-send failed:', err));
  }

  // Send delivery proof photos + thank-you to customer's Telegram when completed
  if (status === 'hoan_thanh') {
    (async () => {
      try {
        const order = await prisma.order.findUnique({
          where: { id: orderId },
          include: { customer: true },
        });
        const chatId = order?.customer?.telegramChatId;
        if (chatId) {
          const proofs = await prisma.deliveryProof.findMany({ where: { orderId } });
          if (proofs.length > 0) {
            await sendDeliveryProofNotification(
              chatId,
              order.code,
              order.customerName,
              proofs.map(p => ({ fileType: p.fileType, fileUrl: p.fileUrl }))
            );
          }
        }
      } catch (err) { console.error('[Telegram] Delivery proof notification failed:', err); }
    })();
  }

  emitSync(req, 'order_updated', { orderId: updatedOrder.id, type: 'status_change', status });
  if (status === 'dang_giao') emitSync(req, 'inventory_updated', { orderId: updatedOrder.id });
  sendSuccess(res, updatedOrder, 200, 'Status updated');
});

/** DELETE /api/orders/:id */
export const deleteOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  await prisma.order.delete({ where: { id: req.params.id } });
  sendSuccess(res, null, 200, 'Order deleted');
});

/** GET /api/orders/:id/items */
export const getOrderItems = asyncHandler(async (req: AuthRequest, res: Response) => {
  const items = await prisma.orderItem.findMany({ where: { orderId: req.params.id } });
  sendSuccess(res, items);
});

/** GET /api/orders/:id/logs */
export const getOrderLogs = asyncHandler(async (req: AuthRequest, res: Response) => {
  const logs = await prisma.orderLog.findMany({
    where: { orderId: req.params.id },
    orderBy: { createdAt: 'desc' },
  });
  sendSuccess(res, logs);
});

/** PUT /api/orders/:id/payment-status — Update payment status */
export const updatePaymentStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { paymentStatus } = req.body;
  const orderId = req.params.id;

  if (!['chua_thanh_toan', 'da_thanh_toan'].includes(paymentStatus)) {
    sendError(res, 'Trạng thái thanh toán không hợp lệ', 400);
    return;
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) { sendError(res, 'Đơn hàng không tồn tại', 404); return; }

  const isPaying = paymentStatus === 'da_thanh_toan' && order.paymentStatus !== 'da_thanh_toan';
  const isUnpaying = paymentStatus === 'chua_thanh_toan' && order.paymentStatus === 'da_thanh_toan';

  const updatedOrder = await prisma.order.update({
    where: { id: orderId },
    data: {
      paymentStatus,
      logs: {
        create: {
          action: isPaying ? 'Xác nhận thanh toán' : 'Hủy thanh toán',
          createdBy: req.user!.name || req.user!.email,
        },
      },
    },
  });

  // Update customer financial stats
  if (order.customerId && order.totalRevenue) {
    if (isPaying) {
      await prisma.customer.update({
        where: { id: order.customerId },
        data: { totalRevenue: { increment: order.totalRevenue } },
      }).catch(() => {});
    } else if (isUnpaying) {
      await prisma.customer.update({
        where: { id: order.customerId },
        data: { totalRevenue: { decrement: order.totalRevenue } },
      }).catch(() => {});
    }
  }

  emitSync(req, 'order_updated', { orderId, type: 'payment_update', paymentStatus });
  sendSuccess(res, updatedOrder, 200, isPaying ? 'Đã xác nhận thanh toán' : 'Đã hủy thanh toán');
});
