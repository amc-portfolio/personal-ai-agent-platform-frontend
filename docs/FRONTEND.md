# Frontend Guide

**Status:** Phase 1 (Project Foundation) is implemented and user-approved. React 19 + TypeScript + Vite SPA is scaffolded with `src/{app,components,features,hooks,services,styles,test,types}`, a passing test suite (13/13), and a production `dist/` build. This document explains the actual implementation. Phase 2 (Local AI Integration) requires separate approval.

## Planned structure and data flow

The SPA will be rooted directly in this repository and use React, TypeScript, and Vite. React components render the interface; the Laravel API remains the source of truth for conversations, tasks, permissions, and approvals. A small API service will perform credentialed requests using the API base URL from `VITE_API_BASE_URL`. Feature components receive typed data and callbacks through readable props; feature hooks may own local loading/error/stream state where that makes behavior easier to follow.

Proposed organization:

```text
src/
  app/          app entry, routes, and shared setup
  components/   reusable UI pieces
  features/     chat, conversations, tasks, approvals, integrations
  hooks/        small reusable stateful behavior
  services/     HTTP/API client
  types/        API/domain TypeScript types
  styles/       global styles and Tailwind setup
  test/         shared test setup
```

The final structure can be adjusted after the first thin vertical slice; do not create empty folders/classes just to match the diagram.

## Concepts the implementation docs must teach

- **Component:** a function that renders part of the page. Explain each major component's purpose and which component owns its state.
- **Props and types:** data/callbacks passed into a component. Define simple interfaces for reusable component inputs and API payloads; avoid clever generic types.
- **Hooks:** use `useState` for local state and `useEffect` only for synchronization with external systems. Explain dependency arrays, cleanup, and common stale-state mistakes.
- **API service and async/await:** centralize base URL, CSRF bootstrap and request/error handling; display loading, empty, success, and error UI explicitly.
- **Streaming:** explain how persisted task events are broadcast over private Laravel Reverb channels, how the API history endpoint recovers missed events, how client event IDs prevent duplicates, and how connection cleanup/reconnect works. Use `useRef` only if it makes the subscription lifecycle clearer.
- **Accessibility:** use semantic controls, labels, focus management and live status announcements.

React's official guide shows TypeScript with typed component props/hooks and documents Vite as a supported way to build a React app from scratch.[6][7] We will keep the first application intentionally simple and revisit routing/data-fetching libraries only when an actual need appears.

## Documentation rule for future features

When code is implemented, replace this planning description with examples from the actual project. For each major feature explain why the pattern was chosen, how data flows, how to modify it safely, and common mistakes. Never document planned code as existing functionality.

## Sources

[6] https://vite.dev/guide — Vite Guide
[7] https://react.dev/learn/build-a-react-app-from-scratch — React: Build an App from Scratch
