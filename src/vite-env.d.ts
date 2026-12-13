/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_CLIENT_URL?: string;
  readonly VITE_API_SOCKET_URL?: string;
  readonly VITE_API_CALLS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
