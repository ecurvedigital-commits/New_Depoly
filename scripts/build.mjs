import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const deployDir = path.join(rootDir, "deploy");

const apps = [
  {
    name: "EcurveEmp (ERP)",
    dir: path.join(rootDir, "EcurveEmp", "ecurve-employee"),
    env: {},
    verifyFile: path.join(deployDir, "erp", "index.html"),
  },
  {
    name: "Ecurve-admin (ERP Admin)",
    dir: path.join(rootDir, "Ecurve-admin", "ecurve-admin"),
    env: {},
    verifyFile: path.join(deployDir, "erp", "admin", "index.html"),
  },
  {
    name: "Ecurve_ai_Agent (AI Agent)",
    dir: path.join(rootDir, "Ecurve_ai_Agent", "ai-lead-dashboard"),
    env: {
      PUBLIC_URL: "/ecurve-ai-agent",
      BUILD_PATH: path.join(deployDir, "ecurve-ai-agent"),
    },
    verifyFile: path.join(deployDir, "ecurve-ai-agent", "index.html"),
  },
];

function ensureDependencies(app) {
  const nodeModulesPath = path.join(app.dir, "node_modules");
  if (!fs.existsSync(nodeModulesPath)) {
    console.log(`\n==> node_modules missing for ${app.name}; installing dependencies...`);
    const hasLockfile = fs.existsSync(path.join(app.dir, "package-lock.json"));
    if (hasLockfile) {
      try {
        execSync("npm ci --no-audit --no-fund", { cwd: app.dir, stdio: "inherit" });
        return;
      } catch {
        console.log(`\n==> npm ci failed for ${app.name}; falling back to npm install...`);
      }
    }
    execSync("npm install --no-audit --no-fund", { cwd: app.dir, stdio: "inherit" });
  }
}

fs.mkdirSync(deployDir, { recursive: true });

for (const app of apps) {
  ensureDependencies(app);
  console.log(`\n==> Building ${app.name}...`);
  execSync("npm run build", {
    cwd: app.dir,
    stdio: "inherit",
    env: {
      ...process.env,
      ...app.env,
    },
  });
}

const landingHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Ecurve Portal</title>
    <style>
      body {
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background: #0f172a;
        color: #f8fafc;
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }
      .container {
        max-width: 640px;
        width: 100%;
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 16px;
        padding: 32px;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
      }
      h1 {
        margin: 0 0 8px;
        font-size: 1.5rem;
      }
      p {
        margin: 0 0 24px;
        color: #94a3b8;
      }
      .links {
        display: grid;
        gap: 12px;
      }
      a {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 20px;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 10px;
        color: #f8fafc;
        text-decoration: none;
        font-weight: 600;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      a:hover {
        border-color: #38bdf8;
        background: #172554;
      }
      span.path {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.875rem;
        color: #38bdf8;
      }
    </style>
  </head>
  <body>
    <main class="container">
      <h1>Ecurve Applications</h1>
      <p>Select an application to continue:</p>
      <nav class="links">
        <a href="/erp/">
          <span>Ecurve ERP (Employee)</span>
          <span class="path">/erp/</span>
        </a>
        <a href="/erp/admin/">
          <span>Ecurve ERP Admin</span>
          <span class="path">/erp/admin/</span>
        </a>
        <a href="/ecurve-ai-agent/">
          <span>Ecurve AI Agent</span>
          <span class="path">/ecurve-ai-agent/</span>
        </a>
      </nav>
    </main>
  </body>
</html>
`;

fs.writeFileSync(path.join(deployDir, "index.html"), landingHtml, "utf8");

const htaccess = `Options -MultiViews
RewriteEngine On

# Redirect bare app prefixes to trailing slash
RewriteRule ^erp$ /erp/ [R=301,L]
RewriteRule ^erp/admin$ /erp/admin/ [R=301,L]
RewriteRule ^ecurve-ai-agent$ /ecurve-ai-agent/ [R=301,L]

# Serve existing files and directories directly
RewriteCond %{REQUEST_FILENAME} -f [OR]
RewriteCond %{REQUEST_FILENAME} -d
RewriteRule ^ - [L]

# Longest-prefix-first SPA fallbacks
RewriteRule ^erp/admin(/.*)?$ /erp/admin/index.html [L]
RewriteRule ^erp(/.*)?$ /erp/index.html [L]
RewriteRule ^ecurve-ai-agent(/.*)?$ /ecurve-ai-agent/index.html [L]
`;

fs.writeFileSync(path.join(deployDir, ".htaccess"), htaccess, "utf8");

// Verify all three builds exist and were not overwritten
for (const app of apps) {
  if (!fs.existsSync(app.verifyFile)) {
    throw new Error(`Build verification failed: missing ${app.verifyFile}`);
  }
}

console.log("\nBuild complete! Verified outputs in deploy/:");
console.log("  - deploy/index.html");
console.log("  - deploy/.htaccess");
console.log("  - deploy/erp/index.html");
console.log("  - deploy/erp/admin/index.html");
console.log("  - deploy/ecurve-ai-agent/index.html");
