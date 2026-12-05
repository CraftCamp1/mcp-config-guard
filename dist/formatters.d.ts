import { OutputFormat, RuleId, ScanResult } from './types';
export declare function formatText(result: ScanResult): string;
export declare function formatJson(result: ScanResult): string;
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
                    shortDescription: {
                        text: string;
                    };
                    fullDescription: {
                        text: string;
                    };
                    helpUri: string;
                    defaultConfiguration: {
                        level: 'error' | 'warning' | 'note';
                    };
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
            message: {
                text: string;
            };
            locations: Array<{
                physicalLocation: {
                    artifactLocation: {
                        uri: string;
                    };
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
export declare function buildSarifObject(result: ScanResult): SarifLog;
export declare function formatSarif(result: ScanResult): string;
export declare function formatScanResult(result: ScanResult, format: OutputFormat): string;
