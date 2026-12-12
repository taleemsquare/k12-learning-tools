import {
  createServer as createHttpServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer, type ServerOptions } from "./server.js";

/** Serves over standard input and output. Logs must go to stderr, never stdout. */
export async function startStdio(options: ServerOptions = {}): Promise<void> {
  await createServer(options).connect(new StdioServerTransport());
}

export interface HttpOptions extends ServerOptions {
  /** Default 3333. Use 0 for any free port. */
  port?: number;
  /** Default 127.0.0.1 (this computer only). */
  host?: string;
  /** URL path of the endpoint. Default /mcp. */
  path?: string;
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const hostnameOf = (hostHeader: string): string => {
  const h = hostHeader.trim().toLowerCase();
  return h.startsWith("[") ? h.slice(0, h.indexOf("]") + 1) : (h.split(":")[0] ?? "");
};

function send(res: ServerResponse, status: number, message: string): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }));
}

async function readJson(req: IncomingMessage, limit = 1_000_000): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new Error("too large");
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

/**
 * Serves over Streamable HTTP in stateless mode: every request gets its own server, so nothing is
 * kept between calls. Bound to this computer only by default, with Host and Origin checks that block
 * DNS rebinding from web pages. If you bind to another address, put your own authentication in front.
 */
export async function startHttp(
  options: HttpOptions = {},
): Promise<{ server: Server; url: string; close: () => Promise<void> }> {
  const host = options.host ?? "127.0.0.1";
  const path = options.path ?? "/mcp";
  const localOnly = LOCAL_HOSTS.has(host.toLowerCase()) || host === "::1";
  const http = createHttpServer(async (req, res) => {
    try {
      if (localOnly) {
        if (!LOCAL_HOSTS.has(hostnameOf(req.headers.host ?? "")))
          return send(res, 403, "Host not allowed");
        const origin = req.headers.origin;
        if (origin) {
          let ok = false;
          try {
            ok = LOCAL_HOSTS.has(`${new URL(origin).hostname.replace(/^(::1)$/, "[::1]")}`);
          } catch {
            ok = false;
          }
          if (!ok) return send(res, 403, "Origin not allowed");
        }
      }
      if (new URL(req.url ?? "/", "http://localhost").pathname !== path)
        return send(res, 404, "Not found");
      if (req.method !== "POST") {
        res.setHeader("allow", "POST");
        return send(res, 405, "Method not allowed: this server is stateless, use POST");
      }
      const body = await readJson(req);
      const server = createServer(options);
      const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      res.on("close", () => {
        void transport.close();
        void server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res, body);
    } catch {
      if (!res.headersSent) send(res, 400, "Bad request");
    }
  });
  await new Promise<void>((resolve, reject) => {
    http.once("error", reject);
    http.listen(options.port ?? 3333, host, () => resolve());
  });
  const address = http.address() as AddressInfo;
  const shown = address.family === "IPv6" ? `[${address.address}]` : address.address;
  return {
    server: http,
    url: `http://${shown}:${address.port}${path}`,
    close: () => new Promise((resolve) => http.close(() => resolve())),
  };
}
