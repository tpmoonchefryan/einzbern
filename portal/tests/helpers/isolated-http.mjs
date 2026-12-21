// SPDX-License-Identifier: Apache-2.0
// Only tests import this. During isolated proof the network guard stays installed.
// HTTP parsers consume bytes over private inherited IPC, never TCP or DNS.
import { ClientRequest, Server, request as nativeRequest } from "node:http";
import { createServer } from "node:net";
import { Duplex, duplexPair } from "node:stream";
import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import { createInterface } from "node:readline";
import { basename } from "node:path";

const offline = globalThis.__TCRN_OFFLINE_GUARD__ === true;
const origins = new Map();
const self = import.meta.url;
const origin = port => "http://127.0.0.1:" + port;

function configure(socket) {
  socket.setTimeout = socket.setNoDelay = socket.setKeepAlive = () => socket;
  return socket;
}

// One channel per child; preserve partial writes, aborts and separate connections.
function bridge(peer, accept) {
  const sockets = new Map();
  function open(id) {
    const socket = configure(new Duplex({
      read() {},
      write(chunk, _, done) { peer.send({ id, bytes: chunk }, done); },
      final(done) { peer.send({ id, end: true }, done); },
    }));
    sockets.set(id, socket);
    socket.on("close", () => sockets.delete(id));
    return socket;
  }
  peer.on("message", ({ id, bytes, end, begin }) => {
    if (begin && accept) accept(open(id));
    else sockets.get(id)?.push(end ? null : bytes);
  });
  peer.once("disconnect", () => {
    for (const socket of sockets.values()) socket.destroy();
  });
  return () => {
    const id = randomUUID();
    peer.send({ id, begin: true });
    return open(id);
  };
}

// Shell launchers inherit stdin/stdout, but no Node IPC descriptor. Keep
// the same framed byte stream over those anonymous pipes, separate from the
// single JSON listening announcement on stdout.
function stdioPeer(input, output) {
  const peer = new EventEmitter();
  const lines = createInterface({ input });
  lines.on("line", line => {
    if (!line.startsWith("HTTP-IPC ")) return;
    const event = JSON.parse(line.slice(9));
    if (event.bytes) event.bytes = Buffer.from(event.bytes, "base64");
    peer.emit("message", event);
  });
  lines.once("close", () => peer.emit("disconnect"));
  peer.send = (message, done) => output.write("HTTP-IPC " + JSON.stringify({
    ...message, bytes: message.bytes?.toString("base64"),
  }) + "\n", done);
  return peer;
}

export function launcherOptions(options) {
  if (!offline) return options;
  const { env } = isolatedSpawn(["portal.mjs"], options).options;
  const flags = [env.NODE_OPTIONS, "--import=" + self].filter(Boolean).join(" ");
  return { ...options, env: { ...env, NODE_OPTIONS: flags, EM_PORTAL_STDIO: "1" }, stdio: ["pipe", "pipe", "pipe"] };
}

// Preserve the real OS address-in-use error using an exclusive local IPC name.
// The reservation carries no HTTP traffic. Only the inherited channel reaches HTTP.
if (offline && process.env.EM_PORTAL_FIXTURE_NAME && basename(process.argv[1] ?? "") === "portal.mjs") {
  Server.prototype.listen = function (port, host, ready) {
    if (host !== "127.0.0.1") throw Error("Unexpected test bind");
    const reservation = createServer(socket => socket.destroy());
    reservation.once("error", error => this.emit("error", error));
    reservation.listen(process.env.EM_PORTAL_FIXTURE_NAME, () => {
      const channel = process.env.EM_PORTAL_STDIO ? stdioPeer(process.stdin, process.stdout) : process;
      if (!channel.send) throw Error("No inherited portal channel");
      bridge(channel, socket => this.emit("connection", socket));
      channel.once("disconnect", () => reservation.close());
      this.address = () => ({ port: port || 10000 + process.pid % 50000 });
      ready();
    });
    return this;
  };
}

