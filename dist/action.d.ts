import { ScanResult } from './types';
export declare function formatWorkflowAnnotations(result: ScanResult): string;
export declare function buildStepSummaryMarkdown(result: ScanResult, options?: {
    includeRecommendations?: boolean;
    sarifFile?: string;
}): string;
export declare function runGitHubAction(env?: NodeJS.ProcessEnv): number;
