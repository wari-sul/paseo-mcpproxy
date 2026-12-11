# MCPProxy

Adds one remote MCP server, named `mcpproxy`, to every agent that this Paseo daemon opens. The server is your shared MCPProxy hub.

## How it works

An `agent.open.before` hook adds a streamable HTTP MCP server to each agent launch. It sends an `Authorization: Bearer` header with the MCPProxy agent token. The server is added for one launch only and is not saved on the agent, so disabling or removing the plugin removes it from agents.

It is not added to:
- hidden background helper agents
- history opens
- providers without MCP support (Pi)
- an agent that already has a server named `mcpproxy`

## Setup

Set the hub URL in `PASEO_MCPPROXY_URL`, or put it in `~/.paseo/mcpproxy-url`, for example `https://mcpproxy.example.com/mcp`. Put an MCPProxy agent token in `~/.paseo/mcpproxy-token` (mode 600). Both files are read on every agent open, so changing either needs no reload. To use other file paths, set `PASEO_MCPPROXY_URL_FILE` or `PASEO_MCPPROXY_TOKEN_FILE`.

If the URL or the token is missing, agents still open, without the server, and the plugin logs one warning.

## Data

The plugin itself sends nothing anywhere. It passes the URL and token to the agent's provider, which connects to MCPProxy.
