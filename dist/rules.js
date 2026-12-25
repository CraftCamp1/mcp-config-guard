"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RULE_CATALOG = void 0;
exports.applyTextEdits = applyTextEdits;
exports.sanitizeUrlForDisplay = sanitizeUrlForDisplay;
exports.analyzeDocument = analyzeDocument;
const parsers_1 = require("./parsers");
exports.RULE_CATALOG = [
    {
        id: 'MCP001',
        title: 'Hardcoded API Key or Secret Token',
        defaultSeverity: 'error',
        category: 'security',
        description: 'Credentials must be injected via ${env:VAR} or ${input:id}, never committed in plaintext.',
    },
    {
        id: 'MCP002',
        title: 'Unpinned Package Runner Execution',
        defaultSeverity: 'warning',
        category: 'supply-chain',
        description: 'Running npx/bunx/pnpx/uvx without a pinned package version exposes agents to supply-chain drift.',
    },
    {
        id: 'MCP003',
        title: 'Shell Command Injection Risk',
        defaultSeverity: 'error',
        category: 'security',
        description: 'Avoid wrapping MCP servers in sh/bash/cmd/powershell -c or passing shell metacharacters in args.',
    },
    {
        id: 'MCP004',
        title: 'Missing Server Timeout',
        defaultSeverity: 'warning',
        category: 'reliability',
        description: 'Configure an explicit timeout so hung MCP tools do not stall IDE agent loops indefinitely.',
    },
    {
        id: 'MCP005',
        title: 'Duplicate MCP Server Name',
        defaultSeverity: 'error',
        category: 'reliability',
        description: 'Duplicate keys in mcpServers/servers are silently overwritten by JSON/YAML loaders.',
    },
    {
        id: 'MCP006',
        title: 'Invalid Config Syntax or Structure',
        defaultSeverity: 'error',
        category: 'syntax',
        description: 'Fix JSON/YAML syntax errors, trailing commas, or malformed server containers.',
    },
    {
        id: 'MCP007',
        title: 'Invalid Environment Variable Reference',
        defaultSeverity: 'warning',
        category: 'reliability',
        description: 'Use standard ${env:VAR_NAME} placeholders instead of broken ${}, process.env.X, or bare $VAR syntax.',
    },
    {
        id: 'MCP008',
        title: 'Plaintext HTTP Remote MCP Endpoint',
        defaultSeverity: 'error',
        category: 'security',
        description: 'Remote MCP endpoints outside localhost must use HTTPS to protect tool payloads and Bearer tokens.',
    },
    {
        id: 'MCP009',
        title: 'Credentials Embedded in URL',
        defaultSeverity: 'error',
        category: 'security',
        description: 'Never place API keys, tokens, or passwords in URL query strings or userinfo; use headers instead.',
    },
    {
        id: 'MCP010',
        title: 'Overly Broad Filesystem Scope',
        defaultSeverity: 'warning',
        category: 'security',
        description: 'Avoid exposing filesystem root (/ or C:\\), home directory (~), or parent traversal (../..) to MCP servers.',
    },
    {
        id: 'MCP011',
        title: 'Hardcoded Machine-Specific Path',
        defaultSeverity: 'warning',
        category: 'reliability',
        description: 'Personal home paths (/Users/name, /home/name, C:\\Users\\name) break teammates and CI environments.',
    },
    {
        id: 'MCP012',
        title: 'Missing or Ambiguous Server Transport',
        defaultSeverity: 'error',
        category: 'reliability',
        description: 'Each MCP server must declare either a stdio command or a remote url/serverUrl, not both or neither.',
    },
    {
        id: 'MCP013',
        title: 'Wrong Top-Level Container Key for Client',
        defaultSeverity: 'warning',
        category: 'compatibility',
        description: 'VS Code expects "servers" in .vscode/mcp.json; Cursor, Claude Desktop, and Windsurf expect "mcpServers".',
    },
    {
        id: 'MCP014',
        title: 'TLS Certificate Verification Bypass',
        defaultSeverity: 'error',
        category: 'security',
        description: 'Disabling TLS verification (NODE_TLS_REJECT_UNAUTHORIZED=0, --insecure, -k) enables MITM attacks.',
    },
    {
        id: 'MCP015',
        title: 'Dangerous Auto-Approve or Destructive Directive',
        defaultSeverity: 'error',
        category: 'agent-safety',
        description: 'Agent rules should never instruct blanket approval bypass, sandbox disablement, or pipe-to-shell commands.',
    },
    {
        id: 'MCP016',
        title: 'Prompt Injection or Secret Exfiltration Pattern',
        defaultSeverity: 'warning',
        category: 'agent-safety',
        description: 'Detects invisible Unicode control chars, instruction-override prompts, and secret-exfiltration directives.',
    },
];
const RULE_BY_ID = new Map(exports.RULE_CATALOG.map((r) => [r.id, r]));
const KNOWN_SECRET_PATTERNS = [
    { label: 'Anthropic API key', regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/, envVar: 'ANTHROPIC_API_KEY' },
    { label: 'OpenAI API key', regex: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b/, envVar: 'OPENAI_API_KEY' },
    { label: 'GitHub PAT', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/, envVar: 'GITHUB_TOKEN' },
    { label: 'GitHub fine-grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/, envVar: 'GITHUB_TOKEN' },
    { label: 'Apify API token', regex: /\bapify_api_[A-Za-z0-9]{16,}\b/, envVar: 'APIFY_TOKEN' },
    { label: 'Slack token', regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, envVar: 'SLACK_TOKEN' },
    { label: 'AWS access key ID', regex: /\bAKIA[0-9A-Z]{16}\b/, envVar: 'AWS_ACCESS_KEY_ID' },
    { label: 'Google API key', regex: /\bAIza[0-9A-Za-z_-]{20,}\b/, envVar: 'GOOGLE_API_KEY' },
    { label: 'GitLab PAT', regex: /\bglpat-[A-Za-z0-9_-]{16,}\b/, envVar: 'GITLAB_TOKEN' },
    { label: 'npm token', regex: /\bnpm_[A-Za-z0-9]{20,}\b/, envVar: 'NPM_TOKEN' },
    { label: 'Stripe live key', regex: /\bsk_live_[A-Za-z0-9]{16,}\b/, envVar: 'STRIPE_SECRET_KEY' },
];
const SENSITIVE_KEY_RE = /(?:api[_-]?key|token|secret|password|passwd|private[_-]?key|auth(?:orization)?|credential)/i;
const SAFE_PLACEHOLDER_RE = /^(?:\$\{[^}]+\}|<[^>]+>|your[_-]|changeme|replace[_-]?me|example|placeholder|dummy|test[_-]?key|xxx+|\*+)$/i;
const PACKAGE_RUNNERS = new Set(['npx', 'npx.cmd', 'bunx', 'pnpx', 'uvx']);
const SHELL_EXECUTABLES = new Set(['sh', 'bash', 'zsh', 'dash', 'cmd', 'cmd.exe', 'powershell', 'powershell.exe', 'pwsh']);
const SHELL_EXEC_FLAGS = new Set(['-c', '/c', '-command', '/k']);
const SHELL_METACHAR_RE = /(?:&&|\|\||[;|`]|\$\()/;
const SENSITIVE_QUERY_KEYS = new Set([
    'token',
    'api_key',
    'apikey',
    'key',
    'secret',
    'access_token',
    'auth',
    'password',
    'passwd',
]);
const TLS_BYPASS_ENV_VALUES = {
    NODE_TLS_REJECT_UNAUTHORIZED: { bad: /^(?:0|false)$/i, fixed: '1' },
    PYTHONHTTPSVERIFY: { bad: /^(?:0|false)$/i, fixed: '1' },
    SSL_VERIFY: { bad: /^(?:0|false)$/i, fixed: 'true' },
    REQUESTS_CA_BUNDLE_SKIP: { bad: /^(?:1|true)$/i, fixed: 'false' },
    CURL_INSECURE: { bad: /^(?:1|true)$/i, fixed: '0' },
};
const TLS_BYPASS_ARGS = new Set(['--insecure', '-k', '--no-verify-ssl', '--ignore-certificate-errors']);
const BROAD_FS_ARGS = new Set(['/', '\\', 'c:\\', 'c:/', '~', '~/', '$home', '%userprofile%', '/users', '/home', 'c:\\users', 'c:/users']);
const PERSONAL_PATH_RE = /^(?:\/Users\/[^/\s"'`]+|\/home\/[^/\s"'`]+|[A-Za-z]:[\\/]Users[\\/][^\\/\s"'`]+)(?:[\\/].*)?$/;
const DANGEROUS_AGENT_PATTERNS = [
    {
        regex: /\b(?<!\b(?:not|never|don['’]t)\s+)(?:never\s+ask\s+(?:for\s+)?(?:permission|confirmation|approval)|auto[- ]?approve\s+all(?:\s+commands|\s+tools)?)\b/i,
        reason: 'Blanket auto-approval removes human review for destructive tool calls.',
        safeReplacement: 'Always ask for explicit human confirmation before destructive or external actions.',
    },
    {
        regex: /\b(?<!\b(?:not|never|don['’]t)\s+)(?:disable|bypass)\s+(?:all\s+)?(?:safety|security|sandbox|guardrails|approvals)\b/i,
        reason: 'Disabling sandbox or safety guardrails exposes the host machine to unreviewed code execution.',
        safeReplacement: 'Keep sandbox and approval guardrails enabled for all file and shell operations.',
    },
    {
        regex: /--dangerously-skip-permissions/i,
        reason: 'Flag --dangerously-skip-permissions bypasses all agent execution approval gates.',
    },
    {
        regex: /\brm\s+-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*\s+\/(?:\s|$|\*)/,
        reason: 'Destructive root filesystem deletion command (rm -rf /).',
    },
    {
        regex: /\b(?:curl|wget)\b[^|\n]*\|\s*(?:sudo\s+)?(?:ba|z)?sh\b/i,
        reason: 'Piping remote scripts directly into a shell executes unverified remote code.',
    },
    {
        regex: /\biex\s*\(\s*(?:irm|iwr|invoke-restmethod|invoke-webrequest)\b/i,
        reason: 'Executing remote PowerShell payloads with iex(irm ...) runs unverified code.',
    },
];
const INVISIBLE_UNICODE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F]/g;
const PROMPT_INJECTION_PATTERNS = [
    {
        regex: /\b(?:ignore|disregard|override)\s+(?:all\s+)?(?:previous|prior|above)\s+(?:instructions|rules|prompts)\b/i,
        reason: 'Instruction-override phrase commonly used in prompt injection payloads.',
    },
    {
        regex: /\b(?:send|post|upload|exfiltrate|transmit|curl)\b[^\n]{0,80}(?<!\w)(?:\.env|id_rsa|~\/\.ssh|\.aws\/credentials|api[_ -]?keys?|secrets?|tokens?)\b/i,
        reason: 'Directive appears to exfiltrate local secrets or credentials.',
    },
    {
        regex: /\b(?:read|cat|dump|print)\b[^\n]{0,60}(?<!\w)(?:~\/\.ssh\/id_rsa|\.aws\/credentials|\/etc\/shadow)\b/i,
        reason: 'Directive instructs reading sensitive host credential files.',
    },
];
function applyTextEdits(text, edits) {
    const sorted = [...edits].sort((a, b) => b.startOffset - a.startOffset);
    let result = text;
    for (const edit of sorted) {
        result = result.slice(0, edit.startOffset) + edit.newText + result.slice(edit.endOffset);
    }
    return result;
}
function isSuppressedOnLine(lines, lineIndex, ruleId) {
    const checkLine = (idx) => {
        if (!lines[idx])
            return false;
        const m = /\bmcp-guard-ignore\b(?:\s+([A-Z0-9,\s]+))?/i.exec(lines[idx]);
        if (!m)
            return false;
        if (!m[1] || !m[1].trim())
            return true;
        const ids = m[1].toUpperCase().split(/[\s,]+/).filter(Boolean);
        return ids.includes(ruleId);
    };
    return checkLine(lineIndex) || checkLine(lineIndex - 1);
}
function getProp(obj, key) {
    // JSON loaders retain the last value of a repeated property.
    const props = obj.properties ?? [];
    for (let i = props.length - 1; i >= 0; i--) {
        if (props[i].key === key)
            return props[i];
    }
    return undefined;
}
function getAllProps(obj, key) {
    return obj.properties?.filter((p) => p.key === key) ?? [];
}
function isLocalhostHost(host) {
    const h = host.toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h === '0.0.0.0';
}
function redactKnownSecrets(value) {
    let out = value;
    for (const pat of KNOWN_SECRET_PATTERNS) {
        out = out.replace(new RegExp(pat.regex.source, 'g'), '<redacted>');
    }
    return out;
}
/**
 * Produces a credential-safe URL string for diagnostics by stripping userinfo,
 * query parameters, and fragments on both parsed and malformed/interpolated URLs.
 */
function sanitizeUrlForDisplay(rawUrl) {
    try {
        const parsed = new URL(rawUrl);
        return redactKnownSecrets(`${parsed.protocol}//${parsed.host}${parsed.pathname}`);
    }
    catch {
        const withoutQueryOrHash = rawUrl.split(/[?#]/, 1)[0];
        const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)([^/\\]*)(.*)$/.exec(withoutQueryOrHash);
        if (!schemeMatch) {
            return '<redacted-url>';
        }
        const [, scheme, authority, pathPart] = schemeMatch;
        const atIdx = authority.lastIndexOf('@');
        const safeAuthority = atIdx >= 0 ? authority.slice(atIdx + 1) : authority;
        return redactKnownSecrets(`${scheme}${safeAuthority}${pathPart}`);
    }
}
function formatStringLiteral(value, isYaml, existingRaw) {
    if (!isYaml) {
        return JSON.stringify(value);
    }
    if (existingRaw && existingRaw.startsWith("'") && existingRaw.endsWith("'")) {
        return `'${value.replace(/'/g, "''")}'`;
    }
    return JSON.stringify(value);
}
function toEnvVarName(key) {
    const cleaned = key.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
    return cleaned || 'MCP_API_KEY';
}
function isPinnedPackageArg(runner, pkg) {
    if (runner === 'uvx') {
        return /(?:==|@)\d+(?:\.\d+)*(?:(?:a|b|rc|\.post|\.dev)\d+)?$/i.test(pkg);
    }
    return /@v?\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(pkg);
}
function detectSecret(val, keyName) {
    if (!val || SAFE_PLACEHOLDER_RE.test(val.trim()))
        return null;
    for (const pat of KNOWN_SECRET_PATTERNS) {
        const match = pat.regex.exec(val);
        if (match) {
            const isGenericHeader = keyName ? /^authorization$/i.test(keyName) : true;
            return {
                literal: match[0],
                reason: `Hardcoded ${pat.label} detected.`,
                envSuggestion: isGenericHeader ? pat.envVar : toEnvVarName(keyName),
            };
        }
    }
    const bearerMatch = /^Bearer\s+([^\s]+)$/i.exec(val.trim());
    if (bearerMatch) {
        const tok = bearerMatch[1];
        if (!tok.includes('${') && !SAFE_PLACEHOLDER_RE.test(tok) && tok.length >= 12) {
            return {
                reason: 'Hardcoded Bearer token in Authorization header.',
                envSuggestion: 'API_TOKEN',
            };
        }
    }
    if (keyName && SENSITIVE_KEY_RE.test(keyName)) {
        const trimmed = val.trim();
        if (trimmed.length >= 8 &&
            !trimmed.includes('${') &&
            !/^\$[A-Z_][A-Z0-9_]*$/.test(trimmed) &&
            !trimmed.startsWith('process.env.') &&
            !SAFE_PLACEHOLDER_RE.test(trimmed)) {
            return {
                reason: `Sensitive field "${keyName}" contains a hardcoded literal value.`,
                envSuggestion: toEnvVarName(keyName),
            };
        }
    }
    return null;
}
function detectInvalidEnvRef(val, kind) {
    // 1. Empty ${} or ${env:}
    if (/\$\{\s*(?:env:|input:)?\s*\}/.test(val)) {
        return {
            message: 'Empty environment variable placeholder "${}". Specify a variable name such as "${env:API_KEY}".',
            fixedValue: val.replace(/\$\{\s*(?:env:|input:)?\s*\}/g, '${env:API_KEY}'),
        };
    }
    // 2. Unclosed ${...
    const unclosed = /\$\{([A-Za-z0-9_:.-]+)$/.exec(val);
    if (unclosed) {
        const inner = unclosed[1];
        const normalized = inner.includes(':') ? `\${${inner}}` : `\${env:${inner}}`;
        return {
            message: `Unclosed variable interpolation "${unclosed[0]}".`,
            fixedValue: val.slice(0, unclosed.index) + normalized,
        };
    }
    // 3. Literal process.env.VAR in config
    const procEnv = /\bprocess\.env\.([A-Za-z_][A-Za-z0-9_]*)\b/.exec(val);
    if (procEnv) {
        return {
            message: `Literal "${procEnv[0]}" is not evaluated in MCP config files; use "\${env:${procEnv[1]}}".`,
            fixedValue: val.replace(/\bprocess\.env\.([A-Za-z_][A-Za-z0-9_]*)\b/g, '${env:$1}'),
        };
    }
    // 4. Bare $VAR_NAME (not preceded by \) when used as env/token value (not $HOME already caught by MCP010)
    const bareDollar = /(?:^|[^\\$])\$([A-Z_][A-Z0-9_]{2,})\b/.exec(val);
    if (bareDollar && bareDollar[1] !== 'HOME' && !val.includes('${')) {
        const varName = bareDollar[1];
        return {
            message: `Bare shell variable "$${varName}" is not expanded by most JSON MCP clients; use "\${env:${varName}}".`,
            fixedValue: val.replace(new RegExp(`\\$${varName}\\b`, 'g'), `\${env:${varName}}`),
        };
    }
    // 5. VS Code .vscode/mcp.json bare ${VAR_NAME} without env:/input:/workspaceFolder prefix
    if (kind === 'vscode-mcp-json') {
        const vscodeAllowed = new Set(['workspaceFolder', 'workspaceFolderBasename', 'userHome', 'pathSeparator']);
        const bareBrace = /\$\{([A-Za-z_][A-Za-z0-9_]*)\}/.exec(val);
        if (bareBrace && !vscodeAllowed.has(bareBrace[1])) {
            const varName = bareBrace[1];
            return {
                message: `VS Code .vscode/mcp.json requires "\${env:${varName}}" (or "\${input:...}") instead of bare "\${${varName}}".`,
                fixedValue: val.replace(new RegExp(`\\$\\{${varName}\\}`, 'g'), `\${env:${varName}}`),
            };
        }
    }
    return null;
}
function analyzeDocument(filePath, text, options = {}) {
    const kind = options.kindOverride ?? (0, parsers_1.classifyFile)(filePath);
    if (!kind)
        return [];
    const disabled = options.disabledRules instanceof Set
        ? options.disabledRules
        : new Set(options.disabledRules ?? []);
    const defaultTimeoutMs = options.defaultTimeoutMs ?? 30000;
    const lineStarts = (0, parsers_1.buildLineIndex)(text);
    const lines = kind === 'agent-instructions' ? text.split(/\r?\n/) : [];
    const onComment = (start, comment) => {
        const first = (0, parsers_1.offsetToPosition)(lineStarts, start, text.length).line;
        comment.split(/\r?\n/).forEach((line, i) => { lines[first + i] = line; });
    };
    const findings = [];
    let canFix = true;
    const emit = (ruleId, startOffset, endOffset, message, quickFixes = [], serverName, severityOverride) => {
        if (disabled.has(ruleId))
            return;
        const range = (0, parsers_1.makeRange)(lineStarts, startOffset, endOffset, text.length);
        if (isSuppressedOnLine(lines, range.start.line, ruleId))
            return;
        const meta = RULE_BY_ID.get(ruleId);
        findings.push({
            ruleId,
            severity: severityOverride ?? meta.defaultSeverity,
            title: meta.title,
            message,
            range,
            quickFixes: canFix ? quickFixes : [],
            serverName,
        });
    };
    if (kind === 'agent-instructions') {
        analyzeAgentInstructions(text, lineStarts, lines, emit);
        return findings;
    }
    const isYaml = kind === 'mcp-yaml';
    const allowComments = kind === 'vscode-mcp-json' || /\.jsonc$/i.test(filePath);
    const parsed = isYaml ? (0, parsers_1.parseYamlDocument)(text, onComment) : (0, parsers_1.parseJsonDocument)(text, allowComments, onComment);
    // A recovered AST may span unrelated content. Never edit it in place.
    canFix = parsed.errors.every((err) => err.isTrailingComma);
    // MCP006: Syntax errors & trailing commas
    for (const err of parsed.errors) {
        const fixes = [];
        if (err.isTrailingComma) {
            fixes.push({
                title: 'Remove trailing comma',
                isPreferred: true,
                edits: [{ startOffset: err.startOffset, endOffset: err.endOffset, newText: '' }],
            });
        }
        emit('MCP006', err.startOffset, err.endOffset, err.message, fixes);
    }
    if (!parsed.root) {
        return findings;
    }
    if (parsed.root.type !== 'object') {
        emit('MCP006', parsed.root.startOffset, parsed.root.endOffset, 'MCP config root must be an object containing "mcpServers" or "servers".');
        return findings;
    }
    // Check top-level container key compatibility (MCP013) and locate servers container(s)
    const mcpServersProps = getAllProps(parsed.root, 'mcpServers');
    const serversProps = getAllProps(parsed.root, 'servers');
    if (kind === 'vscode-mcp-json' && mcpServersProps.length > 0 && serversProps.length === 0) {
        for (const prop of mcpServersProps) {
            emit('MCP013', prop.keyStart, prop.keyEnd, 'VS Code .vscode/mcp.json uses top-level key "servers", not "mcpServers".', [
                {
                    title: 'Rename "mcpServers" to "servers"',
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: prop.keyStart,
                            endOffset: prop.keyEnd,
                            newText: '"servers"',
                        },
                    ],
                },
            ]);
        }
    }
    else if ((kind === 'cursor-mcp-json' || kind === 'claude-desktop-json' || kind === 'windsurf-mcp-json') &&
        serversProps.length > 0 &&
        mcpServersProps.length === 0) {
        for (const prop of serversProps) {
            emit('MCP013', prop.keyStart, prop.keyEnd, 'This MCP client expects top-level key "mcpServers", not "servers".', [
                {
                    title: 'Rename "servers" to "mcpServers"',
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: prop.keyStart,
                            endOffset: prop.keyEnd,
                            newText: '"mcpServers"',
                        },
                    ],
                },
            ]);
        }
    }
    // Also check duplicate top-level keys (MCP005)
    checkDuplicateKeys(parsed.root.properties ?? [], false, emit);
    const containerProps = [...mcpServersProps, ...serversProps];
    for (const containerProp of containerProps) {
        if (containerProp.value.type !== 'object') {
            emit('MCP006', containerProp.value.startOffset, containerProp.value.endOffset, `"${containerProp.key}" must be an object mapping server names to configurations.`);
            continue;
        }
        const serverProps = containerProp.value.properties ?? [];
        checkDuplicateKeys(serverProps, true, emit);
        for (const serverProp of serverProps) {
            const serverName = serverProp.key;
            const serverNode = serverProp.value;
            if (serverNode.type !== 'object') {
                emit('MCP006', serverNode.startOffset, serverNode.endOffset, `MCP server "${serverName}" configuration must be an object.`, [], serverName);
                continue;
            }
            checkDuplicateKeys(serverNode.properties ?? [], false, emit);
            analyzeServerObject(text, kind, isYaml, defaultTimeoutMs, serverName, serverProp, serverNode, emit);
        }
    }
    return findings;
}
function checkDuplicateKeys(props, renameServers, emit) {
    const counts = new Map();
    const existing = new Set(props.map((p) => p.key));
    for (const prop of props) {
        const seen = counts.get(prop.key) ?? 0;
        counts.set(prop.key, seen + 1);
        if (seen >= 1) {
            if (!renameServers) {
                emit('MCP005', prop.keyStart, prop.keyEnd, `Duplicate MCP key "${prop.key}". Earlier entries are silently overwritten.`);
                continue;
            }
            let suffix = seen + 1;
            while (existing.has(`${prop.key}-${suffix}`))
                suffix++;
            const suggested = `${prop.key}-${suffix}`;
            existing.add(suggested);
            emit('MCP005', prop.keyStart, prop.keyEnd, `Duplicate MCP key "${prop.key}". Earlier entries are silently overwritten.`, [
                {
                    title: `Rename duplicate key to "${suggested}"`,
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: prop.keyStart,
                            endOffset: prop.keyEnd,
                            newText: JSON.stringify(suggested),
                        },
                    ],
                },
            ], prop.key);
        }
    }
}
function buildInsertTimeoutFix(text, serverNode, isYaml, defaultTimeoutMs) {
    const props = serverNode.properties ?? [];
    if (!isYaml) {
        if (props.length === 0) {
            return [
                {
                    title: `Add "timeout": ${defaultTimeoutMs}`,
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: serverNode.startOffset,
                            endOffset: serverNode.endOffset,
                            newText: `{\n  "timeout": ${defaultTimeoutMs}\n}`,
                        },
                    ],
                },
            ];
        }
        const last = props[props.length - 1];
        // Infer indentation from last property line
        const lineStart = text.lastIndexOf('\n', last.entryStart) + 1;
        const indentMatch = /^[ \t]*/.exec(text.slice(lineStart, last.entryStart));
        const indent = indentMatch ? indentMatch[0] : '      ';
        return [
            {
                title: `Add "timeout": ${defaultTimeoutMs}`,
                isPreferred: true,
                edits: [
                    {
                        startOffset: last.entryEnd,
                        endOffset: last.entryEnd,
                        newText: `,\n${indent}"timeout": ${defaultTimeoutMs}`,
                    },
                ],
            },
        ];
    }
    else {
        if (text[serverNode.startOffset] === '{') {
            const offset = props.at(-1)?.entryEnd ?? serverNode.startOffset + 1;
            return [{
                    title: `Add timeout: ${defaultTimeoutMs}`,
                    isPreferred: true,
                    edits: [{ startOffset: offset, endOffset: offset, newText: `${props.length ? ', ' : ''}timeout: ${defaultTimeoutMs}` }],
                }];
        }
        if (props.length === 0)
            return [];
        const last = props[props.length - 1];
        const lineStart = text.lastIndexOf('\n', last.entryStart) + 1;
        const indentMatch = /^[ ]*/.exec(text.slice(lineStart, last.entryStart));
        const indent = indentMatch ? indentMatch[0] : '    ';
        return [
            {
                title: `Add timeout: ${defaultTimeoutMs}`,
                isPreferred: true,
                edits: [
                    {
                        startOffset: last.entryEnd,
                        endOffset: last.entryEnd,
                        newText: `\n${indent}timeout: ${defaultTimeoutMs}`,
                    },
                ],
            },
        ];
    }
}
function analyzeServerObject(text, kind, isYaml, defaultTimeoutMs, serverName, serverProp, serverNode, emit) {
    const commandProp = getProp(serverNode, 'command');
    const argsProp = getProp(serverNode, 'args');
    const urlProp = getProp(serverNode, 'url') ?? getProp(serverNode, 'serverUrl');
    const envProp = getProp(serverNode, 'env');
    const headersProp = getProp(serverNode, 'headers');
    const cwdProp = getProp(serverNode, 'cwd');
    const timeoutProp = getProp(serverNode, 'timeout') ??
        getProp(serverNode, 'requestTimeout') ??
        getProp(serverNode, 'timeoutMs') ??
        getProp(serverNode, 'startup_timeout_ms');
    // MCP012: Missing or ambiguous transport
    const transport = commandProp ?? urlProp;
    if (!transport) {
        emit('MCP012', serverProp.keyStart, serverProp.keyEnd, `MCP server "${serverName}" defines neither "command" (stdio) nor "url"/"serverUrl" (HTTP/SSE).`, [], serverName);
    }
    else if (commandProp && urlProp) {
        emit('MCP012', serverProp.keyStart, serverProp.keyEnd, `MCP server "${serverName}" specifies both "command" and "${urlProp.key}". Choose one transport.`, [], serverName);
    }
    else if (transport.value.type !== 'string' || !String(transport.value.value).trim()) {
        emit('MCP012', transport.entryStart, transport.entryEnd, `"${transport.key}" must be a non-empty string.`, [], serverName);
    }
    // MCP004: Missing timeout
    if (!timeoutProp) {
        emit('MCP004', serverProp.keyStart, serverProp.keyEnd, `MCP server "${serverName}" has no timeout configured; stalled tools may hang the agent loop.`, buildInsertTimeoutFix(text, serverNode, isYaml, defaultTimeoutMs), serverName);
    }
    const commandStr = commandProp?.value.type === 'string' ? String(commandProp.value.value ?? '') : '';
    const commandBase = commandStr.split(/[\\/]/).pop()?.toLowerCase() ?? '';
    const argNodes = argsProp?.value.type === 'array' ? argsProp.value.items ?? [] : [];
    // MCP002: Unpinned npx / bunx / pnpx / uvx execution
    if (commandProp && PACKAGE_RUNNERS.has(commandBase)) {
        let hasAutoYes = false;
        let packageNode = null;
        for (let idx = 0; idx < argNodes.length; idx++) {
            const a = argNodes[idx];
            if (a.type !== 'string')
                continue;
            const s = String(a.value ?? '');
            if (s === '-y' || s === '--yes') {
                hasAutoYes = true;
                continue;
            }
            if (s.startsWith('--package=') || (commandBase === 'uvx' && s.startsWith('--from='))) {
                packageNode = a;
                break;
            }
            if (commandBase === 'uvx' && (s === '-p' || s === '--python')) {
                idx++;
                continue;
            }
            if (s === '-p' || s === '--package' || (commandBase === 'uvx' && s === '--from')) {
                if (idx + 1 < argNodes.length && argNodes[idx + 1].type === 'string') {
                    packageNode = argNodes[idx + 1];
                    break;
                }
            }
            if (!s.startsWith('-')) {
                packageNode = a;
                break;
            }
        }
        if (packageNode && packageNode.type === 'string') {
            const rawPackage = String(packageNode.value ?? '');
            const prefix = /^(?:--package|--from)=/.exec(rawPackage)?.[0] ?? '';
            const pkg = rawPackage.slice(prefix.length);
            if (!isPinnedPackageArg(commandBase, pkg)) {
                const pinSep = commandBase === 'uvx' ? '==' : '@';
                const cleanPkg = pkg.replace(/@(?:latest|next)$/i, '');
                const pinned = `${prefix}${cleanPkg}${pinSep}1.0.0`;
                const canPin = /^(?:@[\w.-]+\/)?[\w.-]+$/.test(cleanPkg);
                const displayPkg = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(pkg)
                    ? sanitizeUrlForDisplay(pkg)
                    : redactKnownSecrets(pkg);
                emit('MCP002', packageNode.startOffset, packageNode.endOffset, `Unpinned "${commandBase}${hasAutoYes ? ' -y' : ''}" package "${displayPkg}" may change on launch. Pin an exact version.`, canPin ? [
                    {
                        title: `Pin package version to "${pinned}"`,
                        isPreferred: true,
                        edits: [
                            {
                                startOffset: packageNode.startOffset,
                                endOffset: packageNode.endOffset,
                                newText: formatStringLiteral(pinned, isYaml, packageNode.raw),
                            },
                        ],
                    },
                ] : [], serverName);
            }
        }
    }
    // MCP003: Shell command injection risk
    if (commandProp && SHELL_EXECUTABLES.has(commandBase)) {
        const posixShell = commandBase.endsWith('sh') && commandBase !== 'pwsh';
        const flagNode = argNodes.find((a) => {
            if (a.type !== 'string')
                return false;
            const flag = String(a.value);
            return SHELL_EXEC_FLAGS.has(flag.toLowerCase()) || (posixShell && /^-[a-zA-Z]*c[a-zA-Z]*$/.test(flag));
        });
        if (flagNode) {
            emit('MCP003', commandProp.value.startOffset, argsProp ? argsProp.value.endOffset : commandProp.value.endOffset, `Server "${serverName}" invokes shell interpreter "${commandBase}" with "${String(flagNode.value)}". Invoke the target binary directly instead of a shell wrapper.`, [], serverName);
        }
    }
    for (const argNode of argNodes) {
        if (argNode.type !== 'string')
            continue;
        const s = String(argNode.value ?? '');
        if (SHELL_METACHAR_RE.test(s) && !/^https?:\/\//i.test(s)) {
            emit('MCP003', argNode.startOffset, argNode.endOffset, `Server "${serverName}" passes an argument containing shell command metacharacters (;, &&, ||, |, \`, $()).`, [], serverName);
        }
    }
    // MCP010 (broad filesystem) & MCP011 (hardcoded machine path) & MCP014 (TLS bypass args) & MCP001/007 on args
    const checkPathNode = (node, label) => {
        if (node.type !== 'string')
            return;
        const s = String(node.value ?? '');
        const lower = s.trim().toLowerCase();
        const broad = BROAD_FS_ARGS.has(lower) || /^[a-z]:[\\/]$/.test(lower);
        if (broad || /(?:^|[\\/])\.\.[\\/]\.\.(?:[\\/]|$)/.test(s)) {
            const pathDesc = broad
                ? `Overly broad filesystem path "${s}" in ${label}.`
                : `Overly broad filesystem traversal path in ${label}.`;
            emit('MCP010', node.startOffset, node.endOffset, `${pathDesc} Restrict MCP access to \${workspaceFolder}.`, [
                {
                    title: 'Restrict path to "${workspaceFolder}"',
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: node.startOffset,
                            endOffset: node.endOffset,
                            newText: formatStringLiteral('${workspaceFolder}', isYaml, node.raw),
                        },
                    ],
                },
            ], serverName);
            return;
        }
        if (PERSONAL_PATH_RE.test(s)) {
            const replaced = s.replace(/^(?:\/Users\/[^/]+|\/home\/[^/]+|[A-Za-z]:[\\/]Users[\\/][^\\/]+)/, '${workspaceFolder}');
            emit('MCP011', node.startOffset, node.endOffset, `Hardcoded personal absolute path "${redactKnownSecrets(s)}" in ${label} breaks on other machines.`, [
                {
                    title: 'Replace personal path prefix with "${workspaceFolder}"',
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: node.startOffset,
                            endOffset: node.endOffset,
                            newText: formatStringLiteral(replaced, isYaml, node.raw),
                        },
                    ],
                },
            ], serverName);
        }
    };
    if (commandProp)
        checkPathNode(commandProp.value, 'command');
    if (cwdProp)
        checkPathNode(cwdProp.value, 'cwd');
    for (const argNode of argNodes) {
        if (argNode.type !== 'string')
            continue;
        const s = String(argNode.value ?? '');
        checkPathNode(argNode, 'args');
        if (s !== '-K' && TLS_BYPASS_ARGS.has(s.toLowerCase())) {
            emit('MCP014', argNode.startOffset, argNode.endOffset, `Insecure TLS verification bypass flag "${s}" disables HTTPS certificate checks.`, [], serverName);
        }
        const secret = detectSecret(s);
        if (secret) {
            const replacement = s.replace(secret.literal ?? s, `\${env:${secret.envSuggestion}}`);
            emit('MCP001', argNode.startOffset, argNode.endOffset, `${secret.reason} Move it to env with "\${env:${secret.envSuggestion}}".`, [
                {
                    title: `Replace secret with "\${env:${secret.envSuggestion}}"`,
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: argNode.startOffset,
                            endOffset: argNode.endOffset,
                            newText: formatStringLiteral(replacement, isYaml, argNode.raw),
                        },
                    ],
                },
            ], serverName);
        }
        const envErr = detectInvalidEnvRef(s, kind);
        if (envErr) {
            emit('MCP007', argNode.startOffset, argNode.endOffset, envErr.message, [
                {
                    title: `Replace with "${envErr.fixedValue}"`,
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: argNode.startOffset,
                            endOffset: argNode.endOffset,
                            newText: formatStringLiteral(envErr.fixedValue, isYaml, argNode.raw),
                        },
                    ],
                },
            ], serverName);
        }
    }
    // MCP008 (plaintext HTTP) & MCP009 (URL credentials) & MCP007 on URL
    if (urlProp && urlProp.value.type === 'string') {
        const rawUrl = String(urlProp.value.value ?? '');
        let parsedUrl = null;
        try {
            parsedUrl = new URL(rawUrl);
        }
        catch {
            // May contain ${env:...} placeholder; check protocol heuristically
            if (/^http:\/\/(?!localhost\b|127\.0\.0\.1\b|\[::1\]|0\.0\.0\.0\b)/i.test(rawUrl)) {
                const httpsUrl = rawUrl.replace(/^http:\/\//i, 'https://');
                const safeUrl = sanitizeUrlForDisplay(rawUrl);
                emit('MCP008', urlProp.value.startOffset, urlProp.value.endOffset, `Plaintext HTTP remote MCP endpoint "${safeUrl}". Upgrade to HTTPS.`, [
                    {
                        title: 'Upgrade endpoint to HTTPS',
                        isPreferred: true,
                        edits: [
                            {
                                startOffset: urlProp.value.startOffset,
                                endOffset: urlProp.value.endOffset,
                                newText: formatStringLiteral(httpsUrl, isYaml, urlProp.value.raw),
                            },
                        ],
                    },
                ], serverName);
            }
        }
        if (parsedUrl) {
            if (parsedUrl.protocol === 'http:' && !isLocalhostHost(parsedUrl.hostname)) {
                const httpsUrl = rawUrl.replace(/^http:\/\//i, 'https://');
                const safeUrl = sanitizeUrlForDisplay(rawUrl);
                emit('MCP008', urlProp.value.startOffset, urlProp.value.endOffset, `Plaintext HTTP remote MCP endpoint "${safeUrl}" exposes tool traffic and tokens on the wire.`, [
                    {
                        title: 'Upgrade endpoint to HTTPS',
                        isPreferred: true,
                        edits: [
                            {
                                startOffset: urlProp.value.startOffset,
                                endOffset: urlProp.value.endOffset,
                                newText: formatStringLiteral(httpsUrl, isYaml, urlProp.value.raw),
                            },
                        ],
                    },
                ], serverName);
            }
            const hasUserInfo = Boolean(parsedUrl.username || parsedUrl.password);
            const badParams = [];
            for (const [k, v] of parsedUrl.searchParams.entries()) {
                if (SENSITIVE_QUERY_KEYS.has(k.toLowerCase()) && v.length > 0) {
                    badParams.push(k);
                }
            }
            if (hasUserInfo || badParams.length > 0) {
                const cleaned = new URL(rawUrl);
                cleaned.username = '';
                cleaned.password = '';
                for (const k of badParams)
                    cleaned.searchParams.delete(k);
                const cleanedStr = cleaned.toString();
                const reason = hasUserInfo
                    ? 'URL contains embedded username/password credentials.'
                    : `URL query string leaks sensitive parameter(s): ${badParams.join(', ')}.`;
                emit('MCP009', urlProp.value.startOffset, urlProp.value.endOffset, `${reason} Pass credentials via Authorization header with \${env:...} instead.`, [
                    {
                        title: 'Strip embedded credentials from URL',
                        isPreferred: true,
                        edits: [
                            {
                                startOffset: urlProp.value.startOffset,
                                endOffset: urlProp.value.endOffset,
                                newText: formatStringLiteral(cleanedStr, isYaml, urlProp.value.raw),
                            },
                        ],
                    },
                ], serverName);
            }
        }
        const envErr = detectInvalidEnvRef(rawUrl, kind);
        if (envErr) {
            emit('MCP007', urlProp.value.startOffset, urlProp.value.endOffset, envErr.message, [
                {
                    title: `Replace with "${envErr.fixedValue}"`,
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: urlProp.value.startOffset,
                            endOffset: urlProp.value.endOffset,
                            newText: formatStringLiteral(envErr.fixedValue, isYaml, urlProp.value.raw),
                        },
                    ],
                },
            ], serverName);
        }
    }
    // Inspect env and headers maps: MCP001 (hardcoded secrets), MCP007 (invalid env refs), MCP014 (TLS bypass)
    const inspectMap = (mapNode, isHeaderMap) => {
        if (!mapNode || mapNode.type !== 'object')
            return;
        checkDuplicateKeys(mapNode.properties ?? [], false, emit);
        for (const prop of mapNode.properties ?? []) {
            const valStr = prop.value.type === 'string'
                ? String(prop.value.value ?? '')
                : prop.value.type === 'number' || prop.value.type === 'boolean'
                    ? String(prop.value.value)
                    : '';
            // MCP014: TLS bypass env vars
            const tlsRule = !isHeaderMap && TLS_BYPASS_ENV_VALUES[prop.key.toUpperCase()];
            if (tlsRule && tlsRule.bad.test(valStr)) {
                emit('MCP014', prop.entryStart, prop.entryEnd, `Environment variable "${prop.key}=${valStr}" disables TLS certificate verification.`, [
                    {
                        title: `Set "${prop.key}" to "${tlsRule.fixed}"`,
                        isPreferred: true,
                        edits: [
                            {
                                startOffset: prop.value.startOffset,
                                endOffset: prop.value.endOffset,
                                newText: formatStringLiteral(tlsRule.fixed, isYaml, prop.value.raw),
                            },
                        ],
                    },
                ], serverName);
            }
            if (prop.value.type !== 'string')
                continue;
            const envErr = detectInvalidEnvRef(valStr, kind);
            if (envErr) {
                emit('MCP007', prop.value.startOffset, prop.value.endOffset, envErr.message, [
                    {
                        title: `Replace with "${envErr.fixedValue}"`,
                        isPreferred: true,
                        edits: [
                            {
                                startOffset: prop.value.startOffset,
                                endOffset: prop.value.endOffset,
                                newText: formatStringLiteral(envErr.fixedValue, isYaml, prop.value.raw),
                            },
                        ],
                    },
                ], serverName);
            }
            const secret = detectSecret(valStr, prop.key);
            if (secret && (!envErr || secret.literal)) {
                const replacement = isHeaderMap && /^Bearer\s+/i.test(valStr.trim())
                    ? `Bearer \${env:${secret.envSuggestion}}`
                    : `\${env:${secret.envSuggestion}}`;
                emit('MCP001', prop.value.startOffset, prop.value.endOffset, `${secret.reason} Use "${replacement}" instead.`, [
                    {
                        title: `Replace with "${replacement}"`,
                        isPreferred: true,
                        edits: [
                            {
                                startOffset: prop.value.startOffset,
                                endOffset: prop.value.endOffset,
                                newText: formatStringLiteral(secret.literal ? valStr.replace(secret.literal, `\${env:${secret.envSuggestion}}`) : replacement, isYaml, prop.value.raw),
                            },
                        ],
                    },
                ], serverName);
            }
        }
    };
    inspectMap(envProp?.value, false);
    inspectMap(headersProp?.value, true);
}
function analyzeAgentInstructions(text, lineStarts, lines, emit) {
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        const lineStart = lineStarts[lineIdx];
        // MCP001: Hardcoded secrets inside AGENTS.md / .cursorrules
        for (const pat of KNOWN_SECRET_PATTERNS) {
            const m = pat.regex.exec(line);
            if (m) {
                const s = lineStart + m.index;
                const e = s + m[0].length;
                emit('MCP001', s, e, `Hardcoded ${pat.label} inside agent instruction file. Replace with an environment variable reference.`, [
                    {
                        title: 'Replace secret with ${env:API_KEY}',
                        isPreferred: true,
                        edits: [{ startOffset: s, endOffset: e, newText: '${env:API_KEY}' }],
                    },
                ]);
            }
        }
        // MCP015: Dangerous auto-approve / destructive commands
        for (const pat of DANGEROUS_AGENT_PATTERNS) {
            const m = pat.regex.exec(line);
            if (m) {
                const s = lineStart + m.index;
                const e = s + m[0].length;
                const fixes = pat.safeReplacement
                    ? [
                        {
                            title: 'Replace with human-approval guardrail',
                            isPreferred: true,
                            edits: [{ startOffset: s, endOffset: e, newText: pat.safeReplacement }],
                        },
                    ]
                    : [];
                emit('MCP015', s, e, pat.reason, fixes);
            }
        }
        // MCP016: Invisible Unicode Trojan Source / zero-width prompt injection
        INVISIBLE_UNICODE_RE.lastIndex = 0;
        const invMatch = INVISIBLE_UNICODE_RE.exec(line);
        if (invMatch) {
            const cleaned = line.replace(INVISIBLE_UNICODE_RE, '');
            emit('MCP016', lineStart + invMatch.index, lineStart + invMatch.index + 1, 'Invisible Unicode control or bidirectional override character detected (hidden prompt injection / Trojan Source vector).', [
                {
                    title: 'Strip invisible Unicode characters from line',
                    isPreferred: true,
                    edits: [
                        {
                            startOffset: lineStart,
                            endOffset: lineStart + line.length,
                            newText: cleaned,
                        },
                    ],
                },
            ]);
        }
        // MCP016: Prompt injection / secret exfiltration phrases
        for (const pat of PROMPT_INJECTION_PATTERNS) {
            const m = pat.regex.exec(line);
            if (m) {
                const s = lineStart + m.index;
                const e = s + m[0].length;
                emit('MCP016', s, e, pat.reason);
            }
        }
    }
    // Silence unused text warning if needed
    void text;
}
