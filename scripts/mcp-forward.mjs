import http from "node:http";

const [listenHost, listenPort, targetHost, targetPort] =
  process.argv.slice(2);

const allowedPaths = new Set([
  "/mcp",
  "/.well-known/oauth-protected-resource/mcp"
]);

const allowedMethods = new Set([
  "GET", "POST", "DELETE"
]);

const server = http.createServer((req, res) => {
  const allowedSource =
    listenHost === "127.0.0.1"
      ? "127.0.0.1"
      : "172.27.0.2";

  if (req.socket.remoteAddress !== allowedSource) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  const path = req.url?.split("?")[0];

  if (!allowedPaths.has(path)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  if (!allowedMethods.has(req.method)) {
    res.writeHead(405);
    res.end("Method not allowed");
    return;
  }

  const upstream = http.request({
    hostname: targetHost,
    port: Number(targetPort),
    path: req.url,
    method: req.method,
    headers: req.headers
  }, response => {
    res.writeHead(response.statusCode, response.headers);
    response.pipe(res);
  });

  upstream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502);
      res.end("MCP upstream unavailable");
    } else {
      res.destroy();
    }
  });

  res.on("close", () => upstream.destroy());

  req.pipe(upstream);
});

server.listen(Number(listenPort), listenHost, () => {
  console.log(
    `MCP proxy: ${listenHost}:${listenPort}` +
    ` -> ${targetHost}:${targetPort}`
  );
});
