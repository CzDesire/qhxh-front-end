/** Same split as IeltsExamAnswerGrader.countWords. Not a score. Articles count. */

function javaTrim(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && value.charCodeAt(start) <= 0x20) start += 1;
  while (end > start && value.charCodeAt(end - 1) <= 0x20) end -= 1;
  return value.slice(start, end);
}

/** Java `Character.isLetterOrDigit` on one UTF-16 code unit. */
function isLetterOrDigit(code: number): boolean {
  return /[\p{L}\p{Nd}]/u.test(String.fromCharCode(code));
}

function stripEdgePunct(token: string): string {
  let start = 0;
  let end = token.length;
  while (start < end && !isLetterOrDigit(token.charCodeAt(start))) start += 1;
  while (end > start && !isLetterOrDigit(token.charCodeAt(end - 1))) end -= 1;
  return token.slice(start, end);
}

/** Java `\s`: space, tab, LF, VT, FF, CR. Not Unicode spaces. */
function isJavaWhitespace(code: number): boolean {
  return (
    code === 0x20 ||
    code === 0x09 ||
    code === 0x0a ||
    code === 0x0b ||
    code === 0x0c ||
    code === 0x0d
  );
}

function splitJavaWhitespace(value: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i <= value.length; i += 1) {
    const atEnd = i === value.length;
    if (atEnd || isJavaWhitespace(value.charCodeAt(i))) {
      if (i > start) parts.push(value.slice(start, i));
      start = i + 1;
    }
  }
  return parts;
}

export function countWords(answer: string): number {
  const trimmed = javaTrim(answer);
  if (trimmed.length === 0) return 0;
  let count = 0;
  for (const part of splitJavaWhitespace(trimmed)) {
    if (stripEdgePunct(part).length > 0) count += 1;
  }
  return count;
}
