// Tiny static server for the NT Atlas (no dependencies). Serves this folder on http://localhost:4173 and prints the LAN address for phones.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const PORT = Number(process.env.PORT || 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const rel = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const full = normalize(join(ROOT, rel));
  return full.startsWith(ROOT) ? full : null;
}

const server = createServer(async (req, res) => {
  const full = safePath(req.url || "/");
  if (!full) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const body = await readFile(full);
    res.writeHead(200, { "Content-Type": TYPES[extname(full)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found - check the path.");
  }
});

server.listen(PORT, () => {
  console.log(`NT Atlas: http://localhost:${PORT}/`);
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`On your phone (same Wi-Fi): http://${net.address}:${PORT}/  (${name})`);
      }
    }
  }
  console.log("Ctrl+C to stop. The folder also works opened as a file (index.html) with no server.");
});
