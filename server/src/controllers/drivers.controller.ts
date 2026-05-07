import { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthRequest } from '../middlewares/auth.middleware.js';

// ── Helper: emit socket event ──────────────────────────────────────────────
function emitSocket(req: AuthRequest, event: string, payload: any) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

/** GET /api/drivers/me — Get current driver profile by JWT uid */
export const getMyDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  let driver = await prisma.driver.findFirst({
    where: { userId: req.user!.uid },
    include: { vehicle: true },
  });
  if (!driver) {
    // Auto-create driver if missing (e.g. user registered before auto-create was added)
    driver = await prisma.driver.create({
      data: {
        userId: req.user!.uid,
        code: `DRV-${Date.now().toString().slice(-6)}`,
        name: req.user!.name || req.user!.email || 'Tài xế',
        phone: '',
        email: req.user!.email || '',
        address: '',
        dob: '',
        idCard: '',
        licenseNo: '',
        licenseType: '',
        licenseExpiry: '',
        joinedDate: new Date().toISOString().split('T')[0],
        status: 'inactive',
      },
      include: { vehicle: true },
    }) as any;
    console.log(`🚗 Auto-created Driver for GET /me: ${req.user!.email}`);
  }
  sendSuccess(res, driver);
});

/** PUT /api/drivers/me — Driver self-update profile from APK */
export const updateMyDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  let existing = await prisma.driver.findFirst({ where: { userId: req.user!.uid } });

  // Auto-create driver if not found
  if (!existing) {
    existing = await prisma.driver.create({
      data: {
        userId: req.user!.uid,
        code: `DRV-${Date.now().toString().slice(-6)}`,
        name: req.user!.name || req.user!.email || 'Tài xế',
        phone: '',
        email: req.user!.email || '',
        address: '',
        dob: '',
        idCard: '',
        licenseNo: '',
        licenseType: '',
        licenseExpiry: '',
        joinedDate: new Date().toISOString().split('T')[0],
        status: 'inactive',
      },
    });
    console.log(`🚗 Auto-created Driver for PUT /me: ${req.user!.email}`);
  }

  // Only allow updating these fields from APK (not code, userId, status)
  const { name, phone, email, address, dob, idCard, licenseNo, licenseType,
    licenseExpiry, notes, avatar, idCardPhoto, idCardPhotoBack, licensePhoto, licensePhotoBack } = req.body;

  const driver = await prisma.driver.update({
    where: { id: existing.id },
    data: {
      ...(name !== undefined && { name }),
      ...(phone !== undefined && { phone }),
      ...(email !== undefined && { email }),
      ...(address !== undefined && { address }),
      ...(dob !== undefined && { dob }),
      ...(idCard !== undefined && { idCard }),
      ...(licenseNo !== undefined && { licenseNo }),
      ...(licenseType !== undefined && { licenseType }),
      ...(licenseExpiry !== undefined && { licenseExpiry }),
      ...(notes !== undefined && { notes }),
      ...(avatar !== undefined && { avatar }),
      ...(idCardPhoto !== undefined && { idCardPhoto }),
      ...(idCardPhotoBack !== undefined && { idCardPhotoBack }),
      ...(licensePhoto !== undefined && { licensePhoto }),
      ...(licensePhotoBack !== undefined && { licensePhotoBack }),
    },
  });

  // Also sync key fields to User table for consistency
  const userSync: any = {};
  if (phone !== undefined) userSync.phone = phone;
  if (name !== undefined) userSync.name = name;
  if (Object.keys(userSync).length > 0) {
    await prisma.user.update({ where: { uid: req.user!.uid }, data: userSync }).catch(() => {});
  }

  // Notify web app
  emitSocket(req, 'user_updated', { type: 'driver_profile_update', driver: { id: driver.id, name: driver.name } });

  sendSuccess(res, driver, 200, 'Driver profile updated');
});

