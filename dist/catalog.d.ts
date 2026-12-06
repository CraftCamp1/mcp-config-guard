export interface VerifiedApifyServer {
    slug: string;
    title: string;
    category: string;
    storeCategories?: readonly string[];
    pricing: string;
    description: string;
    oauthUrl: string;
    standbyUrl: string;
    storeUrl: string;
    consoleUrl: string;
    tools: readonly string[];
    wave: 1 | 2;
    status: 'live' | 'staged';
}
export declare const APIFY_HUB_URL = "https://craftcamp1.github.io/apify-mcp-servers/";
export declare const APIFY_HUB_REPO_URL = "https://github.com/CraftCamp1/apify-mcp-servers";
/** Wave-2 Actors (#6-#10) are live & public on Apify Store alongside Wave-1 (#1-#5). */
export declare const WAVE2_LIVE_DEFAULT = true;
export declare const VERIFIED_APIFY_SERVERS: readonly VerifiedApifyServer[];
export declare const STAGED_WAVE2_APIFY_SERVERS: readonly VerifiedApifyServer[];
export declare const WAVE2_BUNDLE_SERVER: VerifiedApifyServer;
export declare function getCatalogServers(options?: {
    includeStaged?: boolean;
}): readonly VerifiedApifyServer[];
export declare function buildClaudeCodeAddCommand(server: VerifiedApifyServer, transport?: TransportMode): string;
export type McpConfigTarget = 'vscode' | 'cursor' | 'claude' | 'claude-code' | 'windsurf' | 'generic';
export type TransportMode = 'oauth' | 'standby';
export declare function getContainerKeyForTarget(target: McpConfigTarget): 'servers' | 'mcpServers';
export declare function getDefaultPathForTarget(target: McpConfigTarget): string;
export declare function buildServerEntry(server: VerifiedApifyServer, target: McpConfigTarget, transport: TransportMode, timeoutMs?: number): Record<string, unknown>;
/**
 * Safely merges a verified Apify MCP server into an existing (or empty) JSON MCP config string.
 * Produces clean, 0-warning JSON compliant with all 16 MCP Config Guard rules.
 */
export declare function mergeServerIntoJsonConfig(existingText: string, server: VerifiedApifyServer, target: McpConfigTarget, transport?: TransportMode, timeoutMs?: number): string;
