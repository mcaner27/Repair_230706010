import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import { notifyApiError } from '@/api/errors';
import type {
  AssignmentPayload,
  CreateRequestPayload,
  DeliveryPayload,
  ExaminationPayload,
  QuotationDecisionPayload,
  QuotationPayload,
  RepairCompletionPayload,
  RequestsQueryParams,
  RequestsReportParams,
  TrackRequestPayload,
  UserRole,
} from '@/types/api';

export const queryKeys = {
  users: (role: UserRole) => ['users', role] as const,
  devices: ['devices'] as const,
  requests: (params?: RequestsQueryParams) => ['requests', params ?? {}] as const,
  requestDetail: (id: number) => ['request', id] as const,
  technicians: ['technicians'] as const,
  dashboard: ['dashboard'] as const,
  openRequestsReport: (technicianId: number) => ['reports', 'open-requests', technicianId] as const,
  pendingQuotationsReport: ['reports', 'pending-quotations'] as const,
  requestsReport: (params?: RequestsReportParams) => ['reports', 'requests', params ?? {}] as const,
};

export function useUsers(role: UserRole | null) {
  return useQuery({
    queryKey: role ? queryKeys.users(role) : ['users', 'none'],
    queryFn: () => api.getUsers(role!),
    enabled: role !== null,
  });
}

export function useTrackMutation() {
  return useMutation({
    mutationFn: (payload: TrackRequestPayload) => api.trackRequest(payload),
    onError: (err) => notifyApiError(err),
  });
}

export function useDevices(enabled = true) {
  return useQuery({
    queryKey: queryKeys.devices,
    queryFn: () => api.getDevices(),
    enabled,
  });
}

export function useRequests(params?: RequestsQueryParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.requests(params),
    queryFn: () => api.getRequests(params),
    enabled,
  });
}

export function useRequestDetail(id: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.requestDetail(id),
    queryFn: () => api.getRequestDetail(id),
    enabled: enabled && Number.isFinite(id) && id > 0,
  });
}

export function useTechnicians(enabled = true) {
  return useQuery({
    queryKey: queryKeys.technicians,
    queryFn: () => api.getTechnicians(),
    enabled,
  });
}

export function useDashboard(enabled = true) {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => api.getDashboard(),
    enabled,
  });
}

export function useOpenRequestsReport(technicianId: number | null) {
  return useQuery({
    queryKey: technicianId ? queryKeys.openRequestsReport(technicianId) : ['reports', 'open-requests', 'none'],
    queryFn: () => api.getOpenRequestsReport(technicianId!),
    enabled: technicianId !== null && technicianId > 0,
  });
}

export function usePendingQuotationsReport(enabled = true) {
  return useQuery({
    queryKey: queryKeys.pendingQuotationsReport,
    queryFn: () => api.getPendingQuotationsReport(),
    enabled,
  });
}

export function useRequestsReport(params?: RequestsReportParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.requestsReport(params),
    queryFn: () => api.getRequestsReport(params),
    enabled,
    retry: false,
  });
}

function useInvalidateAllWorkflow() {
  const queryClient = useQueryClient();
  return (requestId?: number) => {
    void queryClient.invalidateQueries({ queryKey: ['requests'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.technicians });
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.devices });
    if (requestId !== undefined) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.requestDetail(requestId) });
    }
  };
}

export function useCreateRequestMutation() {
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: (payload: CreateRequestPayload) => api.createRequest(payload),
    onSuccess: (created) => {
      invalidate(created.id);
    },
    onError: (err) => notifyApiError(err),
  });
}

export function useAssignTechnicianMutation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AssignmentPayload }) =>
      api.assignTechnician(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.requestDetail(updated.id), updated);
      invalidate(updated.id);
    },
    onError: (err) => notifyApiError(err),
  });
}

export function useRecordExaminationMutation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: ExaminationPayload }) =>
      api.recordExamination(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.requestDetail(updated.id), updated);
      invalidate(updated.id);
    },
    onError: (err) => notifyApiError(err),
  });
}

export function useCreateQuotationMutation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: QuotationPayload }) =>
      api.createQuotation(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.requestDetail(updated.id), updated);
      invalidate(updated.id);
    },
    onError: (err) => notifyApiError(err),
  });
}

export function useDecideQuotationMutation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: QuotationDecisionPayload }) =>
      api.decideQuotation(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.requestDetail(updated.id), updated);
      invalidate(updated.id);
    },
    onError: (err) => notifyApiError(err),
  });
}

export function useStartRepairMutation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: (id: number) => api.startRepair(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.requestDetail(updated.id), updated);
      invalidate(updated.id);
    },
    onError: (err) => notifyApiError(err),
  });
}

export function useCompleteRepairMutation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: RepairCompletionPayload }) =>
      api.completeRepair(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.requestDetail(updated.id), updated);
      invalidate(updated.id);
    },
    onError: (err) => notifyApiError(err),
  });
}

export function useDeliverDeviceMutation() {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateAllWorkflow();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: DeliveryPayload }) =>
      api.deliverDevice(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.requestDetail(updated.id), updated);
      invalidate(updated.id);
    },
    onError: (err) => notifyApiError(err),
  });
}
