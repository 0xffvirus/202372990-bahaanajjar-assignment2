// Minimal static file server for local preview and Playwright tests.
// No dependencies: node scripts/serve.mjs [port]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const rootPrefix = root.endsWith(sep) ? root : root + sep;
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
// Only the site itself is served: never .git, node_modules, tests, or docs.
const allowed = /^\/(?:[\w-]+\.html|(?:css|js|assets)\/.+)?$/;
const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);

createServer(async (request, response) => {
  // Reject other Host headers so a DNS-rebinding page can't read local files.
  if (!hosts.has(request.headers.host)) {
    response.writeHead(421).end("Misdirected request");
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }
  const path = normalize(join(root, pathname));
  // Refuse paths that escape the project folder (e.g. /../) or aren't site files.
  if (!path.startsWith(rootPrefix) || !allowed.test(pathname) || pathname.includes("/.")) {
    response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
    return;
  }
  const file = pathname === "/" ? join(root, "index.html") : path;
  try {
    const body = await readFile(file);
    response.writeHead(200, {
      "Content-Type": types[extname(file)] ?? "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
}).listen(port, "127.0.0.1", () =>
  console.log(`Serving http://127.0.0.1:${port}`),
);
