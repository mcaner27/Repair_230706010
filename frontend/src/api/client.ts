import { ApiClientError } from '@/api/errors';
import { getSessionUser } from '@/api/sessionStore';
import { tr } from '@/i18n/tr';
import type {
  ApiErrorBody,
  AssignmentPayload,
  CreateRequestPayload,
  DashboardResponse,
  DeliveryPayload,
  Device,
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
  RequestSummary,
  TechnicianSummary,
  TrackRequestPayload,
  TrackResponse,
  User,
  UserRole,
} from '@/types/api';

function resolveApiBase(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8080';
  const trimmed = raw.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

interface HttpOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  publicEndpoint?: boolean;
}

async function httpRequest<T>(path: string, options: HttpOptions = {}): Promise<T> {
  const { method = 'GET', body, publicEndpoint = false } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json; charset=utf-8';
  }

  if (!publicEndpoint) {
    const user = getSessionUser();
    if (user) {
      headers['X-User-Id'] = String(user.id);
      headers['X-User-Role'] = user.role;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${resolveApiBase()}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiClientError(
      { code: 'NETWORK', message: tr.common.networkError, fields: null },
      0
    );
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (parsed && typeof parsed === 'object' && 'message' in parsed) {
      const errorBody = parsed as Partial<ApiErrorBody>;
      throw new ApiClientError(
        {
          code: errorBody.code ?? 'INTERNAL',
          message: errorBody.message ?? tr.common.unexpectedError,
          fields: errorBody.fields ?? null,
        },
        response.status
      );
    }
    throw new ApiClientError(
      { code: 'INTERNAL', message: tr.common.unexpectedError, fields: null },
      response.status
    );
  }

  return parsed as T;
}

export const httpApi = {
  getHealth: () => httpRequest<HealthResponse>('/health', { publicEndpoint: true }),

  getUsers: (role: UserRole) =>
    httpRequest<User[]>(`/users?role=${encodeURIComponent(role)}`, { publicEndpoint: true }),

  trackRequest: (payload: TrackRequestPayload) =>
    httpRequest<TrackResponse>('/track', {
      method: 'POST',
      body: payload,
      publicEndpoint: true,
    }),

  getDevices: () => httpRequest<Device[]>('/devices'),

  createRequest: (payload: CreateRequestPayload) =>
    httpRequest<RequestDetail>('/requests', { method: 'POST', body: payload }),

  getRequests: (params?: RequestsQueryParams) => {
    const query = new URLSearchParams();
    if (params?.status?.length) {
      for (const s of params.status) {
        query.append('status', s);
      }
    }
    if (params?.sort) {
      query.set('sort', params.sort);
    }
    const qs = query.toString();
    return httpRequest<RequestSummary[]>(`/requests${qs ? `?${qs}` : ''}`);
  },

  getRequestDetail: (id: number) => httpRequest<RequestDetail>(`/requests/${id}`),

  getTechnicians: () => httpRequest<TechnicianSummary[]>('/technicians'),

  assignTechnician: (id: number, payload: AssignmentPayload) =>
    httpRequest<RequestDetail>(`/requests/${id}/assignment`, {
      method: 'POST',
      body: payload,
    }),

  recordExamination: (id: number, payload: ExaminationPayload) =>
    httpRequest<RequestDetail>(`/requests/${id}/examination`, {
      method: 'POST',
      body: payload,
    }),

  createQuotation: (id: number, payload: QuotationPayload) =>
    httpRequest<RequestDetail>(`/requests/${id}/quotation`, {
      method: 'POST',
      body: payload,
    }),

  decideQuotation: (id: number, payload: QuotationDecisionPayload) =>
    httpRequest<RequestDetail>(`/requests/${id}/quotation/decision`, {
      method: 'POST',
      body: payload,
    }),

  startRepair: (id: number) =>
    httpRequest<RequestDetail>(`/requests/${id}/repair`, { method: 'POST' }),

  completeRepair: (id: number, payload: RepairCompletionPayload) =>
    httpRequest<RequestDetail>(`/requests/${id}/repair/completion`, {
      method: 'POST',
      body: payload,
    }),

  deliverDevice: (id: number, payload: DeliveryPayload) =>
    httpRequest<RequestDetail>(`/requests/${id}/delivery`, {
      method: 'POST',
      body: payload,
    }),

  getOpenRequestsReport: (technicianId: number) =>
    httpRequest<OpenRequestReportItem[]>(
      `/reports/open-requests?technicianId=${encodeURIComponent(String(technicianId))}`
    ),

  getPendingQuotationsReport: () =>
    httpRequest<PendingQuotationReportItem[]>('/reports/pending-quotations'),

  getRequestsReport: (params?: RequestsReportParams) => {
    const query = new URLSearchParams();
    if (params?.from) query.set('from', params.from);
    if (params?.to) query.set('to', params.to);
    if (params?.status?.length) {
      for (const s of params.status) {
        query.append('status', s);
      }
    }
    if (params?.deviceType) query.set('deviceType', params.deviceType);
    const qs = query.toString();
    return httpRequest<RequestsReportResponse>(`/reports/requests${qs ? `?${qs}` : ''}`);
  },

  getDashboard: () => httpRequest<DashboardResponse>('/dashboard'),
};
