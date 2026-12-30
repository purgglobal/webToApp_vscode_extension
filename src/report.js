const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

function sourceLine(sourceDir, issueText) {
  const terms = String(issueText)
    .match(/[A-Za-z][A-Za-z0-9_$-]{2,}/g)
    ?.filter((term) => !["the", "was", "for", "and", "with"].includes(term.toLowerCase()))
    .slice(0, 6) ?? [];
  const sourceFiles = [];
  const visit = (folder) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const absolute = path.join(folder, entry.name);
      if (entry.isDirectory()) visit(absolute);
      else if (entry.isFile() && /\.(html?|jsx?|tsx?|css)$/i.test(entry.name)) {
        sourceFiles.push(absolute);
      }
    }
  };
  visit(sourceDir);
  for (const absolute of sourceFiles) {
    const relative = path.relative(sourceDir, absolute).replace(/\\/g, "/");
    const lines = fs.readFileSync(absolute, "utf8").split(/\r?\n/);
    const index = lines.findIndex((line) => terms.some((term) => line.includes(term)));
    if (index >= 0) return { relative, line: index + 1 };
  }
  if (!sourceFiles.length) return { relative: "", line: 1 };
  return {
    relative: path.relative(sourceDir, sourceFiles[0]).replace(/\\/g, "/"),
    line: 1,
  };
}

function normalizeReport(report, sourceDir) {
  const rawIssues = [
    ...(report.approximations ?? []).map((text) => ({ severity: "warning", text })),
    ...(report.unsupported ?? []).map((text) => ({ severity: "error", text })),
    ...(report.warnings ?? []).map((text) => ({ severity: "warning", text })),
  ];
  return {
    sourceFiles: report.sourceFiles ?? 0,
    generatedFiles: report.generatedFiles ?? [],
    issues: rawIssues.map((issue) => ({
      ...issue,
      ...sourceLine(sourceDir, issue.text),
    })),
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderReportHtml(report) {
  const nonce = crypto.randomBytes(16).toString("base64");
  const issueHtml = report.issues.length
    ? report.issues.map((issue) => {
      const relative = escapeHtml(issue.relative);
      const text = escapeHtml(issue.text);
      return `<li class="${issue.severity}"><button data-relative="${relative}" data-line="${issue.line}">${text}</button><span>${relative}:${issue.line}</span></li>`;
    }).join("")
    : "<li>No issues were reported.</li>";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<style nonce="${nonce}">
body { font: var(--vscode-font-family); color: var(--vscode-editor-foreground); padding: 16px; }
button { color: var(--vscode-textLink-foreground); background: none; border: 0; padding: 0; text-align: left; cursor: pointer; }
.error { color: var(--vscode-errorForeground); } .warning { color: var(--vscode-editorWarning-foreground); }
</style>
</head>
<body>
<h1>Conversion report</h1>
<p>Source files scanned: ${report.sourceFiles}</p>
<h2>Issues</h2><ul>${issueHtml}</ul>
<h2>Generated files</h2><ul>${report.generatedFiles.map((file) => `<li>${escapeHtml(file)}</li>`).join("")}</ul>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
document.querySelectorAll('button[data-relative]').forEach((button) => button.addEventListener('click', () => {
  vscode.postMessage({ command: 'openSource', relative: button.dataset.relative, line: Number(button.dataset.line) });
}));
</script>
</body></html>`;
}

module.exports = { normalizeReport, renderReportHtml };
