const BUILTIN_DATE_FMT_IDS = new Set<number>([
  14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46,
  47, 50, 51, 52, 53, 54, 55, 56, 57, 58,
]);

const BUILTIN_FORMAT_CODES: Readonly<Record<number, string>> = {
  0: 'General',
  1: '0',
  2: '0.00',
  3: '#,##0',
  4: '#,##0.00',
  9: '0%',
  10: '0.00%',
  11: '0.00E+00',
  14: 'yyyy-mm-dd',
  15: 'dd-mmm-yy',
  16: 'dd-mmm',
  17: 'mmm-yy',
  18: 'hh:mm',
  19: 'hh:mm',
  20: 'hh:mm',
  21: 'hh:mm',
  22: 'yyyy-mm-dd hh:mm',
  37: '#,##0;(#,##0)',
  38: '#,##0;(#,##0)',
  39: '#,##0.00;(#,##0.00)',
  40: '#,##0.00;(#,##0.00)',
  44: '$#,##0.00;($#,##0.00)',
  45: 'hh:mm',
  46: 'hh:mm',
  47: 'hh:mm',
};

function stripQuotedAndBracketedTokens(formatCode: string): string {
  return formatCode
    .replace(/"[^"]*"/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\\./g, '');
}

function extractCurrencySymbol(section: string): string {
  const bracketCurrency = /\[\$([^\-\]]+)(?:-[^\]]*)?\]/.exec(section);
  if (bracketCurrency && bracketCurrency[1]) {
    return bracketCurrency[1];
  }
  const directMatch = /([$€£¥])/.exec(section.replace(/"[^"]*"/g, ''));
  if (directMatch) {
    return directMatch[1];
  }
  const quotedCurrency = /"([$€£¥])"/.exec(section);
  return quotedCurrency ? quotedCurrency[1] : '';
}

