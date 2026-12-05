#!/usr/bin/env node
import { FailOnLevel, ScanSummary } from './types';
export interface CliIo {
    stdout: (text: string) => void;
    stderr: (text: string) => void;
    cwd: string;
}
export declare function computeExitCode(summary: ScanSummary, failOn: FailOnLevel): number;
export declare function runCli(argv: readonly string[], io?: CliIo): number;
