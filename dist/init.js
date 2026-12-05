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
exports.resolveSelectedServers = resolveSelectedServers;
exports.scaffoldMcpConfig = scaffoldMcpConfig;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const catalog_1 = require("./catalog");
const rules_1 = require("./rules");
const VALID_TARGETS = new Set([
    'cursor',
    'vscode',
    'claude',
    'claude-code',
    'windsurf',
    'generic',
]);
const VALID_TRANSPORTS = new Set(['oauth', 'standby']);
function resolveSelectedServers(requested, options = {}) {
    const includeStaged = options.includeStaged ?? catalog_1.WAVE2_LIVE_DEFAULT;
    const catalog = (0, catalog_1.getCatalogServers)({ includeStaged });
    const bySlug = new Map(catalog.map((s) => [s.slug, s]));
    const stagedSlugs = new Set(catalog_1.STAGED_WAVE2_APIFY_SERVERS.map((s) => s.slug));
    if (!requested || requested.length === 0) {
        return [bySlug.get('apify-mcp-all')];
    }
    const out = [];
    const seen = new Set();
    for (const raw of requested) {
        const token = raw.trim().toLowerCase();
        if (!token)
            continue;
        if (token === 'all' || token === 'bundle') {
            const s = bySlug.get('apify-mcp-all');
            if (!seen.has(s.slug)) {
                seen.add(s.slug);
                out.push(s);
            }
            continue;
        }
        if (token === 'all-5' || token === 'individual') {
            for (const s of catalog) {
                if (s.wave !== 1 || s.slug === 'apify-mcp-all')
                    continue;
                if (!seen.has(s.slug)) {
                    seen.add(s.slug);
                    out.push(s);
                }
            }
            continue;
        }
        if (token === 'all-10' || token === 'wave2') {
            if (!includeStaged) {
                throw new Error(`Server preset "${raw}" requires Wave-2 staged catalog. Re-run with --include-staged.`);
            }
            for (const s of catalog) {
                if (s.slug === 'apify-mcp-all' || s.slug === 'apify-mcp-all-10')
                    continue;
                if (token === 'wave2' && s.wave !== 2)
                    continue;
                if (!seen.has(s.slug)) {
                    seen.add(s.slug);
                    out.push(s);
                }
            }
            continue;
        }
        const found = bySlug.get(token);
        if (!found) {
            if (!includeStaged && (stagedSlugs.has(token) || token === 'apify-mcp-all-10')) {
                throw new Error(`Server "${raw}" is in the staged Wave-2 catalog. Re-run with --include-staged to generate a preview config.`);
            }
            const validList = catalog.map((s) => s.slug).join(', ');
            const presets = includeStaged ? 'all-5, all-10, wave2' : 'all-5';
            throw new Error(`Unknown server slug "${raw}". Available: ${validList}, ${presets}`);
        }
        if (!seen.has(found.slug)) {
            seen.add(found.slug);
            out.push(found);
        }
    }
    if (out.length === 0) {
        return [bySlug.get('apify-mcp-all')];
    }
    return out;
}
function scaffoldMcpConfig(options = {}) {
    const cwd = path.resolve(options.cwd ?? process.cwd());
    const target = options.target ?? 'cursor';
    if (!VALID_TARGETS.has(target)) {
        throw new Error(`Invalid target "${target}". Expected one of: cursor, vscode, claude, claude-code, windsurf, generic.`);
    }
    const transport = options.transport ?? 'oauth';
    if (!VALID_TRANSPORTS.has(transport)) {
        throw new Error(`Invalid transport "${transport}". Expected "oauth" or "standby".`);
    }
    const timeoutMs = options.timeoutMs ?? 30000;
    const includeStaged = options.includeStaged ?? catalog_1.WAVE2_LIVE_DEFAULT;
    const selected = resolveSelectedServers(options.servers, { includeStaged });
    if (target === 'claude-code') {
        const content = selected.map((s) => (0, catalog_1.buildClaudeCodeAddCommand)(s, transport)).join('\n') + '\n';
        const relOut = options.outputPath ?? 'claude-mcp-setup.sh';
        const absOut = path.resolve(cwd, relOut);
        const shouldWrite = !options.stdoutOnly && Boolean(options.outputPath);
        if (shouldWrite) {
            fs.mkdirSync(path.dirname(absOut), { recursive: true });
            fs.writeFileSync(absOut, content, 'utf8');
        }
        return {
            filePath: absOut,
            relativePath: shouldWrite ? path.relative(cwd, absOut).replace(/\\/g, '/') : '<stdout>',
            target,
            transport,
            serversAdded: selected.map((s) => s.slug),
            content,
            findingsCount: 0,
            written: shouldWrite,
        };
    }
    const relOut = options.outputPath ?? (0, catalog_1.getDefaultPathForTarget)(target);
    const absOut = path.resolve(cwd, relOut);
    let content = '';
    if (!options.stdoutOnly && !options.force && fs.existsSync(absOut)) {
        content = fs.readFileSync(absOut, 'utf8');
    }
    for (const server of selected) {
        content = (0, catalog_1.mergeServerIntoJsonConfig)(content, server, target, transport, timeoutMs);
    }
    // Self-audit the generated config with the exact 16-rule engine before writing.
    const kindForTarget = target === 'vscode'
        ? 'vscode-mcp-json'
        : target === 'cursor'
            ? 'cursor-mcp-json'
            : target === 'claude'
                ? 'claude-desktop-json'
                : target === 'windsurf'
                    ? 'windsurf-mcp-json'
                    : 'generic-mcp-json';
    const findings = (0, rules_1.analyzeDocument)(absOut, content, { kindOverride: kindForTarget });
    const shouldWrite = !options.stdoutOnly;
    if (shouldWrite) {
        fs.mkdirSync(path.dirname(absOut), { recursive: true });
        fs.writeFileSync(absOut, content, 'utf8');
    }
    return {
        filePath: absOut,
        relativePath: shouldWrite ? path.relative(cwd, absOut).replace(/\\/g, '/') : '<stdout>',
        target,
        transport,
        serversAdded: selected.map((s) => s.slug),
        content,
        findingsCount: findings.length,
        written: shouldWrite,
    };
}
