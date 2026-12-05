import { AnalyzeOptions, Finding } from './types';
export interface FixContentResult {
    text: string;
    changed: boolean;
    fixesApplied: number;
    passes: number;
    remainingFindings: Finding[];
}
/**
 * Iteratively applies preferred safe Quick Fixes without overlapping offsets,
 * re-analyzing between passes so chained fixes (e.g. MCP006 trailing comma +
 * MCP004 timeout, or MCP008 http->https + MCP009 credential strip) resolve cleanly.
 */
export declare function applySafeFixes(filePath: string, text: string, options?: AnalyzeOptions, maxPasses?: number): FixContentResult;
