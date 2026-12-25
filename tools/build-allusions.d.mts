interface Verses {
  book: string;
  chapter: number;
  first: number;
  last: number;
}
export function readLine(line: string): { at: Verses; from: Verses[] }[];
export function buildAllusions(): { allusions: { at: string; from: string[] }[]; setAside: [string, string][]; already: number };
export function allusionsFile(): string;
