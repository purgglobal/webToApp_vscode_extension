const path = require("node:path");

async function main() {
  const [sourceDir, outputDir] = process.argv.slice(2);
  if (
    typeof sourceDir !== "string"
    || typeof outputDir !== "string"
    || path.isAbsolute(sourceDir) === false
    || path.isAbsolute(outputDir) === false
  ) {
    throw new Error("The worker requires absolute source and output paths.");
  }

  const { convert } = await import("websitetoapp");
  const report = await convert(sourceDir, outputDir);
  process.send({ type: "result", report });
}

main().catch((error) => {
  process.send({ type: "error", error: error instanceof Error ? error.message : String(error) });
  process.exitCode = 1;
});
