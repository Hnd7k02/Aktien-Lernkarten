import { describe, expect, it } from 'vitest';
import { detectDelimiter, parseCsv } from '@/lib/data/csv';

describe('parseCsv', () => {
  it('reads plain rows', () => {
    expect(parseCsv('a,b,c\n1,2,3\n')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
    expect(parseCsv('a,b\n1,2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('reads quoted fields with delimiters, quotes and line breaks', () => {
    expect(parseCsv('name,x\n"Nestlé, S.A.","say ""hi"""\n"two\nlines",3\n')).toEqual([
      ['name', 'x'],
      ['Nestlé, S.A.', 'say "hi"'],
      ['two\nlines', '3'],
    ]);
  });

  it('handles CRLF, CR, a byte order mark and empty lines', () => {
    expect(parseCsv('﻿a,b\r\n1,2\r\n\r\n3,4\r5,6\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
      ['3', '4'],
      ['5', '6'],
    ]);
  });

  it('keeps empty fields', () => {
    expect(parseCsv('a,,c\n,,\n')).toEqual([
      ['a', '', 'c'],
      ['', '', ''],
    ]);
  });

  it('detects semicolons and tabs from the header line', () => {
    expect(parseCsv('Name;Symbol\n"A;B";X\n')).toEqual([
      ['Name', 'Symbol'],
      ['A;B', 'X'],
    ]);
    expect(parseCsv('Name\tSymbol\nA\tX\n')).toEqual([
      ['Name', 'Symbol'],
      ['A', 'X'],
    ]);
  });
});

describe('detectDelimiter', () => {
  it('ignores delimiters inside quotes and prefers the comma on a tie', () => {
    expect(detectDelimiter('"a;b;c",d,e\n')).toBe(',');
    expect(detectDelimiter('a;b,c\n;;;;')).toBe(',');
    expect(detectDelimiter('a;b;c,d\n')).toBe(';');
    expect(detectDelimiter('a\tb\tc;d\n')).toBe('\t');
    expect(detectDelimiter('')).toBe(',');
  });
});
