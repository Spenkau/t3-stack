import fs from "node:fs";
import readline from "node:readline";

const token = fs.readFileSync("/run/core-ws-token", "utf8").trim();

const ws = new WebSocket(
  process.env.CODEX_APP_SERVER_URL || "ws://codex-core-test:39003/",
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);

const pending = [];
let connected = false;
let closing = false;

const timer = setTimeout(() => {
  console.error("App Server connection timeout");
  process.exit(1);
}, 10000);

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
  terminal: false
});

rl.on("line", line => {
  if (!line.trim()) return;

  if (connected) {
    ws.send(line);
  } else {
    pending.push(line);
  }
});

ws.addEventListener("open", () => {
  clearTimeout(timer);
  connected = true;

  for (const line of pending) {
    ws.send(line);
  }

  pending.length = 0;
});

ws.addEventListener("message", event => {
  process.stdout.write(event.data + "\n");
});

ws.addEventListener("error", () => {
  if (!closing) {
    console.error("App Server WebSocket error");
    process.exit(1);
  }
});

ws.addEventListener("close", event => {
  clearTimeout(timer);
  process.exit(closing || event.code === 1000 ? 0 : 1);
});

function shutdown() {
  closing = true;
  ws.close();
  setTimeout(() => process.exit(0), 2000).unref();
}

rl.on("close", shutdown);
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
