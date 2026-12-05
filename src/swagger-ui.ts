import { IncomingMessage, ServerResponse } from "http";
import fs from "node:fs";
import path from "node:path";
import { getAbsoluteFSPath } from "swagger-ui-dist";
import { swaggerSpec } from "./swagger";

const swaggerUiPath = getAbsoluteFSPath();

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".png": "image/png",
};

/**
 * Handles /swagger.json and /docs routes.
 * Returns true if the request was handled, false otherwise.
 */
export function handleSwaggerRequest(
  pathname: string,
  res: ServerResponse<IncomingMessage>,
): boolean {
  // 1. Serve raw OpenAPI JSON
  if (pathname === "/swagger.json") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(swaggerSpec));
    return true;
  }

  // 2. Redirect /docs -> /docs/ so relative CSS/JS assets resolve
  if (pathname === "/docs") {
    res.writeHead(302, { Location: "/docs/" });
    res.end();
    return true;
  }

  // 3. Serve Swagger UI files
  if (pathname.startsWith("/docs/")) {
    const fileName =
      pathname === "/docs/" ? "index.html" : pathname.replace("/docs/", "");

    if (fileName === "swagger-initializer.js") {
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end(`
        window.onload = function() {
          window.ui = SwaggerUIBundle({
            url: "/swagger.json",
            dom_id: '#swagger-ui',
            presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
            layout: "StandaloneLayout"
          });
        };
      `);
      return true;
    }

    const resolvedPath = path.resolve(swaggerUiPath, fileName);
    if (
      resolvedPath.startsWith(path.resolve(swaggerUiPath) + path.sep) &&
      fs.existsSync(resolvedPath)
    ) {
      const ext = path.extname(resolvedPath);
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "text/plain" });
      fs.createReadStream(resolvedPath).pipe(res);
      return true;
    }
  }

  return false;
}
