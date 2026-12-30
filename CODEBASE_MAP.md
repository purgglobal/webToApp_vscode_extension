# Codebase Map

This repository contains a standalone JavaScript VS Code extension that converts a
web project into an Expo React Native project.

## Runtime entry points

- `extension.js` - VS Code activation, command registration, folder selection,
  workspace-trust checks, overwrite confirmation, cancellation, and report UI.
- `worker.js` - isolated child process that imports the public `convert` API from
  `websitetoapp` and communicates progress/result messages over IPC.
- `src/report.js` - normalizes converter reports into source-linked issues and
  renders a strict-CSP report webview.

## Tests and fixtures

- `test/extension.test.js` - integration tests that invoke the worker against
  small HTML and React sample projects.
- `test/fixtures/` - local sample projects used by integration tests.

## Project configuration

- `package.json` - extension manifest, commands, activation events, scripts,
  and the pinned `websitetoapp` Git dependency.
- `package-lock.json` - committed dependency lockfile.
- `.vscodeignore` - controls files excluded from the packaged `.vsix`.
- `LICENSE` - project license.
- `README.md` - installation, usage, security, and support documentation.

## Third-party boundary

The extension does not copy or modify `websitetoapp`. It invokes only its public
`convert(inputDir, outputDir)` API. The dependency is pinned to upstream tag
`v0.1.0`. Converter defects or missing behavior must be reported upstream rather
than reimplemented here.

## Data flow

1. The command verifies Workspace Trust and gathers source/output folders.
2. The extension confirms before replacing a non-empty output folder.
3. `extension.js` forks `worker.js`.
4. `worker.js` dynamically imports `websitetoapp` and calls `convert()`.
5. The result is normalized by `src/report.js`.
6. The report webview displays generated files, warnings, and source-linked
   issues using a nonce-based Content Security Policy.

## Security boundaries

- Conversion runs in a worker process and never executes source code.
- Output is not modified until overwrite permission is confirmed.
- Webview messages are allowlisted and payload paths are validated.
- No telemetry or external network requests are emitted by the extension.
- Workspace Trust is required before conversion starts.
