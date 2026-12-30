const path = require("node:path");
const fs = require("node:fs");
const { fork } = require("node:child_process");
const vscode = require("vscode");
const { normalizeReport, renderReportHtml } = require("./src/report");

const COMMAND = "webtoapp.convert";

function validateFolder(uri) {
  if (!uri || uri.scheme !== "file") {
    throw new Error("Select a local folder.");
  }
  const folder = path.resolve(uri.fsPath);
  if (!folder || folder.includes("\0")) {
    throw new Error("The selected folder path is invalid.");
  }
  return folder;
}

function outputIsNotEmpty(folder) {
  try {
    return fs.statSync(folder).isDirectory() && fs.readdirSync(folder).length > 0;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

function runWorker(sourceDir, outputDir) {
  let worker;
  const promise = new Promise((resolve, reject) => {
    worker = fork(path.join(__dirname, "worker.js"), [sourceDir, outputDir], {
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    });
    let stderr = "";
    let settled = false;

    worker.stderr.on("data", (chunk) => {
      stderr = (stderr + chunk.toString()).slice(-4000);
    });
    worker.on("message", (message) => {
      if (message?.type === "result") {
        settled = true;
        resolve(message.report);
      } else if (message?.type === "error") {
        settled = true;
        reject(new Error(message.error));
      }
    });
    worker.on("error", reject);
    worker.on("exit", (code) => {
      if (!settled) {
        reject(new Error(stderr.trim() || `Conversion worker exited with code ${code}.`));
      }
    });
  });
  return { promise, get worker() { return worker; } };
}

async function selectFolder(title) {
  const [uri] = await vscode.window.showOpenDialog({
    canSelectFiles: false,
    canSelectFolders: true,
    canSelectMany: false,
    openLabel: title,
  });
  return uri ? validateFolder(uri) : undefined;
}

async function convertCommand() {
  if (!vscode.workspace.isTrusted) {
    vscode.window.showErrorMessage("WebsiteToApp conversion requires Workspace Trust.");
    return;
  }

  const sourceDir = await selectFolder("Select source folder");
  if (!sourceDir) return;
  const outputDir = await selectFolder("Select output folder");
  if (!outputDir) return;

  if (path.resolve(sourceDir) === path.resolve(outputDir)) {
    vscode.window.showErrorMessage("Source and output folders must be different.");
    return;
  }

  if (outputIsNotEmpty(outputDir)) {
    const answer = await vscode.window.showWarningMessage(
      `Output folder "${outputDir}" is not empty. Overwrite its contents?`,
      { modal: true },
      "Overwrite",
    );
    if (answer !== "Overwrite") return;
  }

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: "Converting to React Native",
      cancellable: true,
    },
    async (progress, token) => {
      progress.report({ increment: 0, message: "Starting isolated conversion worker" });
      const conversion = runWorker(sourceDir, outputDir);
      token.onCancellationRequested(() => {
        const worker = conversion.worker;
        if (worker) worker.kill();
      });

      try {
        const report = await conversion.promise;
        progress.report({ increment: 100, message: "Conversion complete" });
        showReport(sourceDir, outputDir, report);
      } catch (error) {
        if (token.isCancellationRequested) {
          vscode.window.showInformationMessage("Conversion cancelled.");
          return;
        }
        throw error;
      }
    },
  );
}

function showReport(sourceDir, outputDir, report) {
  const normalized = normalizeReport(report, sourceDir);
  const panel = vscode.window.createWebviewPanel(
    "webtoapp.report",
    "WebsiteToApp Conversion Report",
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [vscode.Uri.file(sourceDir)],
    },
  );

  panel.webview.html = renderReportHtml(normalized);
  panel.webview.onDidReceiveMessage(async (message) => {
    if (message?.command !== "openSource") return;
    const relative = message.relative;
    const line = message.line;
    if (
      typeof relative !== "string"
      || !/^[1-9]\d*$/.test(String(line))
      || path.isAbsolute(relative)
    ) {
      return;
    }
    const target = path.resolve(sourceDir, relative);
    const relativeTarget = path.relative(sourceDir, target);
    if (relativeTarget.startsWith("..") || path.isAbsolute(relativeTarget)) return;
    const uri = vscode.Uri.file(target);
    const document = await vscode.workspace.openTextDocument(uri);
    const editor = await vscode.window.showTextDocument(document);
    editor.selection = new vscode.Selection(line - 1, 0, line - 1, 0);
    editor.revealRange(new vscode.Range(line - 1, 0, line - 1, 0));
  });

  panel.webview.postMessage({ command: "setOutput", outputDir });
}

function activate(context) {
  context.subscriptions.push(
    vscode.commands.registerCommand(COMMAND, () => convertCommand()),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
