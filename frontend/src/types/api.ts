export type UserRole = 'CUSTOMER' | 'SERVICE_EMPLOYEE' | 'TECHNICIAN';

export type RequestStatus =
  | 'NEW'
  | 'ASSIGNED'
  | 'UNDER_INSPECTION'
  | 'QUOTED'
  | 'APPROVED'
  | 'IN_REPAIR'
  | 'REPAIRED'
  | 'DELIVERED'
  | 'CLOSED';

export type QuotationDecision = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export type DeviceType =
  | 'PHONE'
  | 'LAPTOP'
  | 'TABLET'
  | 'DESKTOP'
  | 'TV'
  | 'APPLIANCE'
  | 'OTHER';

export type TimelineState = 'DONE' | 'CURRENT' | 'UPCOMING';

export interface ApiErrorBody {
  code: string;
  message: string;
  fields: Record<string, string> | null;
}

export interface HealthResponse {
  status: 'UP' | 'DOWN';
  database: 'UP' | 'DOWN';
}

export interface User {
  id: number;
  fullName: string;
  role: UserRole;
}

export interface PersonRef {
  id: number;
  fullName: string;
}

export interface CustomerContactRef {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
}

export interface DeviceSummary {
  deviceType: DeviceType;
  brand: string;
  model: string;
}

export interface Device extends DeviceSummary {
  id: number;
  serialNumber: string;
}

export interface NewDevicePayload {
  deviceType: DeviceType;
  brand: string;
  model: string;
  serialNumber: string;
}

export type CreateRequestPayload =
  | { deviceId: number; faultDescription: string }
  | { device: NewDevicePayload; faultDescription: string };

export interface TimelineStep {
  status: RequestStatus;
  label: string;
  state: TimelineState;
  at: string | null;
}

export interface QuotationDetail {
  id: number;
  labourCost: number;
  partsCost: number;
  totalAmount: number;
  estimatedDays: number;
  validUntil: string;
  decision: QuotationDecision;
  createdAt: string;
  decidedAt: string | null;
}

export interface RepairDetail {
  id: number;
  startedAt: string;
  completedAt: string | null;
  workPerformed: string | null;
}

export interface DeliveryDetail {
  id: number;
  deliveredAt: string;
  receivedByName: string;
  deliveredBy: PersonRef;
}

export interface RequestSummary {
  id: number;
  requestNo: string;
  status: RequestStatus;
  statusLabel: string;
  createdAt: string;
  faultDescription: string;
  customer: PersonRef;
  device: Device;
  technician: PersonRef | null;
  quotationTotal: number | null;
  quotationDecision: QuotationDecision | null;
}

export interface RequestDetail {
  id: number;
  requestNo: string;
  status: RequestStatus;
  statusLabel: string;
  createdAt: string;
  faultDescription: string;
  customer: CustomerContactRef;
  device: Device;
  technician: PersonRef | null;
  assignedBy: PersonRef | null;
  assignedAt: string | null;
  diagnosis: string | null;
  examinedAt: string | null;
  quotation: QuotationDetail | null;
  repair: RepairDetail | null;
  delivery: DeliveryDetail | null;
  timeline: TimelineStep[];
}

export interface TrackRequestPayload {
  requestNo: string;
  contact: string;
}

export interface TrackResponse {
  requestNo: string;
  status: RequestStatus;
  statusLabel: string;
  createdAt: string;
  device: DeviceSummary;
  timeline: TimelineStep[];
}

export interface TechnicianSummary {
  id: number;
  fullName: string;
  email: string;
  openRequestCount: number;
}

export interface RequestsQueryParams {
  status?: RequestStatus[];
  sort?: 'newest' | 'oldest';
}

export interface AssignmentPayload {
  technicianId: number;
}

export interface ExaminationPayload {
  diagnosis: string;
}

export interface QuotationPayload {
  labourCost: number;
  partsCost: number;
  estimatedDays: number;
  validUntil: string;
}

export interface QuotationDecisionPayload {
  decision: 'ACCEPTED' | 'REJECTED';
}

export interface RepairCompletionPayload {
  workPerformed: string;
}

export interface DeliveryPayload {
  receivedByName: string;
}

export interface OpenRequestReportItem {
  requestId: number;
  requestNo: string;
  status: RequestStatus;
  statusLabel: string;
  createdAt: string;
  customerName: string;
  device: DeviceSummary;
  totalAmount: number | null;
  quotationDate: string | null;
}

export interface PendingQuotationReportItem {
  quotationId: number;
  requestId: number;
  requestNo: string;
  customerName: string;
  device: DeviceSummary;
  technicianName: string;
  labourCost: number;
  partsCost: number;
  totalAmount: number;
  estimatedDays: number;
  validUntil: string;
  quotationDate: string;
}

export interface RequestsReportParams {
  from?: string;
  to?: string;
  status?: RequestStatus[];
  deviceType?: DeviceType;
}

export interface RequestsReportResponse {
  count: number;
  items: RequestSummary[];
}

export interface DashboardTotals {
  totalRequests: number;
  openRequests: number;
  awaitingAssignment: number;
  pendingQuotations: number;
  awaitingDelivery: number;
}

export interface DashboardStatusCount {
  status: RequestStatus;
  label: string;
  count: number;
}

export interface DashboardDayCount {
  date: string;
  count: number;
}

export interface DashboardTechnicianWorkload {
  technicianId: number;
  fullName: string;
  openRequestCount: number;
}

export interface DashboardResponse {
  totals: DashboardTotals;
  statusCounts: DashboardStatusCount[];
  last7Days: DashboardDayCount[];
  technicianWorkload: DashboardTechnicianWorkload[];
}