function addThousandsGrouping(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function countDecimalPlaces(cleanedSection: string): number {
  const match = /\.([0#?]+)/.exec(cleanedSection);
  return match ? match[1].length : 0;
}

export function formatExcelSerialDate(
  serial: number,
  date1904: boolean,
  pattern?: string
): string {
  if (!Number.isFinite(serial)) return '';
  if (serial < 0) return String(serial);

  const wholeDays = Math.floor(serial);
  const fracDay = serial - wholeDays;

  let baseUtcMs: number;
  if (date1904) {
    baseUtcMs = Date.UTC(1904, 0, 1) + wholeDays * 86_400_000;
  } else {
    // Excel 1900 epoch treats 1900 as a leap year (serial 60 = Feb 29, 1900).
    const adjustedDays = wholeDays > 60 ? wholeDays : wholeDays + 1;
    baseUtcMs = Date.UTC(1899, 11, 30) + adjustedDays * 86_400_000;
  }

  const totalSeconds = Math.round(fracDay * 86_400);
  const dateObj = new Date(baseUtcMs + totalSeconds * 1000);
  const yyyy = dateObj.getUTCFullYear();
  const mm = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getUTCDate()).padStart(2, '0');
  const hh = String(dateObj.getUTCHours()).padStart(2, '0');
  const min = String(dateObj.getUTCMinutes()).padStart(2, '0');

  const cleanedPattern = pattern ? stripQuotedAndBracketedTokens(pattern).toLowerCase() : '';
  const hasTime = /[hs]/.test(cleanedPattern);
  const hasDate = /[yd]/.test(cleanedPattern) || /m+[^:]*m*/.test(cleanedPattern);

  if (cleanedPattern && hasTime && !hasDate) {
    return `${hh}:${min}`;
  }
  if (cleanedPattern.includes('dd/mm/yyyy')) {
    return hasTime || totalSeconds > 0 ? `${dd}/${mm}/${yyyy} ${hh}:${min}` : `${dd}/${mm}/${yyyy}`;
  }
  if (cleanedPattern.includes('mm/dd/yyyy') || cleanedPattern.includes('m/d/yyyy')) {
    return hasTime || totalSeconds > 0 ? `${mm}/${dd}/${yyyy} ${hh}:${min}` : `${mm}/${dd}/${yyyy}`;
  }
  if (totalSeconds <= 0 && !hasTime) {
    return `${yyyy}-${mm}-${dd}`;
  }
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function splitFormatSections(formatCode: string): string[] {
  const sections: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < formatCode.length; i += 1) {
    const ch = formatCode[i];
    if (ch === '\\' && i + 1 < formatCode.length) {
      current += ch + formatCode[i + 1];
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = !inQuotes;
      current += ch;
      continue;
    }
    if (ch === ';' && !inQuotes) {
      sections.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  sections.push(current);
  return sections;
}

function formatWithPattern(
  num: number,
  rawCode: string,
  date1904: boolean,
  isBuiltinDate: boolean
): string {
  const sections = splitFormatSections(rawCode);
  let activeSection = sections[0] ?? rawCode;
  let useNegSection = false;
  if (num < 0 && sections.length >= 2 && sections[1].trim() !== '') {
    activeSection = sections[1];
    useNegSection = true;
  } else if (num === 0 && sections.length >= 3 && sections[2].trim() !== '') {
    activeSection = sections[2];
  }

  const cleaned = stripQuotedAndBracketedTokens(activeSection);

  if (cleaned.includes('%')) {
    const decimals = countDecimalPlaces(cleaned);
    const pct = Number((num * 100).toPrecision(12));
    return `${pct.toFixed(decimals)}%`;
  }

  if (
    isBuiltinDate ||
    (/[ymdhis]/i.test(cleaned) && !/[#?0]\.0*[eE]/.test(cleaned) && !/[#0],[#0]/.test(cleaned))
  ) {
    return formatExcelSerialDate(num, date1904, activeSection);
  }

  if (/[#?0]\.0*[eE][+-]?0+/.test(cleaned)) {
    const decimals = countDecimalPlaces(cleaned);
    return num.toExponential(decimals).replace('e', 'E');
  }

  const currency = extractCurrencySymbol(activeSection);
  const useGrouping = cleaned.includes(',');
  const decimals = countDecimalPlaces(cleaned);
  const usesParens =
    (activeSection.includes('(') && activeSection.includes(')')) &&
    (num < 0 || useNegSection);

  const absNum = Math.abs(num);
  const fixed = absNum.toFixed(decimals);
  const [intRaw, decRaw] = fixed.split('.');
  const intFormatted = useGrouping ? addThousandsGrouping(intRaw) : intRaw;
  const numericBody = decRaw !== undefined ? `${intFormatted}.${decRaw}` : intFormatted;
  const withCurrency = currency ? `${currency}${numericBody}` : numericBody;

  if (usesParens && num < 0) {
    return `(${withCurrency})`;
  }
  if (num < 0 && !useNegSection) {
    return `-${withCurrency}`;
  }
  if (num < 0 && useNegSection && activeSection.includes('-')) {
    return `-${withCurrency}`;
  }
  return withCurrency;
}

export function formatXlsxNumber(
  num: number,
  numFmtId: number,
  customFormats: ReadonlyMap<number, string>,
  date1904: boolean
): string {
  if (!Number.isFinite(num)) return String(num);

  const customCode = customFormats.get(numFmtId);
  const builtinCode = BUILTIN_FORMAT_CODES[numFmtId];
  const isBuiltinDate = BUILTIN_DATE_FMT_IDS.has(numFmtId);

  const code = customCode ?? builtinCode;
  if (!code || code.toLowerCase() === 'general') {
    if (isBuiltinDate) {
      return formatExcelSerialDate(num, date1904);
    }
    return String(Number(num.toPrecision(12)));
  }

  return formatWithPattern(num, code, date1904, isBuiltinDate && !customCode);
}
