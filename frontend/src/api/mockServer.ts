import { ApiClientError } from '@/api/errors';
import {
  INITIAL_CUSTOMERS,
  INITIAL_DEVICES,
  INITIAL_EMPLOYEES,
  INITIAL_REQUESTS,
  type MockCustomer,
  type MockDeviceRecord,
  type MockEmployee,
  type MockRequestRecord,
} from '@/api/mockData';
import { getSessionUser } from '@/api/sessionStore';
import { tr } from '@/i18n/tr';
import { getNowLocalIso, getTodayIsoDate } from '@/lib/format';
import type {
  AssignmentPayload,
  CreateRequestPayload,
  DashboardResponse,
  DeliveryPayload,
  Device,
  DeviceType,
  ExaminationPayload,
  HealthResponse,
  OpenRequestReportItem,
  PendingQuotationReportItem,
  QuotationDecisionPayload,
  QuotationPayload,
  RepairCompletionPayload,
  RequestDetail,
  RequestsQueryParams,
  RequestsReportParams,
  RequestsReportResponse,
  RequestStatus,
  RequestSummary,
  TechnicianSummary,
  TimelineStep,
  TrackRequestPayload,
  TrackResponse,
  User,
  UserRole,
} from '@/types/api';

const ALL_STATUSES_ORDERED: RequestStatus[] = [
  'NEW',
  'ASSIGNED',
  'UNDER_INSPECTION',
  'QUOTED',
  'APPROVED',
  'IN_REPAIR',
  'REPAIRED',
  'DELIVERED',
  'CLOSED',
];

const NORMAL_FLOW: RequestStatus[] = [
  'NEW',
  'ASSIGNED',
  'UNDER_INSPECTION',
  'QUOTED',
  'APPROVED',
  'IN_REPAIR',
  'REPAIRED',
  'DELIVERED',
];

const REJECTED_FLOW: RequestStatus[] = [
  'NEW',
  'ASSIGNED',
  'UNDER_INSPECTION',
  'QUOTED',
  'CLOSED',
];

const CLOSED_STATUSES = new Set<RequestStatus>(['DELIVERED', 'CLOSED']);

let employees: MockEmployee[] = [];
let customers: MockCustomer[] = [];
let devices: MockDeviceRecord[] = [];
let requests: MockRequestRecord[] = [];
let nextDeviceId = 100;
let nextRequestId = 13;
let nextQuotationId = 20;
let nextRepairId = 20;
let nextDeliveryId = 20;

export function resetMockStore(): void {
  employees = INITIAL_EMPLOYEES.map((e) => ({ ...e }));
  customers = INITIAL_CUSTOMERS.map((c) => ({ ...c }));
  devices = INITIAL_DEVICES.map((d) => ({ ...d }));
  requests = INITIAL_REQUESTS.map((r) => ({
    ...r,
    quotation: r.quotation ? { ...r.quotation } : null,
    repair: r.repair ? { ...r.repair } : null,
    delivery: r.delivery
      ? { ...r.delivery, deliveredBy: { ...r.delivery.deliveredBy } }
      : null,
  }));
  nextDeviceId = 13;
  nextRequestId = 13;
  nextQuotationId = 9;
  nextRepairId = 5;
  nextDeliveryId = 3;
}

resetMockStore();

async function delay(): Promise<void> {
  if (import.meta.env.MODE === 'test') return;
  await new Promise((resolve) => setTimeout(resolve, 160));
}

function requireAuth(allowedRoles?: UserRole[]): User {
  const user = getSessionUser();
  if (!user) {
    throw new ApiClientError(
      { code: 'UNAUTHENTICATED', message: 'Devam etmek için oturum açmalısınız.', fields: null },
      401
    );
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new ApiClientError(
      { code: 'FORBIDDEN', message: 'Bu işlem için yetkiniz bulunmuyor.', fields: null },
      403
    );
  }
  return user;
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length === 12) {
    return digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return digits.slice(1);
  }
  return digits;
}

function contactMatches(customer: MockCustomer, input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  if (trimmed.includes('@')) {
    return customer.email !== null && customer.email.toLowerCase() === trimmed.toLowerCase();
  }
  const normalizedInput = normalizePhone(trimmed);
  const normalizedStored = normalizePhone(customer.phone);
  return normalizedInput.length >= 10 && normalizedInput === normalizedStored;
}

