export type Severity = 'error' | 'warning' | 'info';
export type RuleId = 'MCP001' | 'MCP002' | 'MCP003' | 'MCP004' | 'MCP005' | 'MCP006' | 'MCP007' | 'MCP008' | 'MCP009' | 'MCP010' | 'MCP011' | 'MCP012' | 'MCP013' | 'MCP014' | 'MCP015' | 'MCP016';
export type ConfigKind = 'vscode-mcp-json' | 'cursor-mcp-json' | 'claude-desktop-json' | 'windsurf-mcp-json' | 'generic-mcp-json' | 'mcp-yaml' | 'agent-instructions';
export interface Position {
    /** 0-based line index */
    line: number;
    /** 0-based column index */
    character: number;
}
export interface TextRange {
    start: Position;
    end: Position;
    startOffset: number;
    endOffset: number;
}
export interface TextEditSpec {
    startOffset: number;
    endOffset: number;
    newText: string;
}
export interface QuickFixSpec {
    title: string;
    isPreferred?: boolean;
    edits: TextEditSpec[];
}
export interface Finding {
    ruleId: RuleId;
    severity: Severity;
    title: string;
    message: string;
    range: TextRange;
    quickFixes: QuickFixSpec[];
    serverName?: string;
}
export interface AnalyzeOptions {
    disabledRules?: ReadonlySet<string> | readonly string[];
    defaultTimeoutMs?: number;
    kindOverride?: ConfigKind;
}
export interface ConfigProperty {
    key: string;
    keyStart: number;
    keyEnd: number;
    value: ConfigNode;
    entryStart: number;
    entryEnd: number;
}
export interface ConfigNode {
    type: 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';
    value?: string | number | boolean | null;
    raw?: string;
    startOffset: number;
    endOffset: number;
    properties?: ConfigProperty[];
    items?: ConfigNode[];
}
export interface ParseErrorInfo {
    message: string;
    startOffset: number;
    endOffset: number;
    isTrailingComma?: boolean;
}
export interface ParsedConfigDocument {
    root: ConfigNode | null;
    errors: ParseErrorInfo[];
}
export interface RuleMetadata {
    id: RuleId;
    title: string;
    defaultSeverity: Severity;
    category: 'security' | 'supply-chain' | 'reliability' | 'syntax' | 'compatibility' | 'agent-safety';
    description: string;
}
export type OutputFormat = 'text' | 'json' | 'sarif';
export type FailOnLevel = 'error' | 'warning' | 'none';
export interface FileScanResult {
    /** Absolute file path on disk */
    filePath: string;
    /** Normalized POSIX path relative to scan root (or cwd) */
    relativePath: string;
    kind: ConfigKind;
    findings: Finding[];
    fixesApplied: number;
}
export interface ScanSummary {
    filesScanned: number;
    filesWithFindings: number;
    errors: number;
    warnings: number;
    info: number;
    totalFindings: number;
    fixesApplied: number;
}
export interface ScanResult {
    version: string;
    cwd: string;
    files: FileScanResult[];
    summary: ScanSummary;
}