/** POST /api/drivers/me/documents — Upload document photos (front+back) from APK */
export const uploadMyDocuments = asyncHandler(async (req: AuthRequest, res: Response) => {
  let existing = await prisma.driver.findFirst({ where: { userId: req.user!.uid } });
  if (!existing) {
    existing = await prisma.driver.create({
      data: {
        userId: req.user!.uid,
        code: `DRV-${Date.now().toString().slice(-6)}`,
        name: req.user!.name || req.user!.email || 'Tài xế',
        phone: '',
        email: req.user!.email || '',
        address: '', dob: '', idCard: '', licenseNo: '', licenseType: '', licenseExpiry: '',
        joinedDate: new Date().toISOString().split('T')[0],
        status: 'inactive',
      },
    });
  }

  const { idCardPhoto, idCardPhotoBack, licensePhoto, licensePhotoBack } = req.body;
  if (!idCardPhoto && !idCardPhotoBack && !licensePhoto && !licensePhotoBack) {
    sendError(res, 'At least one document photo is required', 400);
    return;
  }

  const data: any = {};
  if (idCardPhoto) data.idCardPhoto = idCardPhoto;
  if (idCardPhotoBack) data.idCardPhotoBack = idCardPhotoBack;
  if (licensePhoto) data.licensePhoto = licensePhoto;
  if (licensePhotoBack) data.licensePhotoBack = licensePhotoBack;

  const driver = await prisma.driver.update({ where: { id: existing.id }, data });

  emitSocket(req, 'user_updated', { type: 'driver_documents_uploaded', driver: { id: driver.id, name: driver.name } });

  sendSuccess(res, {
    id: driver.id,
    cccdFront: !!driver.idCardPhoto, cccdBack: !!driver.idCardPhotoBack,
    gplxFront: !!driver.licensePhoto, gplxBack: !!driver.licensePhotoBack,
  }, 200, 'Documents uploaded');
});

/** GET /api/drivers */
export const getDrivers = asyncHandler(async (_req: AuthRequest, res: Response) => {
  // Build UTC midnight date range for "today" (matches Prisma @db.Date storage)
  const now = new Date();
  const todayStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);

  const drivers = await prisma.driver.findMany({
    orderBy: { code: 'asc' },
    include: {
      vehicle: { select: { id: true, plateNumber: true, type: true } },
      dailyLogs: {
        where: {
          logDate: { gte: todayStart, lt: tomorrowStart },
        },
        select: { plateNumber: true, vehicleId: true, checkInTime: true, status: true },
        take: 1,
        orderBy: { checkInTime: 'desc' },
      },
    },
  });

  // Enrich each driver with `todayPlate` for real-time vehicle display
  // Priority: active daily log > any daily log > static vehicle assignment
  const enriched = drivers.map(d => {
    const todayLog = d.dailyLogs?.[0] || null;
    return {
      ...d,
      todayPlate: todayLog?.plateNumber || null,
      todayVehicleId: todayLog?.vehicleId || null,
      dailyLogs: undefined, // Don't leak raw logs to client
    };
  });

  sendSuccess(res, enriched);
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
  emitSocket(req, 'driver_vehicle_updated', { action: 'driver_created', driverId: driver.id, driverName: driver.name });
  sendSuccess(res, driver, 201, 'Driver created');
});

/** PUT /api/drivers/:id */
export const updateDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  const driver = await prisma.driver.update({
    where: { id: req.params.id },
    data: req.body,
  });
  emitSocket(req, 'driver_vehicle_updated', { action: 'driver_updated', driverId: driver.id, driverName: driver.name });
  sendSuccess(res, driver, 200, 'Driver updated');
});

/** DELETE /api/drivers/:id */
export const deleteDriver = asyncHandler(async (req: AuthRequest, res: Response) => {
  await prisma.driver.delete({ where: { id: req.params.id } });
  emitSocket(req, 'driver_vehicle_updated', { action: 'driver_deleted', driverId: req.params.id });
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
  // Build UTC midnight for "today"
  const now = new Date();
  const todayStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0));
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);

  const vehicles = await prisma.vehicle.findMany({
    orderBy: { plateNumber: 'asc' },
    include: {
      // Get today's active log to show real-time driver usage
      dailyLogs: {
        where: { logDate: { gte: todayStart, lt: tomorrowStart } },
        select: { driverName: true, driverId: true, status: true, checkInTime: true, plateNumber: true },
        take: 1,
        orderBy: { checkInTime: 'desc' },
      },
    },
  });

  // Auto-fix stale "in_use" statuses & enrich with real-time driver info
  const fixPromises: Promise<any>[] = [];
  const enriched = vehicles.map((v) => {
    const todayLog = v.dailyLogs?.[0] || null;
    const isActiveToday = todayLog?.status === 'active';

    // Truth: if no active daily log TODAY → vehicle is available
    let realStatus = v.status;
    if (v.status === 'in_use' && !isActiveToday) {
      // No active session today — stale status, auto-fix DB
      fixPromises.push(
        prisma.vehicle.update({
          where: { id: v.id },
          data: { status: 'available', activeLogId: null },
        }).catch(() => {})
      );
      realStatus = 'available';
    }

    return {
      ...v,
      status: realStatus,
      // Real-time driver info from today's log
      activeDriverName: isActiveToday ? todayLog!.driverName : null,
      activeDriverId: isActiveToday ? todayLog!.driverId : null,
      activeCheckIn: isActiveToday ? todayLog!.checkInTime : null,
      dailyLogs: undefined, // Don't leak raw logs
    };
  });

  if (fixPromises.length > 0) {
    Promise.all(fixPromises).catch(() => {});
  }

  sendSuccess(res, enriched);
});

