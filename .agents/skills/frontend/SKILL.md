---
name: frontend
description: "Use when implementing, debugging, or verifying SmartChef React/Vite frontend features, RTK Query flows, responsive UI, or frontend tests."
---

# Frontend Development

1. Read `.agents/rules/frontend.md` and the affected feature docs before editing.
2. Implement UI under `frontend/src/features/<feature>/`; use shared components and RTK Query API definitions.
3. Keep all user-facing text and accessibility names in Ukrainian; cover loading, empty, error, and success states.
4. Add or update focused Vitest/Testing Library coverage for changed interactions.
5. From `frontend/`, run `npm test`, `npm run lint`, and `npm run build`. The build includes TypeScript `tsc -b`.
6. Report each check and any warnings; do not substitute build/lint for tests.
