export interface QuotationRow {
  at: string;
  from: string[];
  also?: string[];
  lxx?: boolean;
  kjv?: boolean;
}
export function readNote(note: string): { from: string[]; also: string[]; lxx: boolean };
export function buildQuotations(): { quotations: QuotationRow[]; setAside: [string, string, string][] };
export function quotationsFile(): string;
export function bookCodes(): string[];
export function readBible(): [{ usfm: string; name: string; osis: string; old: boolean }, number, number, string][];
