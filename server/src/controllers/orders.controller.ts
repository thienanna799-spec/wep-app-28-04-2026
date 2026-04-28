import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import { autoSendInvoiceOnShipping } from './invoice.controller.js';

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
  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { items: true },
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
    'code', 'customerId', 'customerName', 'customerPhone', 'customerEmail',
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
  const validItemFields = ['productName', 'specification', 'quantity', 'unit', 'unitPrice', 'note'];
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
          createdBy: req.user!.uid,
        },
      },
    },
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
          createdBy: req.user!.uid,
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

  // Check inventory for each item
  const inventoryToReserve: string[] = [];
  const missingItems: { productName: string, missing: number }[] = [];

  for (const item of order.items) {
    const availableRolls = await prisma.productRoll.findMany({
      where: {
        productName: item.productName,
        specification: item.specification,
        status: 'trong_kho'
      },
      take: item.quantity,
    });

    if (availableRolls.length < item.quantity) {
      missingItems.push({
        productName: item.productName,
        missing: item.quantity - availableRolls.length
      });
    } else {
      inventoryToReserve.push(...availableRolls.map(r => r.id));
    }
  }

  if (missingItems.length > 0) {
    const msg = missingItems.map(m => `${m.productName} (thiếu ${m.missing} cuộn)`).join(', ');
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

    return tx.order.update({
      where: { id: order.id },
      data: {
        status: 'da_duyet' as any,
        approvedBy: req.user!.uid,
        approvedByName: req.user!.name,
        approvedAt: new Date(),
        logs: {
          create: { action: 'Duyệt đơn hàng và giữ hàng', createdBy: req.user!.uid },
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
        create: { action: 'Từ chối đơn hàng', note: reason, createdBy: req.user!.uid },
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
        logs: { create: { action: 'Hủy đơn hàng', note: reason, createdBy: req.user!.uid } },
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
  const order = await prisma.order.update({
    where: { id: req.params.id },
    data: {
      status: status as any,
      logs: {
        create: { action: `Cập nhật trạng thái: ${status}`, createdBy: req.user!.uid },
      },
    },
  });

  // Auto-send invoice via Telegram when delivery starts
  if (status === 'dang_giao') {
    autoSendInvoiceOnShipping(order.id, req.user!.name || req.user!.email)
      .catch(err => console.error('[Invoice] Auto-send failed:', err));
  }

  emitSync(req, 'order_updated', { orderId: order.id, type: 'status_change', status });
  sendSuccess(res, order, 200, 'Status updated');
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
