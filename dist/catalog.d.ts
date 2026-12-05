export interface VerifiedApifyServer {
    slug: string;
    title: string;
    category: string;
    pricing: string;
    description: string;
    oauthUrl: string;
    standbyUrl: string;
    storeUrl: string;
    tools: readonly string[];
}
export declare const APIFY_HUB_URL = "https://craftcamp1.github.io/apify-mcp-servers/";
export declare const APIFY_HUB_REPO_URL = "https://github.com/CraftCamp1/apify-mcp-servers";
export declare const VERIFIED_APIFY_SERVERS: readonly VerifiedApifyServer[];
export declare function buildClaudeCodeAddCommand(server: VerifiedApifyServer): string;
export type McpConfigTarget = 'vscode' | 'cursor' | 'claude' | 'windsurf' | 'generic';
export type TransportMode = 'oauth' | 'standby';
export declare function getContainerKeyForTarget(target: McpConfigTarget): 'servers' | 'mcpServers';
export declare function getDefaultPathForTarget(target: McpConfigTarget): string;
export declare function buildServerEntry(server: VerifiedApifyServer, target: McpConfigTarget, transport: TransportMode, timeoutMs?: number): Record<string, unknown>;
/**
 * Safely merges a verified Apify MCP server into an existing (or empty) JSON MCP config string.
 * Produces clean, 0-warning JSON compliant with all 16 MCP Config Guard rules.
 */
export declare function mergeServerIntoJsonConfig(existingText: string, server: VerifiedApifyServer, target: McpConfigTarget, transport?: TransportMode, timeoutMs?: number): string;
