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
exports.DEFAULT_IGNORED_DIRS = exports.TOOL_VERSION = void 0;
exports.discoverFiles = discoverFiles;
exports.scanTargets = scanTargets;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const fixer_1 = require("./fixer");
const parsers_1 = require("./parsers");
const rules_1 = require("./rules");
exports.TOOL_VERSION = '1.1.2';
exports.DEFAULT_IGNORED_DIRS = new Set([
    '.git',
    'node_modules',
    'dist',
    'dist-test',
    'build',
    'out',
    'coverage',
    'vendor',
    '.next',
    '.nuxt',
    '.venv',
    'venv',
    '__pycache__',
    '.cache',
    '.turbo',
    '.svelte-kit',
    'target',
]);
function toPosixRelative(fromDir, targetFile) {
    const rel = path.relative(fromDir, targetFile);
    const normalized = (rel || path.basename(targetFile)).replace(/\\/g, '/');
    return normalized.replace(/^\.\//, '');
}
function inferKindForExplicitFile(filePath) {
    const lower = filePath.toLowerCase();
    if (lower.endsWith('.json') || lower.endsWith('.jsonc'))
        return 'generic-mcp-json';
    if (lower.endsWith('.yaml') || lower.endsWith('.yml'))
        return 'mcp-yaml';
    if (lower.endsWith('.md') || lower.endsWith('.mdc'))
        return 'agent-instructions';
    return null;
}
function discoverFiles(targets, cwd = process.cwd(), ignoredDirs = exports.DEFAULT_IGNORED_DIRS) {
    const effectiveTargets = targets.length > 0 ? targets : ['.'];
    const discovered = new Map();
    const visitedDirs = new Set();
    const walkDir = (dirPath) => {
        let realDir;
        try {
            realDir = fs.realpathSync(dirPath);
        }
        catch {
            return;
        }
        if (visitedDirs.has(realDir))
            return;
        visitedDirs.add(realDir);
        let entries;
        try {
            entries = fs.readdirSync(dirPath, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const entry of entries) {
            const fullPath = path.join(dirPath, entry.name);
            if (entry.isDirectory()) {
                if (ignoredDirs.has(entry.name))
                    continue;
                walkDir(fullPath);
            }
            else if (entry.isFile()) {
                const kind = (0, parsers_1.classifyFile)(fullPath);
                if (kind) {
                    const abs = path.resolve(fullPath);
                    if (!discovered.has(abs)) {
                        discovered.set(abs, {
                            filePath: abs,
                            relativePath: toPosixRelative(cwd, abs),
                            kind,
                        });
                    }
                }
            }
        }
    };
    for (const rawTarget of effectiveTargets) {
        const resolved = path.resolve(cwd, rawTarget);
        if (!fs.existsSync(resolved)) {
            throw new Error(`Target path does not exist: ${rawTarget}`);
        }
        const stat = fs.statSync(resolved);
        if (stat.isDirectory()) {
            walkDir(resolved);
        }
        else if (stat.isFile()) {
            const kind = (0, parsers_1.classifyFile)(resolved) ?? inferKindForExplicitFile(resolved);
            if (kind && !discovered.has(resolved)) {
                discovered.set(resolved, {
                    filePath: resolved,
                    relativePath: toPosixRelative(cwd, resolved),
                    kind,
                });
            }
        }
    }
    return Array.from(discovered.values()).sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}
function scanTargets(targets, options = {}) {
    const cwd = path.resolve(options.cwd ?? process.cwd());
    const discovered = discoverFiles(targets, cwd, options.ignoredDirs ?? exports.DEFAULT_IGNORED_DIRS);
    // Check before applying any fixes, including when a report aliases an input.
    for (const report of options.reportPaths ?? []) {
        const output = fs.statSync(path.resolve(cwd, report), { throwIfNoEntry: false, bigint: true });
        if (!output)
            continue;
        for (const item of discovered) {
            const input = fs.statSync(item.filePath, { bigint: true });
            if (input.dev === output.dev && input.ino === output.ino) {
                throw new Error(`Report path would overwrite a scanned file: ${report}`);
            }
        }
    }
    const files = [];
    let errors = 0;
    let warnings = 0;
    let info = 0;
    let filesWithFindings = 0;
    let totalFixesApplied = 0;
    for (const item of discovered) {
        const content = fs.readFileSync(item.filePath, 'utf8');
        const analyzeOpts = {
            disabledRules: options.disabledRules,
            defaultTimeoutMs: options.defaultTimeoutMs,
            kindOverride: item.kind,
        };
        let findings;
        let fixesApplied = 0;
        if (options.fix) {
            const fixRes = (0, fixer_1.applySafeFixes)(item.filePath, content, analyzeOpts);
            if (fixRes.changed) {
                fs.writeFileSync(item.filePath, fixRes.text, 'utf8');
            }
            fixesApplied = fixRes.fixesApplied;
            findings = fixRes.remainingFindings;
        }
        else {
            findings = (0, rules_1.analyzeDocument)(item.filePath, content, analyzeOpts);
        }
        if (findings.length > 0) {
            filesWithFindings++;
        }
        for (const f of findings) {
            if (f.severity === 'error')
                errors++;
            else if (f.severity === 'warning')
                warnings++;
            else
                info++;
        }
        totalFixesApplied += fixesApplied;
        files.push({
            filePath: item.filePath,
            relativePath: item.relativePath,
            kind: item.kind,
            findings,
            fixesApplied,
        });
    }
    return {
        version: exports.TOOL_VERSION,
        cwd,
        files,
        summary: {
            filesScanned: files.length,
            filesWithFindings,
            errors,
            warnings,
            info,
            totalFindings: errors + warnings + info,
            fixesApplied: totalFixesApplied,
        },
    };
}
