import { httpClient } from "@/lib/api/axiosClient";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { CallRecord } from "@/types/models";

export interface CallsListResponse {
  success?: boolean;
  message?: string;
  data: CallRecord[];
}

export interface CreateCallPayload {
  title?: string;
  callType?: "video" | "audio";
  pin?: string;
}

export interface CreateCallResponse {
  success?: boolean;
  message?: string;
  data?: CallRecord;
}

export interface UpdateCallPayload {
  status?: string;
  userId?: string;
  callDuration?: number;
}

export const callsApi = {
  getLiveCalls(signal?: AbortSignal) {
    return httpClient.get<CallsListResponse>(API_ENDPOINTS.CALLS.LIVE, {
      signal,
    });
  },

  getCallsHistory(signal?: AbortSignal) {
    return httpClient.get<CallsListResponse>(API_ENDPOINTS.CALLS.HISTORY, {
      signal,
    });
  },

  createCall(payload: CreateCallPayload, signal?: AbortSignal) {
    return httpClient.post<CreateCallResponse>(
      API_ENDPOINTS.CALLS.CREATE,
      payload,
      { signal }
    );
  },

  updateCall(id: string, payload: UpdateCallPayload) {
    return httpClient.put<{ message?: string; data?: CallRecord }>(
      API_ENDPOINTS.CALLS.UPDATE(id),
      payload
    );
  },
};
