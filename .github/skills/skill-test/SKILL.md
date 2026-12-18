---
name: skill-test
description: "Use when running backend pytest, frontend npm test, checking test failures, or preparing test results for a commit or PR."
---

# Run Project Tests

Run the repository's automated tests and report each result separately.

## Commands

From the repository root, run the backend suite:

```powershell
Push-Location backend
uv run pytest -q
$backendExit = $LASTEXITCODE
Pop-Location
```

Then run the frontend test command:

```powershell
Push-Location frontend
npm test
$frontendExit = $LASTEXITCODE
Pop-Location
```

## Rules

- Run both checks even if the first one fails, then report both exit codes and relevant failures.
- Frontend tests run with Vitest and Testing Library. If the `test` script is missing or no tests are discovered, report frontend tests as unavailable; do not claim they passed and do not substitute build or lint for tests.
- Do not change implementation code or snapshots merely to make a test pass unless the user asks for a fix.
- Summarize passed, failed, and unavailable checks clearly. Never claim an unrun test passed.
