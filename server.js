import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const deployDir = path.join(__dirname, "deploy");
const port = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

// Ordered longest-prefix-first so /erp/admin is never captured by /erp
const APP_MOUNTS = [
  { prefix: "/erp/admin", indexFile: path.join(deployDir, "erp", "admin", "index.html") },
  { prefix: "/erp", indexFile: path.join(deployDir, "erp", "index.html") },
  { prefix: "/ecurve-ai-agent", indexFile: path.join(deployDir, "ecurve-ai-agent", "index.html") },
];

function sendFile(res, filePath, isHtml = false) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const cacheControl = isHtml
    ? "no-cache"
    : filePath.includes(`${path.sep}assets${path.sep}`) ||
        filePath.includes(`${path.sep}static${path.sep}`)
      ? "public, max-age=31536000, immutable"
      : "public, max-age=3600";

  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
  });
  fs.createReadStream(filePath).pipe(res);
}

function resolveSafeFile(urlPathname) {
  const decoded = decodeURIComponent(urlPathname);
  const relative = decoded.replace(/^\/+/, "");
  const resolved = path.resolve(deployDir, relative);
  if (!resolved.startsWith(deployDir + path.sep) && resolved !== deployDir) {
    return null;
  }
  return resolved;
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Method Not Allowed");
    return;
  }

  let pathname;
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    pathname = url.pathname;
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  // Redirect bare app mounts to trailing slash
  for (const mount of APP_MOUNTS) {
    if (pathname === mount.prefix) {
      res.writeHead(301, { Location: `${mount.prefix}/` });
      res.end();
      return;
    }
  }

  // Root landing page
  if (pathname === "/" || pathname === "/index.html") {
    const rootIndex = path.join(deployDir, "index.html");
    if (fs.existsSync(rootIndex)) {
      sendFile(res, rootIndex, true);
      return;
    }
  }

  // Serve exact static file if it exists
  const candidate = resolveSafeFile(pathname);
  if (candidate && fs.existsSync(candidate)) {
    const stat = fs.statSync(candidate);
    if (stat.isFile()) {
      sendFile(res, candidate, path.extname(candidate).toLowerCase() === ".html");
      return;
    }
    if (stat.isDirectory()) {
      const dirIndex = path.join(candidate, "index.html");
      if (fs.existsSync(dirIndex)) {
        sendFile(res, dirIndex, true);
        return;
      }
    }
  }

  // Path-specific SPA fallback (longest prefix first)
  for (const mount of APP_MOUNTS) {
    if (pathname.startsWith(`${mount.prefix}/`)) {
      if (fs.existsSync(mount.indexFile)) {
        sendFile(res, mount.indexFile, true);
        return;
      }
      break;
    }
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not Found");
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Ecurve unified server listening on http://0.0.0.0:${port}`);
});
