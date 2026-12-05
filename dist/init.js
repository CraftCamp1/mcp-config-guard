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
const VALID_TARGETS = new Set(['cursor', 'vscode', 'claude', 'windsurf', 'generic']);
const VALID_TRANSPORTS = new Set(['oauth', 'standby']);
function resolveSelectedServers(requested) {
    const bySlug = new Map(catalog_1.VERIFIED_APIFY_SERVERS.map((s) => [s.slug, s]));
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
            for (const s of catalog_1.VERIFIED_APIFY_SERVERS) {
                if (s.slug === 'apify-mcp-all')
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
            const validList = catalog_1.VERIFIED_APIFY_SERVERS.map((s) => s.slug).join(', ');
            throw new Error(`Unknown server slug "${raw}". Available: ${validList}, all-5`);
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
        throw new Error(`Invalid target "${target}". Expected one of: cursor, vscode, claude, windsurf, generic.`);
    }
    const transport = options.transport ?? 'oauth';
    if (!VALID_TRANSPORTS.has(transport)) {
        throw new Error(`Invalid transport "${transport}". Expected "oauth" or "standby".`);
    }
    const timeoutMs = options.timeoutMs ?? 30000;
    const selected = resolveSelectedServers(options.servers);
    const relOut = options.outputPath ?? (0, catalog_1.getDefaultPathForTarget)(target);
    const absOut = path.resolve(cwd, relOut);
    let content = '';
    if (!options.force && fs.existsSync(absOut)) {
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
    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, content, 'utf8');
    return {
        filePath: absOut,
        relativePath: path.relative(cwd, absOut).replace(/\\/g, '/'),
        target,
        transport,
        serversAdded: selected.map((s) => s.slug),
        content,
        findingsCount: findings.length,
    };
}