function buildTimeline(record: MockRequestRecord): TimelineStep[] {
  const isClosed = record.status === 'CLOSED';
  const flow = isClosed ? REJECTED_FLOW : NORMAL_FLOW;
  const currentIdx = flow.indexOf(record.status);

  const timestampMap: Partial<Record<RequestStatus, string | null>> = {
    NEW: record.createdAt,
    ASSIGNED: record.assignedAt,
    UNDER_INSPECTION: record.examinedAt,
    QUOTED: record.quotation?.createdAt ?? null,
    APPROVED: record.quotation?.decision === 'ACCEPTED' ? record.quotation.decidedAt : null,
    IN_REPAIR: record.repair?.startedAt ?? null,
    REPAIRED: record.repair?.completedAt ?? null,
    DELIVERED: record.delivery?.deliveredAt ?? null,
    CLOSED: record.quotation?.decision === 'REJECTED' ? record.quotation.decidedAt : null,
  };

  return flow.map((stepStatus, idx) => {
    const state =
      idx < currentIdx ? 'DONE' : idx === currentIdx ? 'CURRENT' : 'UPCOMING';
    return {
      status: stepStatus,
      label: tr.statuses[stepStatus],
      state,
      at: state === 'UPCOMING' ? null : (timestampMap[stepStatus] ?? null),
    };
  });
}

function toSummary(record: MockRequestRecord): RequestSummary {
  const customer = customers.find((c) => c.id === record.customerId)!;
  const device = devices.find((d) => d.id === record.deviceId)!;
  const tech = record.technicianId
    ? employees.find((e) => e.id === record.technicianId) ?? null
    : null;

  return {
    id: record.id,
    requestNo: record.requestNo,
    status: record.status,
    statusLabel: tr.statuses[record.status],
    createdAt: record.createdAt,
    faultDescription: record.faultDescription,
    customer: { id: customer.id, fullName: customer.fullName },
    device: {
      id: device.id,
      deviceType: device.deviceType,
      brand: device.brand,
      model: device.model,
      serialNumber: device.serialNumber,
    },
    technician: tech ? { id: tech.id, fullName: tech.fullName } : null,
    quotationTotal: record.quotation ? record.quotation.totalAmount : null,
    quotationDecision: record.quotation ? record.quotation.decision : null,
  };
}

function toDetail(record: MockRequestRecord): RequestDetail {
  const customer = customers.find((c) => c.id === record.customerId)!;
  const device = devices.find((d) => d.id === record.deviceId)!;
  const tech = record.technicianId
    ? employees.find((e) => e.id === record.technicianId) ?? null
    : null;
  const assignedBy = record.assignedById
    ? employees.find((e) => e.id === record.assignedById) ?? null
    : null;

  return {
    id: record.id,
    requestNo: record.requestNo,
    status: record.status,
    statusLabel: tr.statuses[record.status],
    createdAt: record.createdAt,
    faultDescription: record.faultDescription,
    customer: {
      id: customer.id,
      fullName: customer.fullName,
      phone: customer.phone,
      email: customer.email,
    },
    device: {
      id: device.id,
      deviceType: device.deviceType,
      brand: device.brand,
      model: device.model,
      serialNumber: device.serialNumber,
    },
    technician: tech ? { id: tech.id, fullName: tech.fullName } : null,
    assignedBy: assignedBy ? { id: assignedBy.id, fullName: assignedBy.fullName } : null,
    assignedAt: record.assignedAt,
    diagnosis: record.diagnosis,
    examinedAt: record.examinedAt,
    quotation: record.quotation ? { ...record.quotation } : null,
    repair: record.repair ? { ...record.repair } : null,
    delivery: record.delivery
      ? { ...record.delivery, deliveredBy: { ...record.delivery.deliveredBy } }
      : null,
    timeline: buildTimeline(record),
  };
}

function findRequestOrThrow(id: number): MockRequestRecord {
  const found = requests.find((r) => r.id === id);
  if (!found) {
    throw new ApiClientError(
      { code: 'NOT_FOUND', message: 'Servis talebi bulunamadı.', fields: null },
      404
    );
  }
  return found;
}

