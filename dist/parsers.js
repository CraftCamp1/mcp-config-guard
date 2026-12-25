"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildLineIndex = buildLineIndex;
exports.offsetToPosition = offsetToPosition;
exports.makeRange = makeRange;
exports.classifyFile = classifyFile;
exports.parseJsonDocument = parseJsonDocument;
exports.parseYamlDocument = parseYamlDocument;
const MAX_DEPTH = 128;
function buildLineIndex(text) {
    const starts = [0];
    for (let i = 0; i < text.length; i++) {
        if (text.charCodeAt(i) === 10) {
            starts.push(i + 1);
        }
    }
    return starts;
}
function offsetToPosition(lineStarts, offset, textLength) {
    const clamped = Math.max(0, Math.min(offset, textLength));
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (lineStarts[mid] <= clamped) {
            lo = mid + 1;
        }
        else {
            hi = mid - 1;
        }
    }
    const line = Math.max(0, hi);
    return { line, character: clamped - lineStarts[line] };
}
function makeRange(lineStarts, startOffset, endOffset, textLength) {
    const s = Math.max(0, Math.min(startOffset, textLength));
    const e = Math.max(s, Math.min(endOffset, textLength));
    return {
        start: offsetToPosition(lineStarts, s, textLength),
        end: offsetToPosition(lineStarts, e, textLength),
        startOffset: s,
        endOffset: e,
    };
}
function classifyFile(filePath) {
    const norm = filePath.replace(/\\/g, '/').toLowerCase();
    const base = norm.slice(norm.lastIndexOf('/') + 1);
    if (base === 'agents.md' || base === '.cursorrules' || (/(^|\/)\.cursor\/rules\//.test(norm) && base.endsWith('.mdc'))) {
        return 'agent-instructions';
    }
    if (norm.endsWith('/.vscode/mcp.json') || norm === '.vscode/mcp.json') {
        return 'vscode-mcp-json';
    }
    if (norm.endsWith('/.cursor/mcp.json') || norm === '.cursor/mcp.json') {
        return 'cursor-mcp-json';
    }
    if (base === 'claude_desktop_config.json') {
        return 'claude-desktop-json';
    }
    if (base === 'mcp_config.json') {
        return 'windsurf-mcp-json';
    }
    if (base === 'mcp.json' || base === '.mcp.json' || base.endsWith('.mcp.json')) {
        return 'generic-mcp-json';
    }
    if (base === 'mcp.yaml' ||
        base === 'mcp.yml' ||
        base === '.mcp.yaml' ||
        base === '.mcp.yml' ||
        base.endsWith('.mcp.yaml') ||
        base.endsWith('.mcp.yml')) {
        return 'mcp-yaml';
    }
    return null;
}
// ============================================================================
// Zero-dependency JSON / JSONC AST parser preserving exact offsets & duplicates
// ============================================================================
function parseJsonDocument(text, allowComments, onComment) {
    const errors = [];
    let i = 0;
    let depth = 0;
    let exceededDepth = false;
    const n = text.length;
    const skipWsAndComments = () => {
        while (i < n) {
            const ch = text.charCodeAt(i);
            if (ch === 32 || ch === 9 || ch === 10 || ch === 13 || ch === 0xfeff) {
                i++;
                continue;
            }
            if (ch === 47 && i + 1 < n) {
                const next = text.charCodeAt(i + 1);
                if (next === 47) {
                    const start = i;
                    i += 2;
                    while (i < n && text[i] !== '\n' && text[i] !== '\r')
                        i++;
                    if (allowComments)
                        onComment?.(start, text.slice(start, i));
                    if (!allowComments) {
                        errors.push({
                            message: 'Line comments (//) are not valid in strict JSON MCP configs.',
                            startOffset: start,
                            endOffset: i,
                        });
                    }
                    continue;
                }
                if (next === 42) {
                    const start = i;
                    i += 2;
                    let closed = false;
                    while (i + 1 < n) {
                        if (text.charCodeAt(i) === 42 && text.charCodeAt(i + 1) === 47) {
                            i += 2;
                            closed = true;
                            break;
                        }
                        i++;
                    }
                    if (!closed) {
                        i = n;
                        errors.push({
                            message: 'Unterminated block comment.',
                            startOffset: start,
                            endOffset: n,
                        });
                    }
                    else if (!allowComments) {
                        errors.push({
                            message: 'Block comments (/* ... */) are not valid in strict JSON MCP configs.',
                            startOffset: start,
                            endOffset: i,
                        });
                    }
                    else {
                        onComment?.(start, text.slice(start, i));
                    }
                    continue;
                }
            }
            break;
        }
    };
    const parseString = () => {
        const start = i;
        i++; // consume opening quote
        let out = '';
        let closed = false;
        while (i < n) {
            const ch = text[i];
            if (ch === '"') {
                i++;
                closed = true;
                break;
            }
            if (ch === '\n' || ch === '\r') {
                errors.push({
                    message: 'Unterminated string literal.',
                    startOffset: start,
                    endOffset: i,
                });
                break;
            }
            if (ch === '\\') {
                i++;
                if (i >= n)
                    break;
                const esc = text[i];
                switch (esc) {
                    case '"':
                        out += '"';
                        i++;
                        break;
                    case '\\':
                        out += '\\';
                        i++;
                        break;
                    case '/':
                        out += '/';
                        i++;
                        break;
                    case 'b':
                        out += '\b';
                        i++;
                        break;
                    case 'f':
                        out += '\f';
                        i++;
                        break;
                    case 'n':
                        out += '\n';
                        i++;
                        break;
                    case 'r':
                        out += '\r';
                        i++;
                        break;
                    case 't':
                        out += '\t';
                        i++;
                        break;
                    case 'u': {
                        const hex = text.slice(i + 1, i + 5);
                        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
                            out += String.fromCharCode(parseInt(hex, 16));
                            i += 5;
                        }
                        else {
                            errors.push({
                                message: `Invalid unicode escape sequence "\\u${hex}".`,
                                startOffset: i - 1,
                                endOffset: Math.min(n, i + 5),
                            });
                            i++;
                        }
                        break;
                    }
                    default:
                        errors.push({
                            message: `Invalid escape character "\\${esc}" in JSON string.`,
                            startOffset: i - 1,
                            endOffset: i + 1,
                        });
                        out += esc;
                        i++;
                        break;
                }
                continue;
            }
            if (ch.charCodeAt(0) < 32) {
                errors.push({ message: 'Unescaped control character in JSON string.', startOffset: i, endOffset: i + 1 });
            }
            out += ch;
            i++;
        }
        if (!closed && errors.length === 0) {
            errors.push({
                message: 'Unterminated string literal.',
                startOffset: start,
                endOffset: i,
            });
        }
        return {
            type: 'string',
            value: out,
            raw: text.slice(start, i),
            startOffset: start,
            endOffset: i,
        };
    };
    const parseValue = () => {
        skipWsAndComments();
        if (i >= n)
            return null;
        const ch = text[i];
        if (ch === '{' || ch === '[') {
            if (depth >= MAX_DEPTH) {
                errors.push({ message: 'JSON nesting limit exceeded.', startOffset: i, endOffset: i + 1 });
                exceededDepth = true;
                i = n;
                return null;
            }
            depth++;
            const node = ch === '{' ? parseObject() : parseArray();
            depth--;
            return node;
        }
        if (ch === '"')
            return parseString();
        if (ch === '-' || (ch >= '0' && ch <= '9'))
            return parseNumber();
        if (text.startsWith('true', i)) {
            const start = i;
            i += 4;
            return { type: 'boolean', value: true, startOffset: start, endOffset: i };
        }
        if (text.startsWith('false', i)) {
            const start = i;
            i += 5;
            return { type: 'boolean', value: false, startOffset: start, endOffset: i };
        }
        if (text.startsWith('null', i)) {
            const start = i;
            i += 4;
            return { type: 'null', value: null, startOffset: start, endOffset: i };
        }
        const start = i;
        while (i < n && !/[\s,}\]]/.test(text[i]))
            i++;
        errors.push({
            message: 'Unexpected token in JSON.',
            startOffset: start,
            endOffset: Math.max(start + 1, i),
        });
        return null;
    };
    const parseNumber = () => {
        const start = i;
        const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
        if (match) {
            i += match[0].length;
            return {
                type: 'number',
                value: Number(match[0]),
                raw: match[0],
                startOffset: start,
                endOffset: i,
            };
        }
        i++;
        errors.push({
            message: 'Malformed JSON number.',
            startOffset: start,
            endOffset: i,
        });
        return { type: 'number', value: NaN, startOffset: start, endOffset: i };
    };
    const parseArray = () => {
        const start = i;
        i++; // consume '['
        const items = [];
        skipWsAndComments();
        while (i < n && text[i] !== ']') {
            const item = parseValue();
            if (item) {
                items.push(item);
            }
            else {
                // recover to next comma or closing bracket
                while (i < n && text[i] !== ',' && text[i] !== ']')
                    i++;
            }
            skipWsAndComments();
            if (i < n && text[i] === ',') {
                const commaPos = i;
                i++;
                skipWsAndComments();
                if (i < n && text[i] === ']') {
                    errors.push({
                        message: 'Trailing comma in JSON array is rejected by strict JSON parsers.',
                        startOffset: commaPos,
                        endOffset: commaPos + 1,
                        isTrailingComma: true,
                    });
                    break;
                }
            }
            else if (i < n && text[i] !== ']') {
                errors.push({
                    message: `Expected "," or "]" in JSON array, found "${text[i]}".`,
                    startOffset: i,
                    endOffset: i + 1,
                });
                while (i < n && text[i] !== ',' && text[i] !== ']')
                    i++;
                if (i < n && text[i] === ',')
                    i++;
                skipWsAndComments();
            }
        }
        if (i < n && text[i] === ']') {
            i++;
        }
        else if (!exceededDepth) {
            errors.push({
                message: 'Unclosed JSON array (missing "]").',
                startOffset: start,
                endOffset: Math.min(n, start + 1),
            });
        }
        return { type: 'array', items, startOffset: start, endOffset: i };
    };
    const parseObject = () => {
        const start = i;
        i++; // consume '{'
        const properties = [];
        skipWsAndComments();
        while (i < n && text[i] !== '}') {
            const entryStart = i;
            if (text[i] !== '"') {
                errors.push({
                    message: `Expected double-quoted property key in JSON object, found "${text[i]}".`,
                    startOffset: i,
                    endOffset: Math.min(n, i + 1),
                });
                while (i < n && text[i] !== ',' && text[i] !== '}' && text[i] !== '\n')
                    i++;
                if (i < n && text[i] === ',')
                    i++;
                skipWsAndComments();
                continue;
            }
            const keyNode = parseString();
            skipWsAndComments();
            if (i >= n || text[i] !== ':') {
                errors.push({
                    message: `Expected ":" after property key "${String(keyNode.value)}".`,
                    startOffset: Math.min(i, n),
                    endOffset: Math.min(n, i + 1),
                });
                while (i < n && text[i] !== ',' && text[i] !== '}')
                    i++;
            }
            else {
                i++; // consume ':'
                const val = parseValue();
                if (val) {
                    properties.push({
                        key: String(keyNode.value ?? ''),
                        keyStart: keyNode.startOffset,
                        keyEnd: keyNode.endOffset,
                        value: val,
                        entryStart,
                        entryEnd: val.endOffset,
                    });
                }
            }
            skipWsAndComments();
            if (i < n && text[i] === ',') {
                const commaPos = i;
                i++;
                skipWsAndComments();
                if (i < n && text[i] === '}') {
                    errors.push({
                        message: 'Trailing comma in JSON object is rejected by strict JSON parsers.',
                        startOffset: commaPos,
                        endOffset: commaPos + 1,
                        isTrailingComma: true,
                    });
                    break;
                }
            }
            else if (i < n && text[i] !== '}') {
                errors.push({
                    message: `Expected "," or "}" after property in JSON object, found "${text[i]}".`,
                    startOffset: i,
                    endOffset: i + 1,
                });
                while (i < n && text[i] !== ',' && text[i] !== '}' && text[i] !== '\n')
                    i++;
                if (i < n && text[i] === ',')
                    i++;
                skipWsAndComments();
            }
        }
        if (i < n && text[i] === '}') {
            i++;
        }
        else if (!exceededDepth) {
            errors.push({
                message: 'Unclosed JSON object (missing "}").',
                startOffset: start,
                endOffset: Math.min(n, start + 1),
            });
        }
        return { type: 'object', properties, startOffset: start, endOffset: i };
    };
    skipWsAndComments();
    if (i >= n) {
        errors.push({
            message: 'Empty MCP JSON config file.',
            startOffset: 0,
            endOffset: 0,
        });
        return { root: null, errors };
    }
    const root = parseValue();
    if (exceededDepth)
        return { root: null, errors };
    skipWsAndComments();
    if (i < n) {
        errors.push({
            message: `Unexpected trailing content after JSON root value.`,
            startOffset: i,
            endOffset: Math.min(n, i + 20),
        });
    }
    return { root, errors };
}
function stripYamlComment(raw) {
    let inSingle = false;
    let inDouble = false;
    for (let idx = 0; idx < raw.length; idx++) {
        const ch = raw[idx];
        if (ch === "'" && !inDouble) {
            if (inSingle && raw[idx + 1] === "'") {
                idx++;
                continue;
            }
            inSingle = !inSingle;
        }
        else if (ch === '"' && !inSingle) {
            if (inDouble && raw[idx - 1] === '\\')
                continue;
            inDouble = !inDouble;
        }
        else if (ch === '#' && !inSingle && !inDouble) {
            if (idx === 0 || /\s/.test(raw[idx - 1])) {
                return { text: raw.slice(0, idx).trimEnd(), unclosedQuote: false };
            }
        }
    }
    return { text: raw.trimEnd(), unclosedQuote: inSingle || inDouble };
}
function parseYamlScalar(rawVal, startOffset, errors, depth) {
    const trimmed = rawVal.trim();
    const leadPad = rawVal.length - rawVal.trimStart().length;
    const valStart = startOffset + leadPad;
    const valEnd = valStart + trimmed.length;
    if (depth >= MAX_DEPTH && (trimmed.startsWith('[') || trimmed.startsWith('{'))) {
        errors.push({ message: 'YAML nesting limit exceeded.', startOffset: valStart, endOffset: valEnd });
        return { type: 'null', value: null, startOffset: valStart, endOffset: valEnd };
    }
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        return parseYamlFlowArray(trimmed, valStart, errors, depth + 1);
    }
    if (trimmed.startsWith('[') && !trimmed.endsWith(']')) {
        errors.push({
            message: 'Unclosed inline YAML array (missing "]").',
            startOffset: valStart,
            endOffset: valEnd,
        });
        return { type: 'array', items: [], startOffset: valStart, endOffset: valEnd };
    }
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        return parseYamlFlowObject(trimmed, valStart, errors, depth + 1);
    }
    if (trimmed.startsWith('{') && !trimmed.endsWith('}')) {
        errors.push({
            message: 'Unclosed inline YAML mapping (missing "}").',
            startOffset: valStart,
            endOffset: valEnd,
        });
        return { type: 'object', properties: [], startOffset: valStart, endOffset: valEnd };
    }
    if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
        const inner = trimmed.slice(1, -1).replace(/\\(["\\nrt])/g, (_, c) => {
            if (c === 'n')
                return '\n';
            if (c === 'r')
                return '\r';
            if (c === 't')
                return '\t';
            return c;
        });
        return { type: 'string', value: inner, raw: trimmed, startOffset: valStart, endOffset: valEnd };
    }
    if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
        const inner = trimmed.slice(1, -1).replace(/''/g, "'");
        return { type: 'string', value: inner, raw: trimmed, startOffset: valStart, endOffset: valEnd };
    }
    if (trimmed === 'true' || trimmed === 'false') {
        return { type: 'boolean', value: trimmed === 'true', raw: trimmed, startOffset: valStart, endOffset: valEnd };
    }
    if (trimmed === 'null' || trimmed === '~') {
        return { type: 'null', value: null, raw: trimmed, startOffset: valStart, endOffset: valEnd };
    }
    if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
        return { type: 'number', value: Number(trimmed), raw: trimmed, startOffset: valStart, endOffset: valEnd };
    }
    return { type: 'string', value: trimmed, raw: trimmed, startOffset: valStart, endOffset: valEnd };
}
function splitFlowElements(inner) {
    const out = [];
    let inSingle = false;
    let inDouble = false;
    let depth = 0;
    let segStart = 0;
    for (let i = 0; i < inner.length; i++) {
        const ch = inner[i];
        if (ch === "'" && !inDouble)
            inSingle = !inSingle;
        else if (ch === '"' && !inSingle && inner[i - 1] !== '\\')
            inDouble = !inDouble;
        else if (!inSingle && !inDouble) {
            if (ch === '[' || ch === '{')
                depth++;
            else if (ch === ']' || ch === '}')
                depth = Math.max(0, depth - 1);
            else if (ch === ',' && depth === 0) {
                out.push({ text: inner.slice(segStart, i), offset: segStart });
                segStart = i + 1;
            }
        }
    }
    if (segStart < inner.length) {
        out.push({ text: inner.slice(segStart), offset: segStart });
    }
    return out;
}
function parseYamlFlowArray(raw, startOffset, errors, depth) {
    const inner = raw.slice(1, -1);
    const items = [];
    if (inner.trim().length > 0) {
        for (const seg of splitFlowElements(inner)) {
            if (seg.text.trim().length === 0)
                continue;
            items.push(parseYamlScalar(seg.text, startOffset + 1 + seg.offset, errors, depth));
        }
    }
    return { type: 'array', items, startOffset, endOffset: startOffset + raw.length };
}
function parseYamlFlowObject(raw, startOffset, errors, depth) {
    const inner = raw.slice(1, -1);
    const properties = [];
    if (inner.trim().length > 0) {
        for (const seg of splitFlowElements(inner)) {
            if (seg.text.trim().length === 0)
                continue;
            const colonIdx = findYamlColon(seg.text);
            if (colonIdx < 0) {
                errors.push({
                    message: 'Malformed YAML inline mapping entry.',
                    startOffset: startOffset + 1 + seg.offset,
                    endOffset: startOffset + 1 + seg.offset + seg.text.length,
                });
                continue;
            }
            const rawKey = seg.text.slice(0, colonIdx);
            const trimmedKey = rawKey.trim();
            const keyPad = rawKey.length - rawKey.trimStart().length;
            const keyStart = startOffset + 1 + seg.offset + keyPad;
            const keyEnd = keyStart + trimmedKey.length;
            const unquotedKey = unquoteYamlKey(trimmedKey);
            const rawVal = seg.text.slice(colonIdx + 1);
            const valNode = parseYamlScalar(rawVal, startOffset + 1 + seg.offset + colonIdx + 1, errors, depth);
            properties.push({
                key: unquotedKey,
                keyStart,
                keyEnd,
                value: valNode,
                entryStart: keyStart,
                entryEnd: valNode.endOffset,
            });
        }
    }
    return { type: 'object', properties, startOffset, endOffset: startOffset + raw.length };
}
function findYamlColon(s) {
    let inSingle = false;
    let inDouble = false;
    for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (ch === "'" && !inDouble)
            inSingle = !inSingle;
        else if (ch === '"' && !inSingle && s[i - 1] !== '\\')
            inDouble = !inDouble;
        else if (ch === ':' && !inSingle && !inDouble) {
            if (i + 1 === s.length || /\s/.test(s[i + 1]) || s[i - 1] === '"' || s[i - 1] === "'") {
                return i;
            }
        }
    }
    return -1;
}
function unquoteYamlKey(k) {
    if ((k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'"))) {
        return k.slice(1, -1);
    }
    return k;
}
function parseYamlDocument(text, onComment) {
    const errors = [];
    const lines = [];
    let offset = 0;
    const rawLines = text.split('\n');
    for (let lineNum = 0; lineNum < rawLines.length; lineNum++) {
        const rawWithCr = rawLines[lineNum];
        const lineStart = offset;
        const raw = rawWithCr.endsWith('\r') ? rawWithCr.slice(0, -1) : rawWithCr;
        const lineEnd = lineStart + raw.length;
        offset += rawWithCr.length + 1;
        if (/^\t/.test(raw) || /^ +\t/.test(raw)) {
            errors.push({
                message: 'YAML indentation must use spaces, not tab characters.',
                startOffset: lineStart,
                endOffset: Math.min(lineEnd, lineStart + 4),
            });
        }
        const stripped = stripYamlComment(raw);
        const commentStart = raw.indexOf('#', stripped.text.length);
        if (commentStart >= 0)
            onComment?.(lineStart + commentStart, raw.slice(commentStart));
        if (stripped.unclosedQuote) {
            errors.push({
                message: 'Unterminated quoted string in YAML.',
                startOffset: lineStart,
                endOffset: lineEnd,
            });
        }
        const trimmed = stripped.text.trim();
        if (!trimmed || trimmed === '---' || trimmed === '...')
            continue;
        let indent = 0;
        while (indent < stripped.text.length && stripped.text[indent] === ' ')
            indent++;
        lines.push({
            lineNum,
            indent,
            raw,
            content: stripped.text.slice(indent),
            contentStart: lineStart + indent,
            lineStart,
            lineEnd,
        });
    }
    if (lines.length === 0) {
        errors.push({
            message: 'Empty YAML MCP config file.',
            startOffset: 0,
            endOffset: 0,
        });
        return { root: null, errors };
    }
    if (lines.length === 1 && /^[{\[]/.test(lines[0].content)) {
        return { root: parseYamlScalar(lines[0].content, lines[0].contentStart, errors, 0), errors };
    }
    let cursor = 0;
    let depth = 0;
    const parseBlock = (minIndent) => {
        const first = lines[cursor];
        if (depth >= MAX_DEPTH) {
            errors.push({ message: 'YAML nesting limit exceeded.', startOffset: first.contentStart, endOffset: first.lineEnd });
            cursor = lines.length;
            return { type: 'null', value: null, startOffset: first.contentStart, endOffset: first.lineEnd };
        }
        depth++;
        const node = first.content === '-' || first.content.startsWith('- ')
            ? parseSequence(first.indent)
            : parseMapping(minIndent);
        depth--;
        return node;
    };
    const parseSequence = (seqIndent) => {
        const startOffset = lines[cursor].contentStart;
        const items = [];
        let endOffset = lines[cursor].lineEnd;
        while (cursor < lines.length) {
            const line = lines[cursor];
            if (line.indent < seqIndent)
                break;
            if (line.indent > seqIndent)
                break;
            if (!(line.content === '-' || line.content.startsWith('- ')))
                break;
            const rest = line.content.length > 1 ? line.content.slice(2) : '';
            const restStart = line.contentStart + (line.content.length > 1 ? 2 : 1);
            cursor++;
            if (rest.trim().length > 0) {
                const node = parseYamlScalar(rest, restStart, errors, depth);
                items.push(node);
                endOffset = node.endOffset;
            }
            else if (cursor < lines.length && lines[cursor].indent > seqIndent) {
                const child = parseBlock(lines[cursor].indent);
                items.push(child);
                endOffset = child.endOffset;
            }
            else {
                items.push({ type: 'null', value: null, startOffset: restStart, endOffset: line.lineEnd });
                endOffset = line.lineEnd;
            }
        }
        return { type: 'array', items, startOffset, endOffset };
    };
    const parseMapping = (mapIndent) => {
        const startOffset = lines[cursor].contentStart;
        const properties = [];
        let endOffset = lines[cursor].lineEnd;
        while (cursor < lines.length) {
            const line = lines[cursor];
            if (line.indent < mapIndent)
                break;
            if (line.indent > mapIndent) {
                errors.push({
                    message: `Unexpected YAML indentation (expected ${mapIndent} spaces, got ${line.indent}).`,
                    startOffset: line.lineStart,
                    endOffset: line.lineEnd,
                });
                cursor++;
                continue;
            }
            const colonIdx = findYamlColon(line.content);
            if (colonIdx < 0) {
                errors.push({
                    message: 'Expected "key: value" mapping entry in YAML.',
                    startOffset: line.contentStart,
                    endOffset: line.lineEnd,
                });
                cursor++;
                continue;
            }
            const rawKey = line.content.slice(0, colonIdx).trim();
            const keyStart = line.contentStart;
            const keyEnd = line.contentStart + colonIdx;
            const key = unquoteYamlKey(rawKey);
            const afterColon = line.content.slice(colonIdx + 1);
            const afterColonStart = line.contentStart + colonIdx + 1;
            cursor++;
            let valNode;
            if (afterColon.trim().length > 0) {
                valNode = parseYamlScalar(afterColon, afterColonStart, errors, depth);
            }
            else if (cursor < lines.length &&
                (lines[cursor].indent > mapIndent ||
                    (lines[cursor].indent === mapIndent &&
                        (lines[cursor].content === '-' || lines[cursor].content.startsWith('- '))))) {
                valNode = parseBlock(lines[cursor].indent);
            }
            else {
                valNode = {
                    type: 'null',
                    value: null,
                    startOffset: afterColonStart,
                    endOffset: line.lineEnd,
                };
            }
            properties.push({
                key,
                keyStart,
                keyEnd,
                value: valNode,
                entryStart: keyStart,
                entryEnd: valNode.endOffset,
            });
            endOffset = Math.max(endOffset, valNode.endOffset);
        }
        return { type: 'object', properties, startOffset, endOffset };
    };
    const root = parseBlock(lines[0].indent);
    return { root, errors };
}
