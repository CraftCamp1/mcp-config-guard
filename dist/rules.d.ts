import { AnalyzeOptions, Finding, RuleMetadata, TextEditSpec } from './types';
export declare const RULE_CATALOG: readonly RuleMetadata[];
export declare function applyTextEdits(text: string, edits: readonly TextEditSpec[]): string;
export declare function analyzeDocument(filePath: string, text: string, options?: AnalyzeOptions): Finding[];
