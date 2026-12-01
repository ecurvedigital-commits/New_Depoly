import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const apps = [
  { name: "EcurveEmp (ERP)", dir: path.join(rootDir, "EcurveEmp", "ecurve-employee") },
  { name: "Ecurve-admin (ERP Admin)", dir: path.join(rootDir, "Ecurve-admin", "ecurve-admin") },
  { name: "Ecurve_ai_Agent (AI Agent)", dir: path.join(rootDir, "Ecurve_ai_Agent", "ai-lead-dashboard") },
];

for (const app of apps) {
  console.log(`\n==> Installing dependencies for ${app.name}...`);
  const hasLockfile = fs.existsSync(path.join(app.dir, "package-lock.json"));
  if (hasLockfile) {
    try {
      execSync("npm ci --no-audit --no-fund", { cwd: app.dir, stdio: "inherit" });
      continue;
    } catch {
      console.log(`\n==> npm ci failed for ${app.name}; falling back to npm install...`);
    }
  }
  execSync("npm install --no-audit --no-fund", { cwd: app.dir, stdio: "inherit" });
}

console.log("\nAll application dependencies installed successfully.");
