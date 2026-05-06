import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';

/** GET /api/production-orders */
export const getProductionOrders = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const pos = await prisma.productionOrder.findMany({
    include: { 
      materials: true,
      _count: { select: { rolls: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Compute good-rolls count (exclude loi_hong) for each production order
  const poIds = pos.map(po => po.id);
  const goodCounts = await prisma.productRoll.groupBy({
    by: ['productionOrderId'],
    where: {
      productionOrderId: { in: poIds },
      status: { not: 'loi_hong' },
    },
    _count: true,
  });
  const defectCounts = await prisma.productRoll.groupBy({
    by: ['productionOrderId'],
    where: {
      productionOrderId: { in: poIds },
      status: 'loi_hong',
    },
    _count: true,
  });

  const goodMap = new Map(goodCounts.map(g => [g.productionOrderId, g._count]));
  const defectMap = new Map(defectCounts.map(d => [d.productionOrderId, d._count]));

  const result = pos.map(po => ({
    ...po,
    _goodRolls: goodMap.get(po.id) ?? 0,
    _defectRolls: defectMap.get(po.id) ?? 0,
  }));

  sendSuccess(res, result);
});

/** GET /api/production-orders/:id */
export const getProductionOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const po = await prisma.productionOrder.findUnique({
    where: { id: req.params.id },
    include: { materials: true, rolls: true },
  });
  if (!po) { sendError(res, 'Production order not found', 404); return; }
  sendSuccess(res, po);
});

/** POST /api/production-orders */
export const createProductionOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { materials, creatorName, personInChargeName, ...rest } = req.body;

  // Build only fields that exist in the Prisma schema
  const createData: any = {
    code: rest.code || `LSX-${Date.now().toString().slice(-8)}`,
    creatorId: req.user!.uid,
    productionDate: rest.productionDate ? new Date(rest.productionDate) : new Date(),
    requiredQuantity: Number(rest.requiredQuantity) || 0,
    specs: rest.specs || '',
    status: rest.status || 'waiting_material',
    targetRolls: Number(rest.targetRolls) || 0,
    rollLength: Number(rest.rollLength) || 0,
    rollWeight: Number(rest.rollWeight) || 0,
  };

  // Optional fields
  if (rest.productName) createData.productName = rest.productName;
  if (rest.machineArea) createData.machineArea = rest.machineArea;
  if (rest.notes) createData.notes = rest.notes;
  if (rest.deadline) createData.deadline = new Date(rest.deadline);
  if (rest.orderId) createData.orderId = rest.orderId;
  if (rest.consumptionRate) createData.consumptionRate = rest.consumptionRate;
  if (rest.personInChargeId) createData.personInChargeId = rest.personInChargeId;

  // Materials relation
  if (materials?.length) {
    createData.materials = { create: materials };
  }

  const po = await prisma.productionOrder.create({
    data: createData,
    include: { materials: true },
  });
  sendSuccess(res, po, 201, 'Production order created');
});

/** PUT /api/production-orders/:id */
export const updateProductionOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { materials, ...data } = req.body;
  const po = await prisma.productionOrder.update({
    where: { id: req.params.id },
    data: {
      ...data,
      ...(data.productionDate ? { productionDate: new Date(data.productionDate) } : {}),
    },
    include: { materials: true },
  });
  sendSuccess(res, po, 200, 'Production order updated');
});

/** PUT /api/production-orders/:id/status */
export const updateProductionOrderStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status } = req.body as { status: string };
  const data: any = { status };

  // Record completion time when marking as completed, clear it otherwise
  if (status === 'completed') {
    data.completedAt = new Date();
  } else {
    data.completedAt = null;
  }

  const po = await prisma.productionOrder.update({
    where: { id: req.params.id },
    data,
  });

  // When cancelling, reset linked order back to 'da_duyet' so it re-appears in queue
  if (status === 'cancelled' && po.orderId) {
    await prisma.order.update({
      where: { id: po.orderId },
      data: { status: 'da_duyet' },
    }).catch(() => { /* order may not exist or already in correct status */ });
  }

  sendSuccess(res, po, 200, 'Status updated');
});

/** DELETE /api/production-orders/:id */
export const deleteProductionOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  await prisma.productionOrder.delete({ where: { id: req.params.id } });
  sendSuccess(res, null, 200, 'Production order deleted');
});
