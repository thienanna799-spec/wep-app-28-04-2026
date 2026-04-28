import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';

/** GET /api/drivers */
export const getDrivers = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const drivers = await prisma.driver.findMany({ orderBy: { code: 'asc' } });
  sendSuccess(res, drivers);
});

/** GET /api/drivers/:id */
export const getDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  const driver = await prisma.driver.findUnique({ where: { id: req.params.id } });
  if (!driver) { sendError(res, 'Driver not found', 404); return; }
  sendSuccess(res, driver);
});

/** POST /api/drivers */
export const createDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  const driver = await prisma.driver.create({
    data: {
      ...req.body,
      code: req.body.code || `DRV-${Date.now().toString().slice(-6)}`,
    },
  });
  sendSuccess(res, driver, 201, 'Driver created');
});

/** PUT /api/drivers/:id */
export const updateDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  const driver = await prisma.driver.update({
    where: { id: req.params.id },
    data: req.body,
  });
  sendSuccess(res, driver, 200, 'Driver updated');
});

/** DELETE /api/drivers/:id */
export const deleteDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  await prisma.driver.delete({ where: { id: req.params.id } });
  sendSuccess(res, null, 200, 'Driver deleted');
});

/** PUT /api/drivers/:id/location */
export const updateDriverLocation = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { lat, lng } = req.body as { lat: number; lng: number };
  await prisma.gpsLog.create({
    data: { driverId: req.params.id, lat, lng },
  });
  sendSuccess(res, null, 200, 'Location updated');
});

/** GET /api/drivers/:id/locations */
export const getDriverLocations = asyncHandler(async (req: AuthRequest, res: Response) => {
  const locations = await prisma.gpsLog.findMany({
    where: { driverId: req.params.id },
    orderBy: { timestamp: 'desc' },
    take: 100,
  });
  sendSuccess(res, locations);
});

/** GET /api/drivers/locations (all recent) */
export const getAllLocations = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const locations = await prisma.gpsLog.findMany({
    orderBy: { timestamp: 'desc' },
    take: 100,
  });
  sendSuccess(res, locations);
});

// --- Vehicles ---

/** GET /api/vehicles */
export const getVehicles = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const vehicles = await prisma.vehicle.findMany({ orderBy: { plateNumber: 'asc' } });
  sendSuccess(res, vehicles);
});

/** GET /api/vehicles/:id */
export const getVehicle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: req.params.id } });
  if (!vehicle) { sendError(res, 'Vehicle not found', 404); return; }
  sendSuccess(res, vehicle);
});

/** POST /api/vehicles */
export const createVehicle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const vehicle = await prisma.vehicle.create({ data: req.body });
  sendSuccess(res, vehicle, 201, 'Vehicle created');
});

/** PUT /api/vehicles/:id */
export const updateVehicle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const vehicle = await prisma.vehicle.update({
    where: { id: req.params.id },
    data: req.body,
  });
  sendSuccess(res, vehicle, 200, 'Vehicle updated');
});

/** GET /api/vehicles/:id/maintenances */
export const getVehicleMaintenances = asyncHandler(async (req: AuthRequest, res: Response) => {
  const maintenances = await prisma.vehicleMaintenance.findMany({
    where: { vehicleId: req.params.id },
    orderBy: { date: 'desc' },
  });
  sendSuccess(res, maintenances);
});

/** POST /api/vehicles/:id/maintenances */
export const addVehicleMaintenance = asyncHandler(async (req: AuthRequest, res: Response) => {
  const maint = await prisma.vehicleMaintenance.create({
    data: {
      ...req.body,
      vehicleId: req.params.id,
      date: req.body.date ? new Date(req.body.date) : new Date(),
    },
  });
  sendSuccess(res, maint, 201, 'Maintenance added');
});

// --- Fuel Logs ---

/** GET /api/fuel-logs?driverId= */
export const getFuelLogs = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { driverId } = req.query as { driverId?: string };
  const logs = await prisma.fuelLog.findMany({
    where: driverId ? { driverId } : undefined,
    orderBy: { date: 'desc' },
  });
  sendSuccess(res, logs);
});

/** POST /api/fuel-logs */
export const addFuelLog = asyncHandler(async (req: AuthRequest, res: Response) => {
  const log = await prisma.fuelLog.create({
    data: {
      ...req.body,
      userId: req.user!.uid,
      date: req.body.date ? new Date(req.body.date) : new Date(),
    },
  });
  sendSuccess(res, log, 201, 'Fuel log added');
});
