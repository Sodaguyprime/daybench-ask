// Spreadsheet (CSV) export, so the owner can hand their records to an accountant
// or take their data elsewhere. Builds the files in the browser; nothing is uploaded.

type Cell = string | number;

/**
 * A formula typed into a name or note must not run when the file is opened in
 * Excel, so a leading = or @ (and a + or - that isn't just a number, like a
 * phone number) is defused with an apostrophe.
 */
function safe(cell: Cell): string {
  const s = String(cell);
  return /^[=@]/.test(s) || /^[+-](?![\d\s.]*$)/.test(s) ? `'${s}` : s;
}

const quote = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);

export function toCsv(rows: Cell[][]): string {
  return rows.map((r) => r.map((c) => quote(safe(c))).join(",")).join("\r\n");
}

/** Saves text as a file. The BOM makes Excel read Arabic correctly. */
export function downloadCsv(filename: string, rows: Cell[][]) {
  const url = URL.createObjectURL(new Blob(["﻿", toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
