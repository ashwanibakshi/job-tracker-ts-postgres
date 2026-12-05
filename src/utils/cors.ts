import { IncomingMessage, ServerResponse } from "http";

export function enableCors(
  req: IncomingMessage,
  res: ServerResponse<IncomingMessage>,
): boolean {
  // Allow requests from any origin (or replace '*' with 'http://localhost:5173' in production)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With",
  );

  // Handle browser preflight (OPTIONS) requests immediately
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return true;
  }

  return false;
}
