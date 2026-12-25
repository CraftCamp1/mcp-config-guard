#!/usr/bin/env node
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
exports.computeExitCode = computeExitCode;
exports.runCli = runCli;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const catalog_1 = require("./catalog");
const formatters_1 = require("./formatters");
const init_1 = require("./init");
const rules_1 = require("./rules");
const scanner_1 = require("./scanner");
function computeExitCode(summary, failOn) {
    if (failOn === 'none')
        return 0;
    if (failOn === 'warning') {
        return summary.errors > 0 || summary.warnings > 0 ? 1 : 0;
    }
    return summary.errors > 0 ? 1 : 0;
}
function getHelpText() {
    return [
        `mcp-config-guard v${scanner_1.TOOL_VERSION}`,
        'Zero-dependency security & reliability linter for MCP configs and AI agent rules (16 rules: MCP001-MCP016).',
        '',
        'USAGE',
        '  mcp-config-guard [paths...] [options]',
        '  mcp-config-guard init [options]',
        '  mcp-config-guard generate [options]',
        '  mcp-config-guard rules',
        '  mcp-config-guard servers [--include-staged]',
        '',
        'SCAN OPTIONS',
        '  --format <text|json|sarif>   Output format (default: text)',
        '  --fail-on <error|warning|none> Exit code 1 threshold (default: error)',
        '  --fix                        Auto-fix safe issues in place and re-scan',
        '  -o, --output <file>          Write primary output to file instead of stdout',
        '  --sarif-out <file>           Also write SARIF 2.1.0 report to file',
        '  --disable <MCP004,MCP011>    Comma-separated rule IDs to disable',
        '  --timeout-ms <ms>            Default timeout for MCP004 auto-fix (default: 30000)',
        '  -q, --quiet                  Suppress status messages when using -o',
        '',
        'INIT / GENERATE OPTIONS (clean 0-warning $0-start Apify MCP configs)',
        '  --target <cursor|vscode|claude|claude-code|windsurf|generic>  Client format (default: cursor)',
        '  --servers <slugs|all|all-5|all-10|apify-mcp-all-10|wave2>  Server preset or slugs (default: all)',
        '  --transport <oauth|standby>  Remote transport mode (default: oauth)',
        '  --stdout                     Print generated config/commands to stdout without writing',
        '  --include-staged             Include Wave-2 Apify MCP catalog (enabled by default: 10 live servers)',
        '  -o, --output <file>          Custom destination path',
        '  --force                      Overwrite existing file instead of merging',
        '',
        'GENERAL',
        '  -v, --version                Print version',
        '  -h, --help                   Show this help',
        '',
        `Live Verified Apify MCP Servers Directory: ${catalog_1.APIFY_HUB_URL}`,
        '',
    ].join('\n');
}
function formatRulesTable() {
    const lines = ['ID      SEVERITY  CATEGORY       TITLE'];
    lines.push('------  --------  -------------  --------------------------------------------------');
    for (const r of rules_1.RULE_CATALOG) {
        lines.push(`${r.id.padEnd(6)}  ${r.defaultSeverity.padEnd(8)}  ${r.category.padEnd(13)}  ${r.title}`);
    }
    return lines.join('\n') + '\n';
}
function formatServersTable(includeStaged) {
    const servers = (0, catalog_1.getCatalogServers)({ includeStaged });
    const lines = [
        'Live Verified Hosted Apify MCP Servers ($0 Actor Start Fee · Streamable HTTP OAuth 2.1):',
        `Directory Hub: ${catalog_1.APIFY_HUB_URL}`,
        '',
    ];
    for (const s of servers) {
        const tag = s.status === 'staged' ? ' [STAGED WAVE-2]' : '';
        lines.push(`- ${s.slug}${tag} (${s.title})`);
        lines.push(`  Pricing:        ${s.pricing}`);
        lines.push(`  OAuth Endpoint: ${s.oauthUrl}`);
        lines.push(`  Claude Code:    ${(0, catalog_1.buildClaudeCodeAddCommand)(s)}`);
        if (s.consoleUrl !== s.storeUrl) {
            lines.push(`  Console Run:    ${s.consoleUrl}`);
        }
        lines.push(`  Store / Docs:   ${s.storeUrl}`);
        lines.push(`  Tools:          ${s.tools.join(', ')}`);
    }
    return lines.join('\n') + '\n';
}
function requireValue(argv, idx, flag) {
    const value = argv[idx + 1];
    if (!value?.trim() || value.startsWith('-')) {
        throw new Error(`Missing value for ${flag}`);
    }
    return value;
}
function runCli(argv, io = {
    stdout: (s) => process.stdout.write(s),
    stderr: (s) => process.stderr.write(s),
    cwd: process.cwd(),
}) {
    try {
        if (argv.includes('-h') || argv.includes('--help')) {
            io.stdout(getHelpText());
            return 0;
        }
        if (argv.includes('-v') || argv.includes('--version')) {
            io.stdout(`${scanner_1.TOOL_VERSION}\n`);
            return 0;
        }
        const first = argv[0];
        if (first === 'rules') {
            io.stdout(formatRulesTable());
            return 0;
        }
        if (first === 'servers') {
            const includeStaged = argv.includes('--include-staged') || argv.includes('--wave2') ? true : undefined;
            io.stdout(formatServersTable(includeStaged));
            return 0;
        }
        if (first === 'init' || first === 'generate') {
            return runInitCommand(argv.slice(1), io);
        }
        const scanArgs = first === 'scan' ? argv.slice(1) : argv;
        return runScanCommand(scanArgs, io);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        io.stderr(`Error: ${message}\n`);
        return 2;
    }
}
function runInitCommand(argv, io) {
    let target = 'cursor';
    let transport = 'oauth';
    let servers;
    let outputPath;
    let timeoutMs = 30000;
    let force = false;
    let stdoutOnly = false;
    let includeStaged;
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--target') {
            target = requireValue(argv, i++, arg);
        }
        else if (arg === '--transport') {
            transport = requireValue(argv, i++, arg);
        }
        else if (arg === '--servers') {
            servers = requireValue(argv, i++, arg)
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
        }
        else if (arg === '-o' || arg === '--output') {
            outputPath = requireValue(argv, i++, arg);
        }
        else if (arg === '--timeout-ms') {
            timeoutMs = Number(requireValue(argv, i++, arg));
            if (!Number.isFinite(timeoutMs) || timeoutMs < 1000) {
                throw new Error('Invalid --timeout-ms value (must be >= 1000).');
            }
        }
        else if (arg === '--force') {
            force = true;
        }
        else if (arg === '--stdout' || arg === '--dry-run') {
            stdoutOnly = true;
        }
        else if (arg === '--include-staged' || arg === '--wave2') {
            includeStaged = true;
        }
        else if (arg.startsWith('-')) {
            throw new Error(`Unknown option for init: ${arg}`);
        }
        else if (!outputPath) {
            outputPath = arg;
        }
        else {
            throw new Error(`Unexpected positional argument for init: ${arg}`);
        }
    }
    const res = (0, init_1.scaffoldMcpConfig)({
        cwd: io.cwd,
        target,
        transport,
        servers,
        outputPath,
        timeoutMs,
        force,
        stdoutOnly,
        includeStaged,
    });
    if (stdoutOnly || !res.written) {
        io.stdout(res.content);
        return 0;
    }
    io.stdout([
        `Scaffolded clean MCP config: ${res.relativePath}`,
        `  Target:    ${res.target}`,
        `  Transport: ${res.transport}`,
        `  Servers:   ${res.serversAdded.join(', ')}`,
        `  Audit:     ${res.findingsCount} finding(s) (PASS)`,
        `  Directory: ${catalog_1.APIFY_HUB_URL}`,
        '',
    ].join('\n'));
    return 0;
}
function runScanCommand(argv, io) {
    let format = 'text';
    let failOn = 'error';
    let fix = false;
    let quiet = false;
    let outputPath;
    let sarifOutPath;
    let timeoutMs = 30000;
    const disabledRules = new Set();
    const targets = [];
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--format') {
            const val = requireValue(argv, i++, arg);
            if (val !== 'text' && val !== 'json' && val !== 'sarif') {
                throw new Error(`Invalid --format "${val}". Expected text, json, or sarif.`);
            }
            format = val;
        }
        else if (arg === '--fail-on') {
            const val = requireValue(argv, i++, arg);
            if (val !== 'error' && val !== 'warning' && val !== 'none') {
                throw new Error(`Invalid --fail-on "${val}". Expected error, warning, or none.`);
            }
            failOn = val;
        }
        else if (arg === '--fix') {
            fix = true;
        }
        else if (arg === '-q' || arg === '--quiet') {
            quiet = true;
        }
        else if (arg === '-o' || arg === '--output') {
            outputPath = requireValue(argv, i++, arg);
        }
        else if (arg === '--sarif-out') {
            sarifOutPath = requireValue(argv, i++, arg);
        }
        else if (arg === '--disable') {
            const raw = requireValue(argv, i++, arg);
            for (const id of raw.split(',')) {
                const clean = id.trim().toUpperCase();
                if (clean)
                    disabledRules.add(clean);
            }
        }
        else if (arg === '--timeout-ms') {
            timeoutMs = Number(requireValue(argv, i++, arg));
            if (!Number.isFinite(timeoutMs) || timeoutMs < 1000) {
                throw new Error('Invalid --timeout-ms value (must be >= 1000).');
            }
        }
        else if (arg.startsWith('-')) {
            throw new Error(`Unknown option: ${arg}`);
        }
        else {
            targets.push(arg);
        }
    }
    const result = (0, scanner_1.scanTargets)(targets, {
        cwd: io.cwd,
        reportPaths: [outputPath, sarifOutPath].filter((p) => !!p),
        fix,
        disabledRules,
        defaultTimeoutMs: timeoutMs,
    });
    const formatted = (0, formatters_1.formatScanResult)(result, format);
    if (outputPath) {
        const absOut = path.resolve(io.cwd, outputPath);
        fs.mkdirSync(path.dirname(absOut), { recursive: true });
        fs.writeFileSync(absOut, formatted, 'utf8');
        if (!quiet) {
            io.stderr(`Wrote ${format} report to ${outputPath}\n`);
        }
    }
    else {
        io.stdout(formatted);
    }
    if (sarifOutPath) {
        const absSarif = path.resolve(io.cwd, sarifOutPath);
        fs.mkdirSync(path.dirname(absSarif), { recursive: true });
        fs.writeFileSync(absSarif, (0, formatters_1.formatSarif)(result), 'utf8');
        if (!quiet) {
            io.stderr(`Wrote SARIF report to ${sarifOutPath}\n`);
        }
    }
    return computeExitCode(result.summary, failOn);
}
if (require.main === module) {
    process.exitCode = runCli(process.argv.slice(2));
}
