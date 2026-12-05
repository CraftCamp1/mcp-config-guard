import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  McpConfigTarget,
  TransportMode,
  VERIFIED_APIFY_SERVERS,
  VerifiedApifyServer,
  getDefaultPathForTarget,
  mergeServerIntoJsonConfig,
} from './catalog';
import { analyzeDocument } from './rules';

export interface InitOptions {
  cwd?: string;
  target?: McpConfigTarget;
  servers?: readonly string[];
  transport?: TransportMode;
  outputPath?: string;
  timeoutMs?: number;
  force?: boolean;
}

export interface InitResult {
  filePath: string;
  relativePath: string;
  target: McpConfigTarget;
  transport: TransportMode;
  serversAdded: string[];
  content: string;
  findingsCount: number;
}

const VALID_TARGETS: ReadonlySet<string> = new Set(['cursor', 'vscode', 'claude', 'windsurf', 'generic']);
const VALID_TRANSPORTS: ReadonlySet<string> = new Set(['oauth', 'standby']);

export function resolveSelectedServers(requested?: readonly string[]): VerifiedApifyServer[] {
  const bySlug = new Map(VERIFIED_APIFY_SERVERS.map((s) => [s.slug, s]));
  if (!requested || requested.length === 0) {
    return [bySlug.get('apify-mcp-all')!];
  }

  const out: VerifiedApifyServer[] = [];
  const seen = new Set<string>();

  for (const raw of requested) {
    const token = raw.trim().toLowerCase();
    if (!token) continue;
    if (token === 'all' || token === 'bundle') {
      const s = bySlug.get('apify-mcp-all')!;
      if (!seen.has(s.slug)) {
        seen.add(s.slug);
        out.push(s);
      }
      continue;
    }
    if (token === 'all-5' || token === 'individual') {
      for (const s of VERIFIED_APIFY_SERVERS) {
        if (s.slug === 'apify-mcp-all') continue;
        if (!seen.has(s.slug)) {
          seen.add(s.slug);
          out.push(s);
        }
      }
      continue;
    }
    const found = bySlug.get(token);
    if (!found) {
      const validList = VERIFIED_APIFY_SERVERS.map((s) => s.slug).join(', ');
      throw new Error(`Unknown server slug "${raw}". Available: ${validList}, all-5`);
    }
    if (!seen.has(found.slug)) {
      seen.add(found.slug);
      out.push(found);
    }
  }

  if (out.length === 0) {
    return [bySlug.get('apify-mcp-all')!];
  }
  return out;
}

export function scaffoldMcpConfig(options: InitOptions = {}): InitResult {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const target: McpConfigTarget = options.target ?? 'cursor';
  if (!VALID_TARGETS.has(target)) {
    throw new Error(`Invalid target "${target}". Expected one of: cursor, vscode, claude, windsurf, generic.`);
  }
  const transport: TransportMode = options.transport ?? 'oauth';
  if (!VALID_TRANSPORTS.has(transport)) {
    throw new Error(`Invalid transport "${transport}". Expected "oauth" or "standby".`);
  }
  const timeoutMs = options.timeoutMs ?? 30000;
  const selected = resolveSelectedServers(options.servers);

  const relOut = options.outputPath ?? getDefaultPathForTarget(target);
  const absOut = path.resolve(cwd, relOut);

  let content = '';
  if (!options.force && fs.existsSync(absOut)) {
    content = fs.readFileSync(absOut, 'utf8');
  }

  for (const server of selected) {
    content = mergeServerIntoJsonConfig(content, server, target, transport, timeoutMs);
  }

  // Self-audit the generated config with the exact 16-rule engine before writing.
  const kindForTarget =
    target === 'vscode'
      ? 'vscode-mcp-json'
      : target === 'cursor'
        ? 'cursor-mcp-json'
        : target === 'claude'
          ? 'claude-desktop-json'
          : target === 'windsurf'
            ? 'windsurf-mcp-json'
            : 'generic-mcp-json';
  const findings = analyzeDocument(absOut, content, { kindOverride: kindForTarget });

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
