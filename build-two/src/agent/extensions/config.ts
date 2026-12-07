/**
 * Optional MCP client (an "extra idea", not a checkpoint). Off unless MCP_SERVER is set
 * in wrangler.jsonc vars to a key of MCP_SERVERS.
 */

// Host-controlled allowlist: the server, its URL, and the only tools exposed to the model.
export const MCP_SERVERS = {
	"cloudflare-docs": {
		id: "docs",
		url: "https://docs.mcp.cloudflare.com/mcp",
		tools: ["search_cloudflare_documentation"],
	},
} as const;

export type McpServerKey = keyof typeof MCP_SERVERS;

export const isMcpServerKey = (value: unknown): value is McpServerKey =>
	typeof value === "string" && Object.hasOwn(MCP_SERVERS, value);

/** The tool name the Agents SDK gives an MCP tool: `tool_<serverId>_<toolName>`. */
export const mcpToolName = (serverId: string, tool: string) =>
	`tool_${serverId.replace(/-/g, "")}_${tool}`;
