# Frontend Instructions

## Role and boundaries
This repository contains only the React + TypeScript + Vite single-page application and its frontend tests/docs. The Laravel API lives in the sibling backend repository. Never put backend secrets or authoritative authorization rules in the browser.

Read the workspace `../AGENTS.md` first. Use `docs/API_CONTRACTS.md` as the local contract copy; the canonical copy is `../personal-ai-agent-platform-backend/docs/API_CONTRACTS.md`. Keep both copies synchronized with backend changes.

## React and TypeScript style
- Use function components, explicit prop interfaces/types, and standard React hooks where they make data flow clearer.
- Prefer readable, small components and simple state. Avoid unnecessary generics, advanced type manipulation, global state libraries, and abstraction layers.
- Keep API/data-fetching code in a small service layer or focused hooks; components should primarily render state and handle user interaction.
- Model request, loading, empty, error, and success states explicitly. Use `async`/`await` and handle rejected requests; do not silently discard errors.
- Avoid effects for values that can be derived during render. Explain any non-obvious `useEffect`, `useRef`, context, or streaming behavior.
- Use TypeScript types that match documented API payloads; do not cast away errors with `any` just to make the compiler pass.

## API, auth, and streaming
- Read `VITE_API_BASE_URL` from environment configuration. Never hardcode a machine-specific API URL or include server credentials in `VITE_*` values.
- For Sanctum SPA authentication, follow the backend contract for CSRF-cookie bootstrap, credentialed requests, and logout. Do not store session credentials in local storage.
- Treat server output, Markdown, files, and web content as untrusted. Render Markdown safely; do not use unsafe HTML injection for model text.
- Follow the documented durable task/WebSocket protocol. Reverb events are hints for live UI updates; task state and event history remain persisted in Laravel. Reconnect by fetching durable events after the last processed event ID and de-duplicate broadcasts; render task state from backend persistence, not only component memory.
- Approval dialogs must show the exact operation and consequences and must not approve on behalf of the user.

## Styling, accessibility, and tests
- Use the selected Tailwind conventions consistently after the frontend scaffold is approved. Prefer semantic HTML, keyboard-accessible controls, visible focus states, and labels for form controls.
- Keep layout responsive and provide accessible status announcements for meaningful task changes.
- Add component and workflow tests for important states and user actions. Mock API responses explicitly and test error states. Run the actual frontend test/build commands before reporting success.

## Learning and documentation
The developer is experienced with PHP/Laravel but is learning React and TypeScript. Explain the purpose, data flow, reasons for the pattern, and safe modification points for every major frontend feature. The eventual `docs/FRONTEND.md` must explain actual components/hooks/types/API/streaming and common mistakes using examples from the code. Do not describe planned code as implemented. Respect the workspace phase gates; Phase 1 foundation is implemented and approved, and Phase 2 requires separate user approval before implementation begins.