/** GET /api/vehicles/:id */
export const getVehicle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const vehicle = await prisma.vehicle.findUnique({ where: { id: req.params.id } });
  if (!vehicle) { sendError(res, 'Vehicle not found', 404); return; }
  sendSuccess(res, vehicle);
});

/** POST /api/vehicles */
export const createVehicle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { plateNumber, type, capacity, year, condition, registrationDate, insuranceExpiry, currentMileage, status, notes } = req.body;
  if (!plateNumber) { sendError(res, 'Biển số xe là bắt buộc', 400); return; }
  const vehicle = await prisma.vehicle.create({
    data: {
      plateNumber,
      type: type || 'Xe tải',
      capacity: parseFloat(capacity) || 0,
      year: parseInt(year) || new Date().getFullYear(),
      condition: condition || 'Tốt',
      registrationDate: registrationDate || new Date().toISOString().split('T')[0],
      insuranceExpiry: insuranceExpiry || new Date().toISOString().split('T')[0],
      currentMileage: parseFloat(currentMileage) || 0,
      ...(status && { status }),
      ...(notes && { notes }),
    },
  });
  emitSocket(req, 'driver_vehicle_updated', { action: 'vehicle_created', vehicleId: vehicle.id, plateNumber: vehicle.plateNumber });
  sendSuccess(res, vehicle, 201, 'Vehicle created');
});

/** PUT /api/vehicles/:id */
export const updateVehicle = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { plateNumber, type, capacity, year, condition, registrationDate, insuranceExpiry, currentMileage, status, notes } = req.body;
  const data: any = {};
  if (plateNumber !== undefined) data.plateNumber = plateNumber;
  if (type !== undefined) data.type = type;
  if (capacity !== undefined) data.capacity = parseFloat(capacity) || 0;
  if (year !== undefined) data.year = parseInt(year) || new Date().getFullYear();
  if (condition !== undefined) data.condition = condition;
  if (registrationDate !== undefined) data.registrationDate = registrationDate;
  if (insuranceExpiry !== undefined) data.insuranceExpiry = insuranceExpiry;
  if (currentMileage !== undefined) data.currentMileage = parseFloat(currentMileage) || 0;
  if (status !== undefined) data.status = status;
  if (notes !== undefined) data.notes = notes;

  const vehicle = await prisma.vehicle.update({
    where: { id: req.params.id },
    data,
  });
  emitSocket(req, 'driver_vehicle_updated', { action: 'vehicle_updated', vehicleId: vehicle.id, plateNumber: vehicle.plateNumber });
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
  const { amount, volume, mileage, notes, receiptUrl, date } = req.body;
  let { driverId } = req.body;

  // Auto-detect driverId from JWT if not sent
  if (!driverId) {
    const driver = await prisma.driver.findFirst({ where: { userId: req.user!.uid } });
    if (!driver) {
      sendError(res, 'Không tìm thấy hồ sơ tài xế', 404);
      return;
    }
    driverId = driver.id;
  }

  if (!amount || Number(amount) <= 0) {
    sendError(res, 'Số tiền không hợp lệ', 400);
    return;
  }

  const log = await prisma.fuelLog.create({
    data: {
      driverId,
      userId: req.user!.uid,
      amount: Number(amount),
      volume: volume ? Number(volume) : 0,
      mileage: mileage ? Number(mileage) : 0,
      notes: notes || null,
      receiptUrl: receiptUrl || null,
      date: date ? new Date(date) : new Date(),
    },
  });
  sendSuccess(res, log, 201, 'Fuel log added');
});
