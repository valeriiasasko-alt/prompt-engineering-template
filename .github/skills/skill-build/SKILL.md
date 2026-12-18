---
name: skill-build
description: "Use when checking frontend or backend compilation, packaging, build failures, or release readiness for SmartChef."
---

# Build Project

Verify that both frontend and backend can be built from their own project directories.

## Commands

Frontend production build:

```powershell
Push-Location frontend
npm run build
$frontendExit = $LASTEXITCODE
Pop-Location
```

Backend package build and application import:

```powershell
Push-Location backend
uv sync --locked
$syncExit = $LASTEXITCODE
if ($syncExit -eq 0) {
  uv build
  $backendBuildExit = $LASTEXITCODE
  uv run python -c "import app.main"
  $importExit = $LASTEXITCODE
}
Pop-Location
```

## Rules

- Report frontend build, backend package build, dependency sync, and application import independently.
- Do not treat `npm run lint` or pytest as a build; run them only when separately requested or required by repository instructions.
- Do not modify lockfiles or source to silence a build failure without authorization. Explain the first actionable error and the affected project.
