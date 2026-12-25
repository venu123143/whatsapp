import { httpClient } from "@/lib/api/axiosClient";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { User } from "@/types/models";

export interface UpdateUserPayload {
  name?: string;
  about?: string;
  profile?: string;
}

export interface UploadedS3Image {
  filename: string;
  url: string;
  key?: string;
  mimetype?: string;
  size?: number;
  originalName?: string;
  category?: string;
}

export interface UploadS3Response {
  success: boolean;
  message: string;
  data: UploadedS3Image[];
}

export const usersApi = {
  getAllUsers(signal?: AbortSignal) {
    return httpClient.get<User[]>(API_ENDPOINTS.USERS.LIST, { signal });
  },

  updateUser(id: string, payload: UpdateUserPayload, signal?: AbortSignal) {
    return httpClient.put<User>(API_ENDPOINTS.USERS.UPDATE(id), payload, {
      signal,
    });
  },

  uploadAvatar(id: string, file: File, signal?: AbortSignal) {
    const formData = new FormData();
    formData.append("images", file);
    return httpClient.put<User>(
      API_ENDPOINTS.USERS.UPDATE_AVATAR(id),
      formData,
      { signal }
    );
  },

  uploadChatImages(files: File[], signal?: AbortSignal) {
    const formData = new FormData();
    files.slice(0, 5).forEach((file) => formData.append("image", file));
    return httpClient.post<UploadS3Response>(
      API_ENDPOINTS.USERS.UPLOAD_IMAGES,
      formData,
      { signal }
    );
  },

  deleteChatImage(key: string) {
    return httpClient.delete<{ success: boolean; message: string }>(
      API_ENDPOINTS.USERS.DELETE_IMAGE(key)
    );
  },
};
