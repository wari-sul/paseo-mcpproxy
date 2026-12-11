import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { PluginServerContext } from "@getpaseo/plugin/server";

// Adds the shared MCPProxy hub to every agent this daemon opens.
// Launch-only: nothing is saved on the agent, so removing the plugin removes the server.

const SERVER_NAME = "mcpproxy";
const PASEO_HOME = process.env.PASEO_HOME ?? join(homedir(), ".paseo");
const URL_FILE = process.env.PASEO_MCPPROXY_URL_FILE ?? join(PASEO_HOME, "mcpproxy-url");
const TOKEN_FILE = process.env.PASEO_MCPPROXY_TOKEN_FILE ?? join(PASEO_HOME, "mcpproxy-token");

// Providers whose Paseo adapter reports supportsMcpServers: false (Paseo 0.20.3).
// Passing mcpServers to them fails the open, so they are skipped.
const NO_MCP_PROVIDERS = new Set(["pi"]);

async function readTrimmed(path: string): Promise<string | null> {
  try {
    const value = (await readFile(path, "utf8")).trim();
    return value.length > 0 ? value : null;
  } catch {
    return null;
  }
}

// PASEO_MCPPROXY_URL wins; otherwise the first line of the URL file.
async function readUrl(): Promise<string | null> {
  const fromEnv = process.env.PASEO_MCPPROXY_URL?.trim();
  if (fromEnv) return fromEnv;
  return (await readTrimmed(URL_FILE))?.split(/\r?\n/)[0]?.trim() || null;
}

export default function contribute(server: PluginServerContext) {
  let warned = false;

  server.addHook("agent.open.before", async ({ request }) => {
    if (request.purpose === "history") return; // history opens ignore MCP servers
    if (request.background) return; // Paseo's hidden helper agents don't need the hub
    if (NO_MCP_PROVIDERS.has(request.provider)) return;
    if (request.mcpServers?.[SERVER_NAME]) return; // never collide with an existing entry

    // Read on every open, so changing the URL or rotating the token needs no reload.
    const [url, token] = await Promise.all([readUrl(), readTrimmed(TOKEN_FILE)]);
    if (!url || !token) {
      if (!warned) {
        const missing = [!url && `URL (PASEO_MCPPROXY_URL or ${URL_FILE})`, !token && `token (${TOKEN_FILE})`]
          .filter(Boolean)
          .join(" and ");
        console.error(`[mcpproxy] missing ${missing}; agents open without the MCPProxy server`);
        warned = true;
      }
      return; // never block an agent from opening
    }
    warned = false;

    return {
      ...request,
      mcpServers: {
        ...request.mcpServers,
        [SERVER_NAME]: {
          type: "http",
          url,
          headers: { Authorization: `Bearer ${token}` },
        },
      },
    };
  });

  console.log(`[mcpproxy] ready (URL: PASEO_MCPPROXY_URL or ${URL_FILE}; token: ${TOKEN_FILE})`);
  return () => {};
}
