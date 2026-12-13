# WhatsApp Web v2.0 — React 19, Tailwind CSS v4 & shadcn/ui

A modern, responsive real-time messaging, voice-note, and WebRTC video/audio calling frontend built with **React 19**, **Tailwind CSS v4**, **shadcn/ui**, **Redux Toolkit v2**, and **Socket.IO**.

## Architecture Highlights

- **React 19 Latest**: Built with modern React 19 patterns (`use()`, ref-as-prop, lazy route Suspense boundaries, zero legacy `findDOMNode` dependencies).
- **Tailwind CSS v4 + shadcn/ui Component System**: CSS-first `@theme` design tokens with Light, Dark, and System themes (`ThemeProvider`) and 26 reusable `shadcn/ui` primitives under `src/components/ui/`.
- **Single Global `axiosClient`**: Centralized HTTP client (`src/lib/api/axiosClient.ts`) with request/response interceptors, single-flight 401 refresh-cookie rotation, `AbortSignal` support, and normalized `ApiErrorPayload` errors.
- **Global Redux Middleware Pipeline**:
  - `apiLifecycleMiddleware`: Automatically tracks pending and error states for every `createAsyncThunk` (`useActionStatus`).
  - `apiToastMiddleware`: Declarative `Sonner` toast notifications and unrecoverable 401 session handling outside pure reducers.
  - `sessionListenerMiddleware`: Reactive profile cache persistence and slice cleanup on sign-out.
- **All-Device Responsive UI/UX**:
  - **Mobile (`< 768px`)**: Dynamic `100dvh` safe-area layout, single-pane conversation view, and bottom navigation bar.
  - **Tablet & Desktop (`>= 768px`)**: Left vertical navigation rail, resizable master-detail conversation split (`ResizablePanelGroup`), and slide-over `Sheet` drawers.

## Environment Variables

Create a `.env` file in `whatsapp/`:

```bash
VITE_API_CLIENT_URL=http://localhost:5052/api
VITE_API_SOCKET_URL=http://localhost:5052/chat
VITE_API_CALLS_URL=http://localhost:5052/calls
```

## Scripts

```bash
npm run dev      # Start Vite dev server
npm run lint     # Run strict TypeScript check (tsc --noEmit)
npm run build    # Build production bundle
npm run preview  # Preview production build
```