function countTechnicianOpenRequests(techId: number): number {
  return requests.filter(
    (r) => r.technicianId === techId && !CLOSED_STATUSES.has(r.status)
  ).length;
}

export const mockApi = {
  async getHealth(): Promise<HealthResponse> {
    await delay();
    return { status: 'UP', database: 'UP' };
  },

  async getUsers(role: UserRole): Promise<User[]> {
    await delay();
    if (role === 'CUSTOMER') {
      return [...customers]
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'))
        .map((c) => ({ id: c.id, fullName: c.fullName, role: 'CUSTOMER' as const }));
    }
    return employees
      .filter((e) => e.role === role)
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'))
      .map((e) => ({ id: e.id, fullName: e.fullName, role: e.role }));
  },

  async trackRequest(payload: TrackRequestPayload): Promise<TrackResponse> {
    await delay();
    const targetNo = payload.requestNo.trim().toUpperCase();
    const record = requests.find((r) => r.requestNo.toUpperCase() === targetNo);
    if (!record) {
      throw new ApiClientError(
        {
          code: 'NOT_FOUND',
          message: 'Talep numarası veya iletişim bilgisi hatalı.',
          fields: null,
        },
        404
      );
    }
    const customer = customers.find((c) => c.id === record.customerId)!;
    if (!contactMatches(customer, payload.contact)) {
      throw new ApiClientError(
        {
          code: 'NOT_FOUND',
          message: 'Talep numarası veya iletişim bilgisi hatalı.',
          fields: null,
        },
        404
      );
    }
    const device = devices.find((d) => d.id === record.deviceId)!;
    return {
      requestNo: record.requestNo,
      status: record.status,
      statusLabel: tr.statuses[record.status],
      createdAt: record.createdAt,
      device: {
        deviceType: device.deviceType,
        brand: device.brand,
        model: device.model,
      },
      timeline: buildTimeline(record),
    };
  },

  async getDevices(): Promise<Device[]> {
    await delay();
    const user = requireAuth(['CUSTOMER']);
    return devices
      .filter((d) => d.customerId === user.id)
      .map(({ customerId: _cid, ...rest }) => ({ ...rest }));
  },

  async createRequest(payload: CreateRequestPayload): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['CUSTOMER']);
    const faultDescription = payload.faultDescription?.trim();
    if (!faultDescription) {
      throw new ApiClientError(
        {
          code: 'VALIDATION',
          message: 'Gönderilen bilgiler geçersiz.',
          fields: { faultDescription: tr.validation.faultRequired },
        },
        400
      );
    }

    let deviceId: number;
    if ('deviceId' in payload) {
      const existing = devices.find((d) => d.id === payload.deviceId);
      if (!existing) {
        throw new ApiClientError(
          { code: 'NOT_FOUND', message: 'Seçilen cihaz bulunamadı.', fields: null },
          404
        );
      }
      if (existing.customerId !== user.id) {
        throw new ApiClientError(
          { code: 'FORBIDDEN', message: 'Bu cihaz başka bir müşteriye ait.', fields: null },
          403
        );
      }
      deviceId = existing.id;
    } else {
      const serial = payload.device.serialNumber.trim();
      const duplicate = devices.find(
        (d) => d.serialNumber.toLowerCase() === serial.toLowerCase()
      );
      if (duplicate) {
        throw new ApiClientError(
          {
            code: 'FR-01',
            message: 'Bu seri numarası sistemde başka bir cihazda zaten kayıtlı.',
            fields: null,
          },
          409
        );
      }
      const createdDevice: MockDeviceRecord = {
        id: nextDeviceId++,
        customerId: user.id,
        deviceType: payload.device.deviceType,
        brand: payload.device.brand.trim(),
        model: payload.device.model.trim(),
        serialNumber: serial,
      };
      devices.push(createdDevice);
      deviceId = createdDevice.id;
    }

    const id = nextRequestId++;
    const record: MockRequestRecord = {
      id,
      requestNo: `SR-${String(id).padStart(5, '0')}`,
      status: 'NEW',
      createdAt: getNowLocalIso(),
      faultDescription,
      customerId: user.id,
      deviceId,
      technicianId: null,
      assignedById: null,
      assignedAt: null,
      diagnosis: null,
      examinedAt: null,
      quotation: null,
      repair: null,
      delivery: null,
    };
    requests.push(record);
    return toDetail(record);
  },

  async getRequests(params?: RequestsQueryParams): Promise<RequestSummary[]> {
    await delay();
    const user = requireAuth(['CUSTOMER', 'SERVICE_EMPLOYEE', 'TECHNICIAN']);
    let filtered = [...requests];

    if (user.role === 'CUSTOMER') {
      filtered = filtered.filter((r) => r.customerId === user.id);
    } else if (user.role === 'TECHNICIAN') {
      filtered = filtered.filter((r) => r.technicianId === user.id);
    }

    if (params?.status && params.status.length > 0) {
      const statusSet = new Set(params.status);
      filtered = filtered.filter((r) => statusSet.has(r.status));
    }

    const sortDir = params?.sort ?? 'newest';
    filtered.sort((a, b) =>
      sortDir === 'oldest'
        ? a.createdAt.localeCompare(b.createdAt)
        : b.createdAt.localeCompare(a.createdAt)
    );

    return filtered.map(toSummary);
  },

  async getRequestDetail(id: number): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['CUSTOMER', 'SERVICE_EMPLOYEE', 'TECHNICIAN']);
    const record = findRequestOrThrow(id);
    if (user.role === 'CUSTOMER' && record.customerId !== user.id) {
      throw new ApiClientError(
        { code: 'FORBIDDEN', message: 'Bu servis talebini görüntüleme yetkiniz yok.', fields: null },
        403
      );
    }
    return toDetail(record);
  },

  async getTechnicians(): Promise<TechnicianSummary[]> {
    await delay();
    requireAuth(['SERVICE_EMPLOYEE', 'TECHNICIAN']);
    return employees
      .filter((e) => e.role === 'TECHNICIAN')
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'))
      .map((e) => ({
        id: e.id,
        fullName: e.fullName,
        email: e.email,
        openRequestCount: countTechnicianOpenRequests(e.id),
      }));
  },

  async assignTechnician(id: number, payload: AssignmentPayload): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['SERVICE_EMPLOYEE']);
    const record = findRequestOrThrow(id);

    if (record.status !== 'NEW') {
      throw new ApiClientError(
        { code: 'FR-02', message: 'Yalnızca Yeni durumundaki taleplere teknisyen atanabilir.', fields: null },
        409
      );
    }

    const employee = employees.find((e) => e.id === payload.technicianId);
    if (!employee) {
      throw new ApiClientError(
        { code: 'NOT_FOUND', message: 'Seçilen çalışan bulunamadı.', fields: null },
        404
      );
    }
    if (employee.role !== 'TECHNICIAN') {
      throw new ApiClientError(
        { code: 'BR-04', message: 'Yalnızca Teknisyen rolündeki çalışanlar atanabilir.', fields: null },
        422
      );
    }

    record.technicianId = employee.id;
    record.assignedById = user.id;
    record.assignedAt = getNowLocalIso();
    record.status = 'ASSIGNED';

    return toDetail(record);
  },

  async recordExamination(id: number, payload: ExaminationPayload): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['TECHNICIAN']);
    const record = findRequestOrThrow(id);

    if (record.technicianId !== user.id || record.status !== 'ASSIGNED') {
      throw new ApiClientError(
        {
          code: 'FR-03',
          message: 'Teşhis yalnızca size atanmış ve Teknisyene Atandı durumundaki taleplere girilebilir.',
          fields: null,
        },
        409
      );
    }

    const diagnosis = payload.diagnosis?.trim();
    if (!diagnosis) {
      throw new ApiClientError(
        {
          code: 'VALIDATION',
          message: 'Gönderilen bilgiler geçersiz.',
          fields: { diagnosis: tr.validation.diagnosisRequired },
        },
        400
      );
    }

    record.diagnosis = diagnosis;
    record.examinedAt = getNowLocalIso();
    record.status = 'UNDER_INSPECTION';

    return toDetail(record);
  },

  async createQuotation(id: number, payload: QuotationPayload): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['TECHNICIAN']);
    const record = findRequestOrThrow(id);

    if (record.technicianId !== user.id) {
      throw new ApiClientError(
        { code: 'BR-04', message: 'Yalnızca talebe atanan teknisyen teklif hazırlayabilir.', fields: null },
        422
      );
    }
    if (record.quotation) {
      throw new ApiClientError(
        { code: 'BR-03', message: 'Bu talep için zaten bir teklif oluşturulmuş.', fields: null },
        409
      );
    }
    if (record.status !== 'UNDER_INSPECTION') {
      throw new ApiClientError(
        { code: 'FR-04', message: 'Teklif yalnızca İnceleniyor durumundaki taleplere verilebilir.', fields: null },
        409
      );
    }

    const total = Number((payload.labourCost + payload.partsCost).toFixed(2));
    if (
      payload.labourCost < 0 ||
      payload.partsCost < 0 ||
      total <= 0 ||
      !Number.isInteger(payload.estimatedDays) ||
      payload.estimatedDays < 1 ||
      payload.validUntil < getTodayIsoDate()
    ) {
      throw new ApiClientError(
        {
          code: 'FR-04',
          message: 'Ücretler negatif olamaz, toplam 0’dan büyük olmalı, süre en az 1 gün ve geçerlilik tarihi bugünden eski olmamalıdır.',
          fields: null,
        },
        422
      );
    }

    record.quotation = {
      id: nextQuotationId++,
      labourCost: Number(payload.labourCost.toFixed(2)),
      partsCost: Number(payload.partsCost.toFixed(2)),
      totalAmount: total,
      estimatedDays: payload.estimatedDays,
      validUntil: payload.validUntil,
      decision: 'PENDING',
      createdAt: getNowLocalIso(),
      decidedAt: null,
    };
    record.status = 'QUOTED';

    return toDetail(record);
  },

  async decideQuotation(id: number, payload: QuotationDecisionPayload): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['CUSTOMER']);
    const record = findRequestOrThrow(id);

    if (record.customerId !== user.id) {
      throw new ApiClientError(
        { code: 'FORBIDDEN', message: 'Yalnızca kendi taleplerinizin teklifini yanıtlayabilirsiniz.', fields: null },
        403
      );
    }
    if (!record.quotation) {
      throw new ApiClientError(
        { code: 'FR-05', message: 'Bu talep için henüz bir teklif hazırlanmamış.', fields: null },
        409
      );
    }
    if (record.quotation.decision !== 'PENDING') {
      throw new ApiClientError(
        { code: 'BR-05', message: 'Bu teklif için daha önce karar verilmiş; karar değiştirilemez.', fields: null },
        409
      );
    }

    record.quotation.decision = payload.decision;
    record.quotation.decidedAt = getNowLocalIso();
    record.status = payload.decision === 'ACCEPTED' ? 'APPROVED' : 'CLOSED';

    return toDetail(record);
  },

  async startRepair(id: number): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['TECHNICIAN']);
    const record = findRequestOrThrow(id);

    if (record.technicianId !== user.id) {
      throw new ApiClientError(
        { code: 'BR-04', message: 'Onarımı yalnızca atanan teknisyen başlatabilir.', fields: null },
        422
      );
    }
    if (record.repair) {
      throw new ApiClientError(
        { code: 'BR-03', message: 'Bu talep için onarım zaten başlatılmış.', fields: null },
        409
      );
    }
    if (!record.quotation || record.quotation.decision !== 'ACCEPTED' || record.status !== 'APPROVED') {
      throw new ApiClientError(
        { code: 'BR-01', message: 'Müşteri teklifi kabul etmeden onarım başlatılamaz.', fields: null },
        409
      );
    }

    record.repair = {
      id: nextRepairId++,
      startedAt: getNowLocalIso(),
      completedAt: null,
      workPerformed: null,
    };
    record.status = 'IN_REPAIR';

    return toDetail(record);
  },

  async completeRepair(id: number, payload: RepairCompletionPayload): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['TECHNICIAN']);
    const record = findRequestOrThrow(id);

    if (record.technicianId !== user.id) {
      throw new ApiClientError(
        { code: 'FORBIDDEN', message: 'Bu talebin onarımını yalnızca atanan teknisyen tamamlayabilir.', fields: null },
        403
      );
    }
    if (!record.repair || record.repair.completedAt !== null || record.status !== 'IN_REPAIR') {
      throw new ApiClientError(
        { code: 'FR-06', message: 'Onarım başlatılmamış veya zaten tamamlanmış.', fields: null },
        409
      );
    }

    const work = payload.workPerformed?.trim();
    if (!work) {
      throw new ApiClientError(
        {
          code: 'VALIDATION',
          message: 'Gönderilen bilgiler geçersiz.',
          fields: { workPerformed: tr.validation.workPerformedRequired },
        },
        400
      );
    }

    record.repair.completedAt = getNowLocalIso();
    record.repair.workPerformed = work;
    record.status = 'REPAIRED';

    return toDetail(record);
  },

  async deliverDevice(id: number, payload: DeliveryPayload): Promise<RequestDetail> {
    await delay();
    const user = requireAuth(['SERVICE_EMPLOYEE']);
    const record = findRequestOrThrow(id);

    if (record.status !== 'REPAIRED') {
      throw new ApiClientError(
        { code: 'BR-06', message: 'Onarım tamamlanmadan cihaz teslim edilemez.', fields: null },
        409
      );
    }

    const receivedBy = payload.receivedByName?.trim();
    if (!receivedBy) {
      throw new ApiClientError(
        {
          code: 'VALIDATION',
          message: 'Gönderilen bilgiler geçersiz.',
          fields: { receivedByName: tr.validation.receivedByRequired },
        },
        400
      );
    }

    record.delivery = {
      id: nextDeliveryId++,
      deliveredAt: getNowLocalIso(),
      receivedByName: receivedBy,
      deliveredBy: { id: user.id, fullName: user.fullName },
    };
    record.status = 'DELIVERED';

    return toDetail(record);
  },

  async getOpenRequestsReport(technicianId: number): Promise<OpenRequestReportItem[]> {
    await delay();
    requireAuth(['SERVICE_EMPLOYEE', 'TECHNICIAN']);
    const tech = employees.find((e) => e.id === technicianId && e.role === 'TECHNICIAN');
    if (!tech) {
      throw new ApiClientError(
        { code: 'NOT_FOUND', message: 'Teknisyen bulunamadı.', fields: null },
        404
      );
    }

    return requests
      .filter((r) => r.technicianId === technicianId && !CLOSED_STATUSES.has(r.status))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((r) => {
        const customer = customers.find((c) => c.id === r.customerId)!;
        const device = devices.find((d) => d.id === r.deviceId)!;
        return {
          requestId: r.id,
          requestNo: r.requestNo,
          status: r.status,
          statusLabel: tr.statuses[r.status],
          createdAt: r.createdAt,
          customerName: customer.fullName,
          device: {
            deviceType: device.deviceType,
            brand: device.brand,
            model: device.model,
          },
          totalAmount: r.quotation ? r.quotation.totalAmount : null,
          quotationDate: r.quotation ? r.quotation.createdAt : null,
        };
      });
  },

  async getPendingQuotationsReport(): Promise<PendingQuotationReportItem[]> {
    await delay();
    requireAuth(['SERVICE_EMPLOYEE', 'TECHNICIAN']);

    return requests
      .filter((r) => r.quotation && r.quotation.decision === 'PENDING')
      .sort((a, b) => a.quotation!.createdAt.localeCompare(b.quotation!.createdAt))
      .map((r) => {
        const customer = customers.find((c) => c.id === r.customerId)!;
        const device = devices.find((d) => d.id === r.deviceId)!;
        const tech = employees.find((e) => e.id === r.technicianId)!;
        const q = r.quotation!;
        return {
          quotationId: q.id,
          requestId: r.id,
          requestNo: r.requestNo,
          customerName: customer.fullName,
          device: {
            deviceType: device.deviceType,
            brand: device.brand,
            model: device.model,
          },
          technicianName: tech.fullName,
          labourCost: q.labourCost,
          partsCost: q.partsCost,
          totalAmount: q.totalAmount,
          estimatedDays: q.estimatedDays,
          validUntil: q.validUntil,
          quotationDate: q.createdAt,
        };
      });
  },

  async getRequestsReport(params?: RequestsReportParams): Promise<RequestsReportResponse> {
    await delay();
    requireAuth(['SERVICE_EMPLOYEE', 'TECHNICIAN']);

    const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
    const validDeviceTypes = new Set<DeviceType>([
      'PHONE',
      'LAPTOP',
      'TABLET',
      'DESKTOP',
      'TV',
      'APPLIANCE',
      'OTHER',
    ]);
    const validStatuses = new Set<RequestStatus>(ALL_STATUSES_ORDERED);
    const fields: Record<string, string> = {};

    if (params?.from && !isoDateRegex.test(params.from)) {
      fields.from = 'Başlangıç tarihi geçerli bir tarih olmalıdır (YYYY-AA-GG).';
    }
    if (params?.to && !isoDateRegex.test(params.to)) {
      fields.to = 'Bitiş tarihi geçerli bir tarih olmalıdır (YYYY-AA-GG).';
    }
    if (
      params?.from &&
      params?.to &&
      isoDateRegex.test(params.from) &&
      isoDateRegex.test(params.to) &&
      params.to < params.from
    ) {
      fields.to = 'Bitiş tarihi başlangıç tarihinden önce olamaz.';
    }
    if (params?.status?.some((s) => !validStatuses.has(s))) {
      fields.status = 'Geçersiz talep durumu seçildi.';
    }
    if (params?.deviceType && !validDeviceTypes.has(params.deviceType)) {
      fields.deviceType = 'Geçersiz cihaz türü seçildi.';
    }

    if (Object.keys(fields).length > 0) {
      throw new ApiClientError(
        {
          code: 'VALIDATION',
          message: 'Gönderilen bilgiler geçersiz.',
          fields,
        },
        400
      );
    }

    const filtered = requests
      .filter((r) => {
        const createdDate = r.createdAt.slice(0, 10);
        if (params?.from && createdDate < params.from) return false;
        if (params?.to && createdDate > params.to) return false;
        if (params?.status && params.status.length > 0 && !params.status.includes(r.status)) {
          return false;
        }
        if (params?.deviceType) {
          const dev = devices.find((d) => d.id === r.deviceId);
          if (!dev || dev.deviceType !== params.deviceType) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toSummary);

    return {
      count: filtered.length,
      items: filtered,
    };
  },

  async getDashboard(): Promise<DashboardResponse> {
    await delay();
    requireAuth(['SERVICE_EMPLOYEE', 'TECHNICIAN']);

    const statusMap = new Map<RequestStatus, number>();
    for (const s of ALL_STATUSES_ORDERED) {
      statusMap.set(s, 0);
    }
    for (const r of requests) {
      statusMap.set(r.status, (statusMap.get(r.status) ?? 0) + 1);
    }

    const statusCounts = ALL_STATUSES_ORDERED.map((status) => ({
      status,
      label: tr.statuses[status],
      count: statusMap.get(status) ?? 0,
    }));

    const last7Days: Array<{ date: string; count: number }> = [];
    const today = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
      const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const count = requests.filter((r) => r.createdAt.startsWith(isoDate)).length;
      last7Days.push({ date: isoDate, count });
    }

    const technicianWorkload = employees
      .filter((e) => e.role === 'TECHNICIAN')
      .map((e) => ({
        technicianId: e.id,
        fullName: e.fullName,
        openRequestCount: countTechnicianOpenRequests(e.id),
      }))
      .sort(
        (a, b) =>
          b.openRequestCount - a.openRequestCount ||
          a.fullName.localeCompare(b.fullName, 'tr')
      );

    return {
      totals: {
        totalRequests: requests.length,
        openRequests: requests.filter((r) => !CLOSED_STATUSES.has(r.status)).length,
        awaitingAssignment: statusMap.get('NEW') ?? 0,
        pendingQuotations: requests.filter(
          (r) => r.quotation && r.quotation.decision === 'PENDING'
        ).length,
        awaitingDelivery: statusMap.get('REPAIRED') ?? 0,
      },
      statusCounts,
      last7Days,
      technicianWorkload,
    };
  },
};
