import { McpConfigTarget, TransportMode, VerifiedApifyServer } from './catalog';
export interface InitOptions {
    cwd?: string;
    target?: McpConfigTarget;
    servers?: readonly string[];
    transport?: TransportMode;
    outputPath?: string;
    timeoutMs?: number;
    force?: boolean;
    stdoutOnly?: boolean;
    includeStaged?: boolean;
}
export interface InitResult {
    filePath: string;
    relativePath: string;
    target: McpConfigTarget;
    transport: TransportMode;
    serversAdded: string[];
    content: string;
    findingsCount: number;
    written: boolean;
}
export declare function resolveSelectedServers(requested?: readonly string[], options?: {
    includeStaged?: boolean;
}): VerifiedApifyServer[];
export declare function scaffoldMcpConfig(options?: InitOptions): InitResult;
