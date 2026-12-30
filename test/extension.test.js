const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { fork } = require("node:child_process");

function convertFixture(sourceName) {
  const root = path.resolve(__dirname);
  const sourceDir = path.join(root, "fixtures", sourceName);
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), "webtoapp-test-"));
  return new Promise((resolve, reject) => {
    const child = fork(path.join(root, "..", "worker.js"), [sourceDir, outputDir], {
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });
    child.on("message", (message) => {
      if (message.type === "result") resolve({ report: message.report, outputDir });
      if (message.type === "error") reject(new Error(message.error));
    });
    child.on("error", reject);
  });
}

test("converts an HTML sample in the worker", async () => {
  const { report, outputDir } = await convertFixture("html");
  assert.ok(report.generatedFiles.length > 0);
  assert.ok(fs.existsSync(path.join(outputDir, "package.json")));
});

test("converts a React sample in the worker", async () => {
  const { report, outputDir } = await convertFixture("react");
  assert.ok(report.generatedFiles.length > 0);
  assert.ok(fs.existsSync(path.join(outputDir, "package.json")));
});
