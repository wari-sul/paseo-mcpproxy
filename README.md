# paseo-mcpproxy

A Paseo plugin that adds one shared [MCPProxy](https://github.com/smart-mcp-proxy/mcpproxy-go) hub to every agent that a Paseo daemon opens. Each agent gets one MCP server, `mcpproxy`, instead of a separate MCP config for each provider.

## How it works

An `agent.open.before` hook adds a streamable HTTP MCP server to every agent launch:

```ts
mcpproxy: { type: "http", url: "<your hub URL>", headers: { Authorization: "Bearer <token>" } }
```

The server is added for one launch only and is not saved on the agent, so disabling or removing the plugin removes it.

It is skipped for:
- hidden background helper agents
- history opens
- providers without MCP support (`pi` as of Paseo 0.20.3)
- an agent that already has a server named `mcpproxy`

## Setup

1. Point the plugin at your hub:
   ```bash
   printf '%s\n' 'https://mcpproxy.example.com/mcp' > ~/.paseo/mcpproxy-url
   ```
2. Create an MCPProxy agent token. Store it in a file only the daemon user can read:
   ```bash
   umask 077 && printf '%s\n' 'mcp_agt_…' > ~/.paseo/mcpproxy-token
   ```

   Optional: set these in the daemon environment.

   | Variable | Default |
   |---|---|
   | `PASEO_MCPPROXY_URL` | Unset. When set, it overrides the URL file. |
   | `PASEO_MCPPROXY_URL_FILE` | `$PASEO_HOME/mcpproxy-url` (`~/.paseo/mcpproxy-url`) |
   | `PASEO_MCPPROXY_TOKEN_FILE` | `$PASEO_HOME/mcpproxy-token` (`~/.paseo/mcpproxy-token`) |

3. Install the plugin from a local checkout:
   ```bash
   npm install && npm run typecheck
   paseo plugin install /absolute/path/to/paseo-mcpproxy
   ```

The URL and the token are read on every agent open, so changing either needs no reload. If either is missing, agents still open, without the server, and the plugin logs one warning.

## Development

```bash
npm run typecheck
paseo plugin reload paseo-mcpproxy
paseo plugin logs paseo-mcpproxy
```

Requires Paseo `>=0.20.3`.
