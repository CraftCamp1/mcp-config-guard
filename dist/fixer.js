"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applySafeFixes = applySafeFixes;
const rules_1 = require("./rules");
function editsOverlap(a, b) {
    if (a.startOffset === b.startOffset)
        return true;
    if (a.startOffset < b.endOffset && b.startOffset < a.endOffset)
        return true;
    // Defer zero-length insertion touching the boundary of another edit to the next pass.
    if (a.startOffset === a.endOffset && a.startOffset === b.endOffset)
        return true;
    if (b.startOffset === b.endOffset && b.startOffset === a.endOffset)
        return true;
    return false;
}
/**
 * Iteratively applies preferred safe Quick Fixes without overlapping offsets,
 * re-analyzing between passes so chained fixes (e.g. MCP006 trailing comma +
 * MCP004 timeout, or MCP008 http->https + MCP009 credential strip) resolve cleanly.
 */
function applySafeFixes(filePath, text, options = {}, maxPasses = 12) {
    let current = text;
    let totalFixes = 0;
    let passes = 0;
    for (let pass = 0; pass < maxPasses; pass++) {
        const findings = (0, rules_1.analyzeDocument)(filePath, current, options);
        const candidates = [];
        for (const finding of findings) {
            const preferred = finding.quickFixes.find((q) => q.isPreferred && q.edits.length > 0) ??
                finding.quickFixes.find((q) => q.edits.length > 0);
            if (preferred) {
                candidates.push({ finding, edits: preferred.edits });
            }
        }
        if (candidates.length === 0) {
            return {
                text: current,
                changed: current !== text,
                fixesApplied: totalFixes,
                passes,
                remainingFindings: findings,
            };
        }
        // Sort candidates by earliest edit startOffset so selection is deterministic.
        candidates.sort((a, b) => {
            const aMin = Math.min(...a.edits.map((e) => e.startOffset));
            const bMin = Math.min(...b.edits.map((e) => e.startOffset));
            return aMin - bMin;
        });
        const acceptedEdits = [];
        let fixesThisPass = 0;
        for (const cand of candidates) {
            const conflicts = cand.edits.some((ce) => acceptedEdits.some((ae) => editsOverlap(ce, ae)));
            if (conflicts)
                continue;
            acceptedEdits.push(...cand.edits);
            fixesThisPass++;
        }
        if (acceptedEdits.length === 0) {
            return {
                text: current,
                changed: current !== text,
                fixesApplied: totalFixes,
                passes,
                remainingFindings: findings,
            };
        }
        const next = (0, rules_1.applyTextEdits)(current, acceptedEdits);
        if (next === current) {
            return {
                text: current,
                changed: current !== text,
                fixesApplied: totalFixes,
                passes,
                remainingFindings: findings,
            };
        }
        current = next;
        totalFixes += fixesThisPass;
        passes++;
    }
    const remainingFindings = (0, rules_1.analyzeDocument)(filePath, current, options);
    return {
        text: current,
        changed: current !== text,
        fixesApplied: totalFixes,
        passes,
        remainingFindings,
    };
}
