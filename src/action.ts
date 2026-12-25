import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  APIFY_HUB_URL,
  STAGED_WAVE2_APIFY_SERVERS,
  VERIFIED_APIFY_SERVERS,
  VerifiedApifyServer,
} from './catalog';
import { computeExitCode } from './cli';
import { formatSarif, formatScanResult } from './formatters';
import { scanTargets } from './scanner';
import { FailOnLevel, Finding, OutputFormat, ScanResult } from './types';

const MAX_WORKFLOW_ANNOTATIONS = 50;

function parseBoolInput(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value.trim() === '') return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return defaultValue;
}

function escapeWorkflowData(value: string): string {
  return value.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
}

function escapeWorkflowProperty(value: string): string {
  return escapeWorkflowData(value).replace(/:/g, '%3A').replace(/,/g, '%2C');
}

export function formatWorkflowAnnotations(result: ScanResult): string {
  const lines: string[] = [];
  let emitted = 0;
  let truncated = 0;

  for (const file of result.files) {
    for (const f of file.findings) {
      if (emitted >= MAX_WORKFLOW_ANNOTATIONS) {
        truncated++;
        continue;
      }
      const cmd = f.severity === 'error' ? 'error' : f.severity === 'warning' ? 'warning' : 'notice';
      const line = f.range.start.line + 1;
      const endLine = Math.max(line, f.range.end.line + 1);
      const col = f.range.start.character + 1;
      const title = `${f.ruleId}: ${f.title}`;
      const props = [
        `file=${escapeWorkflowProperty(file.relativePath)}`,
        `line=${line}`,
        `endLine=${endLine}`,
        ...(line === endLine ? [`col=${col}`, `endColumn=${Math.max(col, f.range.end.character + 1)}`] : []),
        `title=${escapeWorkflowProperty(title)}`,
      ].join(',');
      lines.push(`::${cmd} ${props}::${escapeWorkflowData(f.message)}`);
      emitted++;
    }
  }

  if (truncated > 0) {
    lines.push(
      `::notice::MCP Config Guard omitted ${truncated} additional annotation(s) (limit ${MAX_WORKFLOW_ANNOTATIONS}). See Job Summary or SARIF report for all findings.`
    );
  }

  return lines.length > 0 ? lines.join('\n') + '\n' : '';
}

function getLiveIndividualApifyServers(): readonly VerifiedApifyServer[] {
  return [
    ...VERIFIED_APIFY_SERVERS.filter((s) => s.slug !== 'apify-mcp-all'),
    ...STAGED_WAVE2_APIFY_SERVERS,
  ];
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/[\\|`\[\]<>]/g, '\\$&');
}

function hasFixableFinding(findings: readonly Finding[]): boolean {
  return findings.some((f) => f.quickFixes.length > 0);
}

export function buildStepSummaryMarkdown(
  result: ScanResult,
  options: { includeRecommendations?: boolean; sarifFile?: string } = {}
): string {
  const s = result.summary;
  const includeRecommendations = options.includeRecommendations ?? true;
  const statusLabel =
    s.errors > 0
      ? `FAIL (${s.errors} error${s.errors === 1 ? '' : 's'}, ${s.warnings} warning${s.warnings === 1 ? '' : 's'})`
      : s.warnings > 0
        ? `WARN (0 errors, ${s.warnings} warning${s.warnings === 1 ? '' : 's'})`
        : 'PASS (0 errors, 0 warnings)';

  const lines = [
    `## MCP Config Guard — ${statusLabel}`,
    '',
    '| Metric | Count |',
    '| :--- | ---: |',
    `| Files scanned | ${s.filesScanned} |`,
    `| Errors | ${s.errors} |`,
    `| Warnings | ${s.warnings} |`,
    `| Total findings | ${s.totalFindings} |`,
    `| Auto-fixed | ${s.fixesApplied} |`,
    '',
  ];

  if (options.sarifFile) {
    lines.push(`SARIF 2.1.0 report written to \`${escapeMarkdownCell(options.sarifFile)}\`.`, '');
  }

  if (result.files.length > 0) {
    lines.push('### Scanned Configs', '');
    lines.push('| File | Kind | Findings |');
    lines.push('| :--- | :--- | ---: |');
    for (const file of result.files) {
      lines.push(`| \`${escapeMarkdownCell(file.relativePath)}\` | \`${file.kind}\` | ${file.findings.length} |`);
    }
    lines.push('');
  } else {
    lines.push(
      'No MCP or AI agent config files found (`.cursor/mcp.json`, `.vscode/mcp.json`, `.mcp.json`, `claude_desktop_config.json`, `mcp_config.json`, `mcp.yaml`, `AGENTS.md`, `.cursorrules`).',
      ''
    );
  }

  if (s.totalFindings > 0) {
    lines.push('### Findings', '');
    lines.push('| File | Line | Severity | Rule | Fixable | Message |');
    lines.push('| :--- | ---: | :--- | :--- | :---: | :--- |');
    let anyFixable = false;
    for (const file of result.files) {
      if (hasFixableFinding(file.findings)) anyFixable = true;
      for (const f of file.findings) {
        const fixLabel = f.quickFixes.length > 0 ? 'yes' : 'manual';
        lines.push(
          `| \`${escapeMarkdownCell(file.relativePath)}\` | ${f.range.start.line + 1} | ${f.severity} | \`${f.ruleId}\` | ${fixLabel} | ${escapeMarkdownCell(f.message)} |`
        );
      }
    }
    lines.push('');
    if (anyFixable) {
      lines.push(
        '> **Auto-remediate safe findings locally:** `npx -y github:CraftCamp1/mcp-config-guard . --fix`',
        ''
      );
    }
  }

  if (includeRecommendations) {
    const liveServers = getLiveIndividualApifyServers();
    lines.push(
      '<details>',
      '<summary>Verified $0-Start Hosted Apify MCP Servers (0 Warnings · Streamable HTTP + OAuth 2.1)</summary>',
      '',
      `Need production MCP servers that pass all 16 MCP Config Guard rules out of the box (no local binaries, no hardcoded secrets, **$0 Actor start fee**, $5/mo free Apify credit)? Browse [${APIFY_HUB_URL}](${APIFY_HUB_URL}) or scaffold all 10 with \`npx -y github:CraftCamp1/mcp-config-guard init --target cursor --servers all-10\`:`,
      '',
      '| Hosted MCP Server | Pricing ($0 Start) | 1-Click Console Run | OAuth 2.1 Endpoint |',
      '| :--- | :--- | :--- | :--- |'
    );
    for (const srv of liveServers) {
      lines.push(
        `| [${escapeMarkdownCell(srv.title)}](${srv.storeUrl}) | ${escapeMarkdownCell(srv.pricing)} | [Run in Console →](${srv.consoleUrl}) | \`${srv.oauthUrl}\` |`
      );
    }
    lines.push('', '</details>', '');
  }

  return lines.join('\n');
}

