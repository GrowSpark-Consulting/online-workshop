// Copies the pdf.js worker into /public so the brochure viewer can load it
// from the same origin (no CDN dependency). Runs automatically after install.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
try {
  const pdfjsDir = dirname(require.resolve("pdfjs-dist/package.json", { paths: [dirname(require.resolve("react-pdf"))] }));
  const src = join(pdfjsDir, "build", "pdf.worker.min.mjs");
  if (!existsSync("public")) mkdirSync("public");
  copyFileSync(src, join("public", "pdf.worker.min.mjs"));
  console.log("[postinstall] Copied pdf.worker.min.mjs to /public");
} catch (err) {
  console.warn("[postinstall] Could not copy pdf.js worker:", err.message);
}
