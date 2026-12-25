import { RULE_CATALOG } from './rules';
import { OutputFormat, RuleId, ScanResult, Severity } from './types';

const REPO_URL = 'https://github.com/CraftCamp1/mcp-config-guard';
const SARIF_SCHEMA_URL = 'https://json.schemastore.org/sarif-2.1.0.json';

function severityToSarifLevel(severity: Severity): 'error' | 'warning' | 'note' {
  if (severity === 'error') return 'error';
  if (severity === 'warning') return 'warning';
  return 'note';
}

export function formatText(result: ScanResult): string {
  const lines: string[] = [];

  for (const file of result.files) {
    if (file.findings.length === 0) continue;
    lines.push(file.relativePath);
    for (const f of file.findings) {
      const loc = `${f.range.start.line + 1}:${f.range.start.character + 1}`.padEnd(7, ' ');
      const sev = f.severity.padEnd(7, ' ');
      const fixTag = f.quickFixes.length > 0 ? ' [fixable]' : '';
      lines.push(`  ${loc} ${sev} ${f.ruleId}  ${f.message}${fixTag}`);
    }
    lines.push('');
  }

  const s = result.summary;
  const parts = [
    `Scanned ${s.filesScanned} file(s)`,
    `${s.errors} error(s)`,
    `${s.warnings} warning(s)`,
  ];
  if (s.info > 0) parts.push(`${s.info} info`);
  if (s.fixesApplied > 0) parts.push(`${s.fixesApplied} auto-fixed`);

  if (s.filesScanned === 0) {
    lines.push('No MCP or AI agent config files found.');
  } else if (s.totalFindings === 0) {
    lines.push(`PASS: ${parts.join(', ')}.`);
  } else {
    lines.push(`Summary: ${parts.join(', ')}.`);
  }

  return lines.join('\n') + '\n';
}

export function formatJson(result: ScanResult): string {
  const payload = {
    tool: 'mcp-config-guard',
    version: result.version,
    summary: result.summary,
    files: result.files.map((file) => ({
      path: file.relativePath,
      kind: file.kind,
      fixesApplied: file.fixesApplied,
      findings: file.findings.map((f) => ({
        ruleId: f.ruleId,
        severity: f.severity,
        title: f.title,
        message: f.message,
        serverName: f.serverName ?? null,
        fixable: f.quickFixes.length > 0,
        location: {
          startLine: f.range.start.line + 1,
          startColumn: f.range.start.character + 1,
          endLine: f.range.end.line + 1,
          endColumn: f.range.end.character + 1,
        },
      })),
    })),
  };
  return JSON.stringify(payload, null, 2) + '\n';
}

export interface SarifLog {
  $schema: string;
  version: '2.1.0';
  runs: Array<{
    tool: {
      driver: {
        name: string;
        version: string;
        informationUri: string;
        rules: Array<{
          id: RuleId;
          name: string;
          shortDescription: { text: string };
          fullDescription: { text: string };
          helpUri: string;
          defaultConfiguration: { level: 'error' | 'warning' | 'note' };
          properties: {
            tags: string[];
            precision: string;
            'problem.severity': 'error' | 'warning' | 'recommendation';
          };
        }>;
      };
    };
    results: Array<{
      ruleId: RuleId;
      ruleIndex: number;
      level: 'error' | 'warning' | 'note';
      message: { text: string };
      locations: Array<{
        physicalLocation: {
          artifactLocation: { uri: string };
          region: {
            startLine: number;
            startColumn: number;
            endLine: number;
            endColumn: number;
          };
        };
      }>;
    }>;
  }>;
}

export function buildSarifObject(result: ScanResult): SarifLog {
  const ruleIndexById = new Map<RuleId, number>();
  const sarifRules = RULE_CATALOG.map((rule, idx) => {
    ruleIndexById.set(rule.id, idx);
    const level = severityToSarifLevel(rule.defaultSeverity);
    return {
      id: rule.id,
      name: rule.title.replace(/[^A-Za-z0-9]+/g, ''),
      shortDescription: { text: rule.title },
      fullDescription: { text: rule.description },
      helpUri: `${REPO_URL}#16-built-in-rules`,
      defaultConfiguration: { level },
      properties: {
        tags: ['security', 'mcp', rule.category],
        precision: 'high',
        'problem.severity':
          level === 'error' ? ('error' as const) : level === 'warning' ? ('warning' as const) : ('recommendation' as const),
      },
    };
  });

  const sarifResults: SarifLog['runs'][0]['results'] = [];

  for (const file of result.files) {
    const uri = file.relativePath.replace(/\\/g, '/').replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
    for (const f of file.findings) {
      const startLine = f.range.start.line + 1;
      const startColumn = f.range.start.character + 1;
      const endLine = Math.max(startLine, f.range.end.line + 1);
      const rawEndCol = f.range.end.character + 1;
      const endColumn =
        endLine === startLine ? Math.max(startColumn + 1, rawEndCol) : Math.max(1, rawEndCol);

      sarifResults.push({
        ruleId: f.ruleId,
        ruleIndex: ruleIndexById.get(f.ruleId) ?? 0,
        level: severityToSarifLevel(f.severity),
        message: { text: f.message },
        locations: [
          {
            physicalLocation: {
              artifactLocation: { uri },
              region: {
                startLine,
                startColumn,
                endLine,
                endColumn,
              },
            },
          },
        ],
      });
    }
  }

  return {
    $schema: SARIF_SCHEMA_URL,
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'mcp-config-guard',
            version: result.version,
            informationUri: REPO_URL,
            rules: sarifRules,
          },
        },
        results: sarifResults,
      },
    ],
  };
}

export function formatSarif(result: ScanResult): string {
  return JSON.stringify(buildSarifObject(result), null, 2) + '\n';
}

export function formatScanResult(result: ScanResult, format: OutputFormat): string {
  switch (format) {
    case 'json':
      return formatJson(result);
    case 'sarif':
      return formatSarif(result);
    case 'text':
    default:
      return formatText(result);
  }
}
