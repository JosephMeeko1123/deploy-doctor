import { createServer } from "node:http";

const allowedOrigins = new Set(["https://app.example.test"]);

export function handleRequest(request, response) {
  if (request.url === "/healthz") {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ ok: true }));
    return;
  }

  const origin = request.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    response.setHeader("access-control-allow-origin", origin);
  }
  response.writeHead(200, { "content-type": "text/plain" });
  response.end("fixed cutover fixture");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  createServer(handleRequest).listen(Number(process.env.PORT ?? 3000));
}
