import * as fs from 'node:fs';
import * as path from 'node:path';
import { applySafeFixes } from './fixer';
import { classifyFile } from './parsers';
import { analyzeDocument } from './rules';
import { AnalyzeOptions, ConfigKind, FileScanResult, ScanResult } from './types';

export const TOOL_VERSION = '1.1.2';

export const DEFAULT_IGNORED_DIRS: ReadonlySet<string> = new Set([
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

export interface DiscoveredFile {
  filePath: string;
  relativePath: string;
  kind: ConfigKind;
}

export interface ScanOptions extends AnalyzeOptions {
  cwd?: string;
  fix?: boolean;
  ignoredDirs?: ReadonlySet<string>;
  reportPaths?: readonly string[];
}

function toPosixRelative(fromDir: string, targetFile: string): string {
  const rel = path.relative(fromDir, targetFile);
  const normalized = (rel || path.basename(targetFile)).replace(/\\/g, '/');
  return normalized.replace(/^\.\//, '');
}

function inferKindForExplicitFile(filePath: string): ConfigKind | null {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.json') || lower.endsWith('.jsonc')) return 'generic-mcp-json';
  if (lower.endsWith('.yaml') || lower.endsWith('.yml')) return 'mcp-yaml';
  if (lower.endsWith('.md') || lower.endsWith('.mdc')) return 'agent-instructions';
  return null;
}

export function discoverFiles(
  targets: readonly string[],
  cwd = process.cwd(),
  ignoredDirs: ReadonlySet<string> = DEFAULT_IGNORED_DIRS
): DiscoveredFile[] {
  const effectiveTargets = targets.length > 0 ? targets : ['.'];
  const discovered = new Map<string, DiscoveredFile>();
  const visitedDirs = new Set<string>();

  const walkDir = (dirPath: string): void => {
    let realDir: string;
    try {
      realDir = fs.realpathSync(dirPath);
    } catch {
      return;
    }
    if (visitedDirs.has(realDir)) return;
    visitedDirs.add(realDir);

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        if (ignoredDirs.has(entry.name)) continue;
        walkDir(fullPath);
      } else if (entry.isFile()) {
        const kind = classifyFile(fullPath);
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
    } else if (stat.isFile()) {
      const kind = classifyFile(resolved) ?? inferKindForExplicitFile(resolved);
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

export function scanTargets(targets: readonly string[], options: ScanOptions = {}): ScanResult {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const discovered = discoverFiles(targets, cwd, options.ignoredDirs ?? DEFAULT_IGNORED_DIRS);

  // Check before applying any fixes, including when a report aliases an input.
  for (const report of options.reportPaths ?? []) {
    const output = fs.statSync(path.resolve(cwd, report), { throwIfNoEntry: false, bigint: true });
    if (!output) continue;
    for (const item of discovered) {
      const input = fs.statSync(item.filePath, { bigint: true });
      if (input.dev === output.dev && input.ino === output.ino) {
        throw new Error(`Report path would overwrite a scanned file: ${report}`);
      }
    }
  }

  const files: FileScanResult[] = [];
  let errors = 0;
  let warnings = 0;
  let info = 0;
  let filesWithFindings = 0;
  let totalFixesApplied = 0;

  for (const item of discovered) {
    const content = fs.readFileSync(item.filePath, 'utf8');
    const analyzeOpts: AnalyzeOptions = {
      disabledRules: options.disabledRules,
      defaultTimeoutMs: options.defaultTimeoutMs,
      kindOverride: item.kind,
    };

    let findings;
    let fixesApplied = 0;

    if (options.fix) {
      const fixRes = applySafeFixes(item.filePath, content, analyzeOpts);
      if (fixRes.changed) {
        fs.writeFileSync(item.filePath, fixRes.text, 'utf8');
      }
      fixesApplied = fixRes.fixesApplied;
      findings = fixRes.remainingFindings;
    } else {
      findings = analyzeDocument(item.filePath, content, analyzeOpts);
    }

    if (findings.length > 0) {
      filesWithFindings++;
    }
    for (const f of findings) {
      if (f.severity === 'error') errors++;
      else if (f.severity === 'warning') warnings++;
      else info++;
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
    version: TOOL_VERSION,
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
