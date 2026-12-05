import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  McpConfigTarget,
  STAGED_WAVE2_APIFY_SERVERS,
  TransportMode,
  VerifiedApifyServer,
  WAVE2_LIVE_DEFAULT,
  buildClaudeCodeAddCommand,
  getCatalogServers,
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
  stdoutOnly?: boolean;
  includeStaged?: boolean;
}

export interface InitResult {
  filePath: string;
  relativePath: string;
  target: McpConfigTarget;
  transport: TransportMode;
  serversAdded: string[];
  content: string;
  findingsCount: number;
  written: boolean;
}

const VALID_TARGETS: ReadonlySet<string> = new Set([
  'cursor',
  'vscode',
  'claude',
  'claude-code',
  'windsurf',
  'generic',
]);
const VALID_TRANSPORTS: ReadonlySet<string> = new Set(['oauth', 'standby']);

export function resolveSelectedServers(
  requested?: readonly string[],
  options: { includeStaged?: boolean } = {}
): VerifiedApifyServer[] {
  const includeStaged = options.includeStaged ?? WAVE2_LIVE_DEFAULT;
  const catalog = getCatalogServers({ includeStaged });
  const bySlug = new Map(catalog.map((s) => [s.slug, s]));
  const stagedSlugs = new Set(STAGED_WAVE2_APIFY_SERVERS.map((s) => s.slug));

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
      for (const s of catalog) {
        if (s.wave !== 1 || s.slug === 'apify-mcp-all') continue;
        if (!seen.has(s.slug)) {
          seen.add(s.slug);
          out.push(s);
        }
      }
      continue;
    }
    if (token === 'all-10' || token === 'wave2') {
      if (!includeStaged) {
        throw new Error(
          `Server preset "${raw}" requires Wave-2 staged catalog. Re-run with --include-staged.`
        );
      }
      for (const s of catalog) {
        if (s.slug === 'apify-mcp-all' || s.slug === 'apify-mcp-all-10') continue;
        if (token === 'wave2' && s.wave !== 2) continue;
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
        throw new Error(
          `Server "${raw}" is in the staged Wave-2 catalog. Re-run with --include-staged to generate a preview config.`
        );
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
    return [bySlug.get('apify-mcp-all')!];
  }
  return out;
}

export function scaffoldMcpConfig(options: InitOptions = {}): InitResult {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const target: McpConfigTarget = options.target ?? 'cursor';
  if (!VALID_TARGETS.has(target)) {
    throw new Error(
      `Invalid target "${target}". Expected one of: cursor, vscode, claude, claude-code, windsurf, generic.`
    );
  }
  const transport: TransportMode = options.transport ?? 'oauth';
  if (!VALID_TRANSPORTS.has(transport)) {
    throw new Error(`Invalid transport "${transport}". Expected "oauth" or "standby".`);
  }
  const timeoutMs = options.timeoutMs ?? 30000;
  const includeStaged = options.includeStaged ?? WAVE2_LIVE_DEFAULT;
  const selected = resolveSelectedServers(options.servers, { includeStaged });

  if (target === 'claude-code') {
    const content = selected.map((s) => buildClaudeCodeAddCommand(s, transport)).join('\n') + '\n';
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

  const relOut = options.outputPath ?? getDefaultPathForTarget(target);
  const absOut = path.resolve(cwd, relOut);

  let content = '';
  if (!options.stdoutOnly && !options.force && fs.existsSync(absOut)) {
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
