import { io, type Socket } from "socket.io-client";
import { refreshSession, SESSION_EXPIRED_EVENT } from "@/lib/api/axiosClient";
import { SOCKET_CONFIG } from "@/lib/constants";

type HandshakeError = Error & { data?: { code?: string } };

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
    let refreshAttempted = false;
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

    socket.on("connect", () => {
      refreshAttempted = false;
      if (settled) return;
      settled = true;
      configureReconnection(socket, Infinity);
      resolve(socket);
    });

    socket.on("connect_error", async (error: HandshakeError) => {
      if (isAuthError(error)) {
        if (refreshAttempted) {
          endSession(error);
          return;
        }
        refreshAttempted = true;
        try {
          await refreshSession();
          socket.connect();
        } catch {
          endSession(error);
        }
        return;
      }

      if (settled) return;

      if (!pollingFallbackAttempted) {
        pollingFallbackAttempted = true;
        socket.io.opts.transports = ["polling", "websocket"];
        socket.connect();
        return;
      }

      if (!retryingWithBackoff) {
        retryingWithBackoff = true;
        configureReconnection(socket, SOCKET_CONFIG.INITIAL_RECONNECTION_ATTEMPTS);
        socket.io.once("reconnect_failed", () => {
          socket.close();
          rejectOnce(error);
        });
        socket.connect();
      }
    });

    socket.connect();
  });
}
