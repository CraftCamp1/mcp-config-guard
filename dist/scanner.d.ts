import { AnalyzeOptions, ConfigKind, ScanResult } from './types';
export declare const TOOL_VERSION = "1.1.2";
export declare const DEFAULT_IGNORED_DIRS: ReadonlySet<string>;
export interface DiscoveredFile {
    filePath: string;
    relativePath: string;
    kind: ConfigKind;
}
export interface ScanOptions extends AnalyzeOptions {
    cwd?: string;
    fix?: boolean;
    ignoredDirs?: ReadonlySet<string>;
    reportPaths?: readonly string[];
}
export declare function discoverFiles(targets: readonly string[], cwd?: string, ignoredDirs?: ReadonlySet<string>): DiscoveredFile[];
export declare function scanTargets(targets: readonly string[], options?: ScanOptions): ScanResult;
