# Project agents guide

This repository is a full-stack boilerplate: **FastAPI** backend and **React (TypeScript)** frontend.

## Layout

- `backend/` — API with layered architecture (`types`, `models`, `repositories`, `services`, `routers`, `utils`). Data is stored in JSON files under `backend/data/` (one file per entity, contents are a JSON array). Uses **uv**, **Pydantic**, and FastAPI dependency injection (routers depend on services; services use repositories).
- `frontend/` — **React + TypeScript**, **shadcn/ui**, **Redux Toolkit** (RTK Query for API, slices for UI state). No authentication.
- `docs/` — Feature documentation organized by feature folder (one consolidated folder per feature for the entire app, covering business requirements, architecture, and test cases).
- `.agents/` — Workspace customizations: split rules in `.agents/rules/frontend.md` and `backend.md`, matching skills in `.agents/skills/frontend/` and `backend/`, and separate frontend/backend check runners in `.agents/hooks/`.

## Current scope

- Project target: **«SmartChef» — AI Generator рецептів** (Recipe generation via LLM & saved recipes cookbook).

## Working conventions

- Add new features under the same layer folders on the backend and under `src/features/` on the frontend.
- Document each feature in a single consolidated folder under `docs/<feature>/` (e.g. `docs/recipe-generation/`, `docs/saved-recipes/`), containing `business-requirements.md`, `architecture.md`, and `test-cases.md`.
- Keep AI assistant entry points minimal: this file is the source of truth; `Claude.md` points here.

## Local development

1. Backend: from `backend/`, run `uv sync` then `uv run dev` (the `dev` command is registered in `pyproject.toml`).
2. Frontend: from `frontend/`, run `npm install` then `npm run dev` (dev server port **5174**; default API base: `http://localhost:8001/api`). Use `npm test`, `npm run build`, and `npm run lint` for frontend verification.

VS Code: `.vscode/launch.json` starts the backend; `.vscode/tasks.json` installs dependencies and runs the frontend dev server. Backend dev checks are pytest, mypy, and ruff; frontend checks are Vitest, TypeScript/Vite build, and oxlint.
