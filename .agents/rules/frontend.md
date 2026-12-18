---
applyTo:
  - "frontend/**"
---

# SmartChef Frontend Rules

These rules apply to all code under `frontend/`.

## Stack and structure
- Use React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, and Redux Toolkit.
- Organize UI by feature under `frontend/src/features/<feature>/`; keep reusable primitives under `frontend/src/components/ui/`.
- Keep TypeScript strict. Add explicit types at API and component boundaries; use `import type` for type-only imports.

## State and API
- Use RTK Query for all server state in `frontend/src/store/api/`.
- Provide and invalidate entity/list cache tags on mutations. Do not fetch server data with ad hoc `fetch` calls in components.
- Keep local interaction state in component state or Redux slices; avoid duplicating RTK Query data in slices.

## UI and language
- All user-visible copy, empty/error states, accessibility labels, and notifications must be Ukrainian.
- Keep the interface responsive and keyboard-accessible; use shared UI primitives and Lucide icons where available.
- Render recipe ingredients as individual chips and preparation instructions as ordered steps.

## Frontend checks
Run from `frontend/`:

```powershell
npm test
npm run lint
npm run format:check
npm run build
```

`npm run build` runs the strict TypeScript check (`tsc -b`) before Vite. Use `npm run format` to apply Prettier formatting. Fix failures; report any remaining warnings accurately.
