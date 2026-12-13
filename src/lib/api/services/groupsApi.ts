import { httpClient } from "@/lib/api/axiosClient";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { GroupDetails } from "@/types/models";

export const groupsApi = {
  getAllGroups(signal?: AbortSignal) {
    return httpClient.get<GroupDetails[]>(API_ENDPOINTS.GROUPS.LIST, { signal });
  },

  getGroupById(groupId: string, signal?: AbortSignal) {
    return httpClient.get<GroupDetails>(API_ENDPOINTS.GROUPS.BY_ID(groupId), {
      signal,
    });
  },

  createGroup(formData: FormData, signal?: AbortSignal) {
    return httpClient.post<GroupDetails>(API_ENDPOINTS.GROUPS.CREATE, formData, {
      signal,
    });
  },

  updateGroup(groupId: string, payload: FormData | Record<string, unknown>) {
    return httpClient.put<GroupDetails>(
      API_ENDPOINTS.GROUPS.BY_ID(groupId),
      payload
    );
  },
};
