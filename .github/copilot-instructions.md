# Copilot instructions

## Repository intent

Maintain this repository as a standalone JavaScript VS Code extension. Preserve
the extension/worker/report boundary and keep `websitetoapp` as an external
dependency pinned to a release tag.

## Change discipline

- Read `CODEBASE_MAP.md` before making changes.
- Make precise, behavior-focused changes and update directly related tests and
  documentation.
- Use only the public `websitetoapp` API. Do not copy, modify, or reimplement
  converter code. Report upstream defects or missing behavior to the library.
- Preserve Workspace Trust, path validation, overwrite confirmation, cancellation,
  strict webview CSP, and the no-telemetry requirement.
- Run focused tests and the package build before finishing.

## Required update record

After every update, provide a description of the changes in commit-message form:

```text
<imperative subject under 72 characters>

<optional concise body describing behavior/security impact>
```

Do not present the update as complete until tests/build evidence is recorded.
