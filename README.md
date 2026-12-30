# WebsiteToApp VS Code Extension

WebsiteToApp converts HTML/CSS/JavaScript or React projects into Expo React
Native projects using the public API of
[`websitetoapp`](https://github.com/purgglobal/webToApp), pinned to release
`v0.1.0`.

## Features

- **Convert to React Native** command
- Source and output folder selection
- Cancellation-aware progress notification
- Overwrite confirmation
- Conversion report with source-linked issues and generated files
- Isolated worker-process conversion
- Workspace Trust enforcement
- Strict Content Security Policy for report webviews
- No telemetry

## Use

1. Open a trusted VS Code workspace.
2. Run **WebsiteToApp: Convert to React Native**.
3. Select the web source folder and the Expo output folder.
4. Confirm if the output folder is not empty.
5. Review the report and generated Expo project.

Generated projects may require manual review for unsupported web APIs, routing,
authentication migration, and behavior fidelity.

## Development

```powershell
npm install
npm test
npm run lint
npm run package
```

The build produces `webtoapp-vscode-extension-0.1.0.vsix`, with the pinned
converter and its runtime dependencies included.

## Security

The extension validates local paths and webview messages, does not execute
source code, and requires Workspace Trust. Report webviews use a nonce-based
CSP with no remote script, style, or resource access.

## Upstream

This extension does not copy or reimplement `websitetoapp`. Defects or missing
public behavior should be reported to the
[webToApp repository](https://github.com/purgglobal/webToApp/issues).
