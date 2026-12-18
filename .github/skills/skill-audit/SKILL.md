---
name: skill-audit
description: "Use when auditing npm or Python dependencies, checking vulnerabilities, lockfile consistency, or dependency installation for SmartChef."
---

# Audit Dependencies

Check JavaScript dependency advisories, Python environment consistency, and Python package advisories without automatically changing dependency versions.

## Commands

Run the npm audit from the frontend directory:

```powershell
Push-Location frontend
npm audit
$npmAuditExit = $LASTEXITCODE
Pop-Location
```

Check that the Python environment matches its lockfile, then scan installed Python dependencies:

```powershell
Push-Location backend
uv sync --locked
$syncExit = $LASTEXITCODE
if ($syncExit -eq 0) {
  uv run --with pip-audit pip-audit
  $pythonAuditExit = $LASTEXITCODE
}
Pop-Location
```

## Rules

- `npm audit` and `pip-audit` are vulnerability checks. `uv sync --locked` verifies dependency/lock consistency and installs the declared environment; it is not itself a vulnerability scan.
- Report each command's result, advisory severity, affected package/version, and whether a fix is available.
- Do not run `npm audit fix`, upgrade packages, or rewrite `uv.lock` automatically. Present remediation options and ask before applying dependency changes.
- If the audit service is unavailable or the scanner cannot run, state that limitation and do not report a clean audit.