function appendGithubOutput(outputFile: string | undefined, pairs: Record<string, string>): void {
  if (!outputFile) return;
  const lines = Object.entries(pairs).map(([k, v]) => `${k}=${v}`);
  fs.appendFileSync(outputFile, lines.join('\n') + '\n', 'utf8');
}

function appendStepSummary(
  summaryFile: string | undefined,
  result: ScanResult,
  options: { includeRecommendations: boolean; sarifFile: string }
): void {
  if (!summaryFile) return;
  fs.appendFileSync(summaryFile, buildStepSummaryMarkdown(result, options), 'utf8');
}

export function runGitHubAction(env: NodeJS.ProcessEnv = process.env): number {
  const rawPaths = (env.INPUT_PATH ?? '.').trim();
  const targets = rawPaths
    .split(/[\r\n]+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const rawFormat = (env.INPUT_FORMAT ?? 'text').trim().toLowerCase();
  const format: OutputFormat =
    rawFormat === 'json' || rawFormat === 'sarif' ? rawFormat : 'text';

  const rawFailOn = (env.INPUT_FAIL_ON ?? 'error').trim().toLowerCase();
  const failOn: FailOnLevel =
    rawFailOn === 'warning' || rawFailOn === 'none' ? rawFailOn : 'error';

  const disabledRules = new Set(
    (env.INPUT_DISABLE_RULES ?? '')
      .split(',')
      .map((r) => r.trim().toUpperCase())
      .filter(Boolean)
  );

  const fix = parseBoolInput(env.INPUT_FIX, false);
  const annotate = parseBoolInput(env.INPUT_ANNOTATE, true);
  const writeStepSummary = parseBoolInput(env.INPUT_STEP_SUMMARY, true);
  const includeRecommendations = parseBoolInput(env.INPUT_RECOMMENDATIONS, true);
  const sarifFile = (env.INPUT_SARIF_FILE ?? '').trim();
  if (/[\r\n]/.test(sarifFile)) throw new Error('sarif-file must be a single path.');
  const timeoutMs = Number(env.INPUT_TIMEOUT_MS || '30000');

  const result = scanTargets(targets, {
    cwd: process.cwd(),
    reportPaths: sarifFile ? [sarifFile] : [],
    fix,
    disabledRules,
    defaultTimeoutMs: Number.isFinite(timeoutMs) && timeoutMs >= 1000 ? timeoutMs : 30000,
  });

  // File names and diagnostic text are untrusted workflow input.
  const report = formatScanResult(result, format);
  if (/^\s*::|##\[/m.test(report)) {
    const token = randomUUID();
    process.stdout.write(`::stop-commands::${token}\n${report}::${token}::\n`);
  } else {
    process.stdout.write(report);
  }
  if (annotate) {
    const annotations = formatWorkflowAnnotations(result);
    if (annotations) {
      process.stdout.write(annotations);
    }
  }

  let writtenSarif = '';
  if (sarifFile) {
    const absSarif = path.resolve(process.cwd(), sarifFile);
    fs.mkdirSync(path.dirname(absSarif), { recursive: true });
    fs.writeFileSync(absSarif, formatSarif(result), 'utf8');
    writtenSarif = sarifFile;
  }

  appendGithubOutput(env.GITHUB_OUTPUT, {
    errors: String(result.summary.errors),
    warnings: String(result.summary.warnings),
    'total-findings': String(result.summary.totalFindings),
    'files-scanned': String(result.summary.filesScanned),
    'fixes-applied': String(result.summary.fixesApplied),
    'sarif-file': writtenSarif,
  });

  if (writeStepSummary) {
    appendStepSummary(env.GITHUB_STEP_SUMMARY, result, {
      includeRecommendations,
      sarifFile: writtenSarif,
    });
  }

  return computeExitCode(result.summary, failOn);
}

if (require.main === module) {
  try {
    process.exitCode = runGitHubAction(process.env);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`::error::MCP Config Guard failed: ${escapeWorkflowData(msg)}\n`);
    process.exitCode = 2;
  }
}
