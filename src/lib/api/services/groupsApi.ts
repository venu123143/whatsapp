import { httpClient } from "@/lib/api/axiosClient";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { GroupDetails } from "@/types/models";

export interface GroupBackupResponse {
  success: boolean;
  count: number;
  data: unknown[];
}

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

  deleteGroup(groupId: string) {
    return httpClient.delete<void>(API_ENDPOINTS.GROUPS.BY_ID(groupId));
  },

  addUserToGroup(groupId: string, userId: string) {
    return httpClient.put<GroupDetails>(API_ENDPOINTS.GROUPS.ADD_USER(groupId), {
      _id: userId,
    });
  },

  addAdminToGroup(groupId: string, userId: string) {
    return httpClient.put<GroupDetails>(API_ENDPOINTS.GROUPS.ADD_ADMIN(groupId), {
      _id: userId,
    });
  },

  removeAdminFromGroup(groupId: string, userId: string) {
    return httpClient.put<GroupDetails>(API_ENDPOINTS.GROUPS.REMOVE_ADMIN(groupId), {
      _id: userId,
    });
  },

  leaveGroup(groupId: string, userId?: string) {
    return httpClient.put<GroupDetails>(
      API_ENDPOINTS.GROUPS.LEAVE(groupId),
      userId ? { _id: userId } : {}
    );
  },

  backupMessages(groupId: string, signal?: AbortSignal) {
    return httpClient.get<GroupBackupResponse>(API_ENDPOINTS.GROUPS.BACKUP(groupId), {
      signal,
    });
  },
};