export function isolatedSpawn(args, options) {
  if (!offline || basename(args[args[0] === "--import" ? 2 : 0] ?? "") !== "portal.mjs") return { args, options };
  const name = process.platform === "win32" ? "\\\\.\\pipe\\em-" + randomUUID() : "/tmp/em-" + randomUUID();
  return { args: ["--import", self, ...args], options: {
    ...options, serialization: "advanced", stdio: ["ignore", "pipe", "pipe", "ipc"],
    env: { ...(options.env ?? process.env), EM_PORTAL_FIXTURE_NAME: name },
  } };
}

export function registerChild(child, url, options) {
  if (!offline || !options.env?.EM_PORTAL_FIXTURE_NAME) return;
  const key = new URL(url).origin;
  const channel = options.env.EM_PORTAL_STDIO ? stdioPeer(child.stdout, child.stdin) : child;
  origins.set(key, { connect: bridge(channel), name: options.env.EM_PORTAL_FIXTURE_NAME });
  child.once("close", () => origins.delete(key));
}

export function busyListener(url, args, env) {
  if (!offline) return args;
  env.EM_PORTAL_FIXTURE_NAME = origins.get(new URL(url).origin).name;
  return ["--import", self, ...args];
}

export function listenFixture(server) {
  if (!offline) throw Error("Offline fixture only");
  const port = 30000;
  const key = origin(port);
  origins.set(key, { connect() {
    const [client, remote] = duplexPair();
    server.emit("connection", configure(remote));
    return configure(client);
  } });
  server.address = () => ({ port });
  server.close = done => { origins.delete(key); done(); };
  queueMicrotask(() => server.emit("listening"));
}

export function httpRequest(target, options, callback) {
  if (!offline) return nativeRequest(target, options, callback);
  const local = origins.get(target.origin);
  if (!local) throw Error("Unregistered test origin");
  return new ClientRequest(target, { ...options, createConnection: local.connect }, callback);
}

export async function portalFetch(input, options) {
  if (!offline) return globalThis.fetch(input, options);
  const req = new Request(input, options);
  const payload = req.body ? Buffer.from(await req.arrayBuffer()) : null;
  const headers = Object.fromEntries(req.headers);
  if (payload) headers["content-length"] = String(payload.length);
  return new Promise((resolve, reject) => {
    const client = httpRequest(new URL(req.url), { method: req.method, headers }, response => {
      const chunks = [];
      response.on("data", chunk => chunks.push(chunk));
      response.on("error", reject);
      response.on("end", () => {
        const status = response.statusCode;
        const body = [204, 205, 304].includes(status) ? null : Buffer.concat(chunks);
        resolve(new Response(body, { status, headers: response.headers }));
      });
    });
    client.on("error", reject);
    client.end(payload);
  });
}

export function routeBrowser(browser) {
  if (!offline || !browser.newContext) return browser;
  const create = browser.newContext.bind(browser);
  browser.newContext = async options => {
    const context = await create({ ...options, serviceWorkers: "block" });
    await context.route("**/*", async route => {
      const req = route.request();
      if (!origins.has(new URL(req.url()).origin)) return route.abort("blockedbyclient");
      const page = req.frame().page();
      let response;
      try {
        response = await portalFetch(req.url(), { method: req.method(), headers: req.headers(), body: req.postDataBuffer() });
      } catch (error) {
        // A closed tab has already cancelled its outstanding reads. Never
        // suppress a transport error for a live tab.
        if (page.isClosed() && error.code === "ECONNRESET") return;
        throw error;
      }
      const headers = Object.fromEntries(response.headers);
      delete headers["transfer-encoding"];
      await route.fulfill({ status: response.status, headers, body: Buffer.from(await response.arrayBuffer()) });
    });
    return context;
  };
  return browser;
}
