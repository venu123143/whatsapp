import axios from "axios";
import type { ApiErrorPayload } from "@/types/models";

export class NormalizedApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly title?: string;

  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "NormalizedApiError";
    this.status = payload.status;
    this.code = payload.code;
    this.title = payload.title;
  }

  toPayload(): ApiErrorPayload {
    return {
      message: this.message,
      status: this.status,
      code: this.code,
      title: this.title,
    };
  }
}

export function normalizeApiError(error: unknown): ApiErrorPayload {
  if (error instanceof NormalizedApiError) {
    return error.toPayload();
  }

  if (axios.isAxiosError(error)) {
    if (error.code === "ERR_CANCELED") {
      return {
        message: "Request was cancelled",
        status: 499,
        code: "REQUEST_CANCELLED",
      };
    }

    const status = error.response?.status ?? 0;
    const responseData = error.response?.data as
      | { message?: string; error?: string; code?: string; title?: string }
      | string
      | undefined;

    if (typeof responseData === "string" && responseData.trim().length > 0) {
      return { message: responseData, status };
    }

    const serverMessage =
      typeof responseData === "object" && responseData !== null
        ? responseData.message || responseData.error
        : undefined;

    const serverCode =
      typeof responseData === "object" && responseData !== null
        ? responseData.code
        : error.code;

    const serverTitle =
      typeof responseData === "object" && responseData !== null
        ? responseData.title
        : undefined;

    if (status === 429) {
      return {
        message: serverMessage || "Too many requests. Please wait a moment and try again.",
        status,
        code: serverCode ?? "RATE_LIMITED",
        title: serverTitle ?? "Too Many Requests",
      };
    }

    if (serverMessage) {
      return {
        message: serverMessage,
        status,
        code: serverCode,
        title: serverTitle,
      };
    }

    if (!error.response) {
      return {
        message: "Unable to reach the server. Please check your connection.",
        status: 0,
        code: "NETWORK_ERROR",
      };
    }

    return {
      message: error.message || "An unexpected server error occurred.",
      status,
      code: serverCode,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      status: 500,
    };
  }

  return {
    message: "Something went wrong. Please try again.",
    status: 500,
  };
}
