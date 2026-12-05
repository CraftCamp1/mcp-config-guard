"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.runGitHubAction = runGitHubAction;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const cli_1 = require("./cli");
const formatters_1 = require("./formatters");
const scanner_1 = require("./scanner");
function appendGithubOutput(outputFile, pairs) {
    if (!outputFile)
        return;
    const lines = Object.entries(pairs).map(([k, v]) => `${k}=${v}`);
    fs.appendFileSync(outputFile, lines.join('\n') + '\n', 'utf8');
}
function appendStepSummary(summaryFile, result) {
    if (!summaryFile)
        return;
    const s = result.summary;
    const lines = [
        '## MCP Config Guard Results',
        '',
        `| Metric | Count |`,
        `| :--- | ---: |`,
        `| Files scanned | ${s.filesScanned} |`,
        `| Errors | ${s.errors} |`,
        `| Warnings | ${s.warnings} |`,
        `| Auto-fixed | ${s.fixesApplied} |`,
        '',
    ];
    if (s.totalFindings > 0) {
        lines.push('| File | Line | Severity | Rule | Message |');
        lines.push('| :--- | ---: | :--- | :--- | :--- |');
        for (const file of result.files) {
            for (const f of file.findings) {
                const safeMsg = f.message.replace(/\|/g, '\\|');
                lines.push(`| \`${file.relativePath}\` | ${f.range.start.line + 1} | ${f.severity} | \`${f.ruleId}\` | ${safeMsg} |`);
            }
        }
        lines.push('');
    }
    fs.appendFileSync(summaryFile, lines.join('\n') + '\n', 'utf8');
}
function runGitHubAction(env = process.env) {
    const rawPaths = (env.INPUT_PATH ?? '.').trim();
    const targets = rawPaths
        .split(/[\r\n]+/)
        .map((p) => p.trim())
        .filter(Boolean);
    const rawFormat = (env.INPUT_FORMAT ?? 'text').trim().toLowerCase();
    const format = rawFormat === 'json' || rawFormat === 'sarif' ? rawFormat : 'text';
    const rawFailOn = (env.INPUT_FAIL_ON ?? 'error').trim().toLowerCase();
    const failOn = rawFailOn === 'warning' || rawFailOn === 'none' ? rawFailOn : 'error';
    const disabledRules = new Set((env.INPUT_DISABLE_RULES ?? '')
        .split(',')
        .map((r) => r.trim().toUpperCase())
        .filter(Boolean));
    const fix = (env.INPUT_FIX ?? 'false').trim().toLowerCase() === 'true';
    const sarifFile = (env.INPUT_SARIF_FILE ?? '').trim();
    const timeoutMs = Number(env.INPUT_TIMEOUT_MS || '30000');
    const result = (0, scanner_1.scanTargets)(targets, {
        cwd: process.cwd(),
        fix,
        disabledRules,
        defaultTimeoutMs: Number.isFinite(timeoutMs) && timeoutMs >= 1000 ? timeoutMs : 30000,
    });
    process.stdout.write((0, formatters_1.formatScanResult)(result, format));
    let writtenSarif = '';
    if (sarifFile) {
        const absSarif = path.resolve(process.cwd(), sarifFile);
        fs.mkdirSync(path.dirname(absSarif), { recursive: true });
        fs.writeFileSync(absSarif, (0, formatters_1.formatSarif)(result), 'utf8');
        writtenSarif = sarifFile;
    }
    appendGithubOutput(env.GITHUB_OUTPUT, {
        errors: String(result.summary.errors),
        warnings: String(result.summary.warnings),
        'files-scanned': String(result.summary.filesScanned),
        'fixes-applied': String(result.summary.fixesApplied),
        'sarif-file': writtenSarif,
    });
    appendStepSummary(env.GITHUB_STEP_SUMMARY, result);
    return (0, cli_1.computeExitCode)(result.summary, failOn);
}
if (require.main === module) {
    try {
        process.exitCode = runGitHubAction(process.env);
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        process.stderr.write(`::error::MCP Config Guard failed: ${msg}\n`);
        process.exitCode = 2;
    }
}
