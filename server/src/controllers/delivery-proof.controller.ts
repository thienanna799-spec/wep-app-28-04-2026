/**
 * Delivery Proof Controller
 * Upload/manage photos & videos as proof of delivery.
 * Required before marking an order as "complete".
 */
import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';

/** GET /api/orders/:id/delivery-proofs — List all proofs for an order */
export const getDeliveryProofs = asyncHandler(async (req: AuthRequest, res: Response) => {
  const proofs = await prisma.deliveryProof.findMany({
    where: { orderId: req.params.id },
    orderBy: { createdAt: 'desc' },
  });
  sendSuccess(res, proofs);
});

/** POST /api/orders/:id/delivery-proofs — Upload proof (base64) */
export const uploadDeliveryProof = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { fileType, fileName, fileUrl, note } = req.body;

  if (!fileType || !fileName || !fileUrl) {
    sendError(res, 'Thiếu thông tin file. Cần fileType, fileName, fileUrl.', 400);
    return;
  }

  if (!['image', 'video'].includes(fileType)) {
    sendError(res, 'fileType phải là "image" hoặc "video"', 400);
    return;
  }

  const proof = await prisma.deliveryProof.create({
    data: {
      orderId: req.params.id,
      fileType,
      fileName,
      fileUrl,
      note: note || null,
      uploadedBy: req.user!.name || req.user!.email,
    },
  });

  sendSuccess(res, proof, 201, 'Upload chứng từ thành công');
});

/** DELETE /api/orders/:id/delivery-proofs/:proofId — Delete a proof */
export const deleteDeliveryProof = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { proofId } = req.params;
  
  const proof = await prisma.deliveryProof.findUnique({ where: { id: proofId } });
  if (!proof) { sendError(res, 'Chứng từ không tồn tại', 404); return; }
  if (proof.orderId !== req.params.id) { sendError(res, 'Chứng từ không thuộc đơn hàng này', 400); return; }

  await prisma.deliveryProof.delete({ where: { id: proofId } });
  sendSuccess(res, null, 200, 'Đã xóa chứng từ');
});

/** GET /api/orders/:id/delivery-proofs/check — Check if proofs exist (for validation) */
export const checkDeliveryProofs = asyncHandler(async (req: AuthRequest, res: Response) => {
  const count = await prisma.deliveryProof.count({
    where: { orderId: req.params.id },
  });
  sendSuccess(res, { hasProofs: count > 0, count });
});
