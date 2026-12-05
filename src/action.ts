import * as fs from 'node:fs';
import * as path from 'node:path';
import { computeExitCode } from './cli';
import { formatSarif, formatScanResult } from './formatters';
import { scanTargets } from './scanner';
import { FailOnLevel, OutputFormat, ScanResult } from './types';

function appendGithubOutput(outputFile: string | undefined, pairs: Record<string, string>): void {
  if (!outputFile) return;
  const lines = Object.entries(pairs).map(([k, v]) => `${k}=${v}`);
  fs.appendFileSync(outputFile, lines.join('\n') + '\n', 'utf8');
}

function appendStepSummary(summaryFile: string | undefined, result: ScanResult): void {
  if (!summaryFile) return;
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
        lines.push(
          `| \`${file.relativePath}\` | ${f.range.start.line + 1} | ${f.severity} | \`${f.ruleId}\` | ${safeMsg} |`
        );
      }
    }
    lines.push('');
  }

  fs.appendFileSync(summaryFile, lines.join('\n') + '\n', 'utf8');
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

  const fix = (env.INPUT_FIX ?? 'false').trim().toLowerCase() === 'true';
  const sarifFile = (env.INPUT_SARIF_FILE ?? '').trim();
  const timeoutMs = Number(env.INPUT_TIMEOUT_MS || '30000');

  const result = scanTargets(targets, {
    cwd: process.cwd(),
    fix,
    disabledRules,
    defaultTimeoutMs: Number.isFinite(timeoutMs) && timeoutMs >= 1000 ? timeoutMs : 30000,
  });

  process.stdout.write(formatScanResult(result, format));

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
    'files-scanned': String(result.summary.filesScanned),
    'fixes-applied': String(result.summary.fixesApplied),
    'sarif-file': writtenSarif,
  });

  appendStepSummary(env.GITHUB_STEP_SUMMARY, result);

  return computeExitCode(result.summary, failOn);
}

if (require.main === module) {
  try {
    process.exitCode = runGitHubAction(process.env);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`::error::MCP Config Guard failed: ${msg}\n`);
    process.exitCode = 2;
  }
}
