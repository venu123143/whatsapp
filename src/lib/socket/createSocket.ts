import { io, type Socket } from "socket.io-client";
import { SESSION_EXPIRED_EVENT } from "@/lib/api/axiosClient";
import {
  isAuthRejection,
  refreshAccessToken,
} from "@/lib/auth/tokenRefreshManager";
import { SOCKET_CONFIG } from "@/constants/constant";

type HandshakeError = Error & { data?: { code?: string } };

const MAX_AUTH_REFRESH_ATTEMPTS = 2;

const isAuthError = (error: HandshakeError) =>
  error.data?.code === SOCKET_CONFIG.AUTH_ERROR_CODE ||
  /not authorized|token/i.test(error.message);

const configureReconnection = (socket: Socket, attempts: number) => {
  socket.io.reconnection(true);
  socket.io.reconnectionAttempts(attempts);
  socket.io.reconnectionDelay(SOCKET_CONFIG.RECONNECTION_DELAY_MS);
  socket.io.reconnectionDelayMax(SOCKET_CONFIG.RECONNECTION_DELAY_MAX_MS);
};

export function createAuthenticatedSocket(url: string): Promise<Socket> {
  return new Promise<Socket>((resolve, reject) => {
    const socket: Socket = io(url, {
      autoConnect: false,
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: false,
      timeout: SOCKET_CONFIG.CONNECT_TIMEOUT_MS,
    });

    let settled = false;
    let refreshAttempts = 0;
    let refreshInProgress = false;
    let pollingFallbackAttempted = false;
    let retryingWithBackoff = false;

    const rejectOnce = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    const endSession = (error: Error) => {
      socket.io.reconnection(false);
      socket.close();
      window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
      rejectOnce(error);
    };

    const startBackoffReconnect = (error: Error) => {
      if (settled || retryingWithBackoff) return;
      retryingWithBackoff = true;
      configureReconnection(socket, SOCKET_CONFIG.INITIAL_RECONNECTION_ATTEMPTS);
      socket.io.once("reconnect_failed", () => {
        socket.close();
        rejectOnce(error);
      });
      socket.connect();
    };

    socket.on("connect", () => {
      refreshAttempts = 0;
      refreshInProgress = false;
      if (settled) return;
      settled = true;
      configureReconnection(socket, Infinity);
      resolve(socket);
    });

    socket.on("connect_error", async (error: HandshakeError) => {
      if (isAuthError(error)) {
        if (refreshInProgress) return;
        if (refreshAttempts >= MAX_AUTH_REFRESH_ATTEMPTS) {
          endSession(error);
          return;
        }

        refreshAttempts += 1;
        refreshInProgress = true;
        try {
          await refreshAccessToken();
          refreshInProgress = false;
          socket.connect();
        } catch (refreshErr) {
          refreshInProgress = false;
          if (isAuthRejection(refreshErr)) {
            endSession(error);
            return;
          }
          // Transient network/5xx error during refresh: keep session alive and let reconnect retry.
          refreshAttempts = 0;
          if (!settled) {
            startBackoffReconnect(error);
          }
        }
        return;
      }

      // Non-auth network error: reset refresh budget so auth can retry cleanly once reachable.
      refreshAttempts = 0;

      if (settled) return;

      if (!pollingFallbackAttempted) {
        pollingFallbackAttempted = true;
        socket.io.opts.transports = ["polling", "websocket"];
        socket.connect();
        return;
      }

      startBackoffReconnect(error);
    });

    socket.connect();
  });
}
