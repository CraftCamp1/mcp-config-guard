import { AnalyzeOptions, Finding, RuleMetadata, TextEditSpec } from './types';
export declare const RULE_CATALOG: readonly RuleMetadata[];
export declare function applyTextEdits(text: string, edits: readonly TextEditSpec[]): string;
/**
 * Produces a credential-safe URL string for diagnostics by stripping userinfo,
 * query parameters, and fragments on both parsed and malformed/interpolated URLs.
 */
export declare function sanitizeUrlForDisplay(rawUrl: string): string;
export declare function analyzeDocument(filePath: string, text: string, options?: AnalyzeOptions): Finding[];
