// RicoBot's front door inside a GitHub codespace: what deploy/Caddyfile does on a server, for Codespaces' port forwarder.
//
// The forwarder serves https://<codespace>-<port>.app.github.dev and hands each request to this port with Host, and an
// Origin naming that address, rewritten to localhost. The server's same-origin check compares Origin with Host, and its
// loopback-trust rule must never see a forwarded request as local, so this puts the public address back in Host and in
// an Origin the forwarder rewrote, says https, and passes everything to the server's socket (OMB_TUNNEL_SOCKET), which
// the server treats as remote: a browser here must pair, exactly as behind Caddy. Any other Origin passes untouched, so
// a page on another site still fails the server's check. Streams (the event stream, WebSockets) pass through unbuffered.
//
//   node front.mjs --listen 127.0.0.1:3000 --public https://name-3000.app.github.dev \
//     --socket /tmp/ricobot/http.sock --hooks /tmp/ricobot/hooks.sock
import http from "node:http";
import net from "node:net";

function option(name, fallback) {
  const at = process.argv.indexOf(`--${name}`);
  if (at !== -1 && process.argv[at + 1]) return process.argv[at + 1];
  if (fallback !== undefined) return fallback;
  console.error(`front: --${name} is required`);
  process.exit(2);
}

const publicOrigin = new URL(option("public")).origin;
const publicHost = new URL(publicOrigin).host;
const appSocket = option("socket");
const hooksSocket = option("hooks", "");
const [listenHost, listenPort] = option("listen", "127.0.0.1:3000").split(/:(?=\d+$)/);

/** What the forwarder makes of this codespace's own address: localhost or 127.0.0.1, any port, with or without a scheme. */
const REWRITTEN_ORIGIN = /^(?:https?:\/\/)?(?:localhost|127\.0\.0\.1)(?::\d+)?$/i;
/** Proxy headers from the forwarder; this hop writes its own, as Caddy does. */
const DROPPED = new Set(["host", "origin", "x-forwarded-host", "x-forwarded-proto", "x-forwarded-for", "x-forwarded-port", "forwarded", "x-real-ip", "accept-encoding"]);

function headersFor(req) {
  const out = {};
  for (const [name, value] of Object.entries(req.headers)) if (!DROPPED.has(name)) out[name] = value;
  out.host = publicHost;
  const origin = req.headers.origin;
  if (typeof origin === "string") out.origin = REWRITTEN_ORIGIN.test(origin.trim()) ? publicOrigin : origin;
  out["x-forwarded-proto"] = "https";
  const client = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket.remoteAddress || "127.0.0.1";
  out["x-forwarded-for"] = client;
  return out;
}

const socketFor = (url = "/") => (hooksSocket && url.startsWith("/hooks/") ? hooksSocket : appSocket);

const server = http.createServer((req, res) => {
  const upstream = http.request({ socketPath: socketFor(req.url), method: req.method, path: req.url, headers: headersFor(req) }, (answer) => {
    res.writeHead(answer.statusCode ?? 502, answer.rawHeaders);
    res.flushHeaders();
    answer.pipe(res);
  });
  upstream.on("error", (error) => {
    if (res.headersSent) return res.destroy(error);
    res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    res.end("RicoBot is still starting. Wait a moment and reload.\n");
  });
  req.pipe(upstream);
});

// WebSockets: send the rewritten handshake to the server's socket, then splice the two connections.
server.on("upgrade", (req, client, head) => {
  const upstream = net.connect(socketFor(req.url), () => {
    const lines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
    for (const [name, value] of Object.entries(headersFor(req))) for (const one of [value].flat()) lines.push(`${name}: ${one}`);
    upstream.write(`${lines.join("\r\n")}\r\n\r\n`);
    if (head?.length) upstream.write(head);
    upstream.pipe(client);
    client.pipe(upstream);
  });
  const close = () => { upstream.destroy(); client.destroy(); };
  upstream.on("error", close);
  client.on("error", close);
});

server.keepAliveTimeout = 65_000;
server.requestTimeout = 0; // the event stream stays open
server.listen(Number(listenPort), listenHost, () => console.log(`RicoBot front door: http://${listenHost}:${listenPort} -> ${publicOrigin}`));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => server.close(() => process.exit(0)));
