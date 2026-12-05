import { ConfigKind, ParsedConfigDocument, Position, TextRange } from './types';
export declare function buildLineIndex(text: string): number[];
export declare function offsetToPosition(lineStarts: readonly number[], offset: number, textLength: number): Position;
export declare function makeRange(lineStarts: readonly number[], startOffset: number, endOffset: number, textLength: number): TextRange;
export declare function classifyFile(filePath: string): ConfigKind | null;
export declare function parseJsonDocument(text: string, allowComments: boolean): ParsedConfigDocument;
export declare function parseYamlDocument(text: string): ParsedConfigDocument;
