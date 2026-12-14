import { Fragment, type ReactNode } from 'react';
import { SYNTAX_TOKEN_CLASS, type SyntaxToken } from '@/lib/syntaxHighlight';

const MAX_SEARCH_MATCHES = 5_000;

export interface TextMatch {
  matchIndex: number;
  lineIdx: number;
  start: number;
  end: number;
}

export function findLineMatches(
  lines: readonly string[],
  rawQuery: string
): {
  matches: TextMatch[];
  byLine: Map<number, TextMatch[]>;
} {
  const matches: TextMatch[] = [];
  const byLine = new Map<number, TextMatch[]>();
  const needle = rawQuery.toLowerCase();
  if (!needle) return { matches, byLine };

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const lowerLine = lines[lineIdx].toLowerCase();
    let pos = 0;
    while (pos < lowerLine.length && matches.length < MAX_SEARCH_MATCHES) {
      const found = lowerLine.indexOf(needle, pos);
      if (found === -1) break;
      const item: TextMatch = {
        matchIndex: matches.length,
        lineIdx,
        start: found,
        end: found + needle.length,
      };
      matches.push(item);
      const list = byLine.get(lineIdx);
      if (list) {
        list.push(item);
      } else {
        byLine.set(lineIdx, [item]);
      }
      pos = found + Math.max(1, needle.length);
    }
    if (matches.length >= MAX_SEARCH_MATCHES) break;
  }

  return { matches, byLine };
}

export function renderTokensWithSearch(
  tokens: readonly SyntaxToken[],
  lineMatches: readonly TextMatch[] | undefined,
  activeMatchIndex: number
) {
  if (!lineMatches || lineMatches.length === 0) {
    return tokens.map((token, tokenIdx) => {
      const tokenClass = SYNTAX_TOKEN_CLASS[token.type];
      return tokenClass ? (
        <span key={tokenIdx} className={tokenClass}>
          {token.text}
        </span>
      ) : (
        <Fragment key={tokenIdx}>{token.text}</Fragment>
      );
    });
  }

  let offset = 0;
  return tokens.map((token, tokenIdx) => {
    const tokenStart = offset;
    const tokenEnd = offset + token.text.length;
    offset = tokenEnd;
    const tokenClass = SYNTAX_TOKEN_CLASS[token.type];

    const overlapping = lineMatches.filter(
      (m) => m.end > tokenStart && m.start < tokenEnd
    );
    if (overlapping.length === 0) {
      return tokenClass ? (
        <span key={tokenIdx} className={tokenClass}>
          {token.text}
        </span>
      ) : (
        <Fragment key={tokenIdx}>{token.text}</Fragment>
      );
    }

    const parts: ReactNode[] = [];
    let cursor = tokenStart;

    for (const match of overlapping) {
      const sliceStart = Math.max(tokenStart, match.start);
      const sliceEnd = Math.min(tokenEnd, match.end);
      if (sliceStart > cursor) {
        const plainSlice = token.text.slice(cursor - tokenStart, sliceStart - tokenStart);
        parts.push(
          tokenClass ? (
            <span key={`${tokenIdx}-p-${cursor}`} className={tokenClass}>
              {plainSlice}
            </span>
          ) : (
            <Fragment key={`${tokenIdx}-p-${cursor}`}>{plainSlice}</Fragment>
          )
        );
      }

      const matchSlice = token.text.slice(sliceStart - tokenStart, sliceEnd - tokenStart);
      const isActive = match.matchIndex === activeMatchIndex;
      parts.push(
        <mark
          key={`${tokenIdx}-m-${match.matchIndex}-${sliceStart}`}
          data-active-match={isActive ? 'true' : undefined}
          className={
            isActive
              ? 'rounded-xs bg-[var(--accent-purple)] px-0.5 font-semibold text-[var(--cta-text)]'
              : 'rounded-xs bg-[var(--tag-amber-bg)] text-[var(--tag-amber-text)]'
          }
        >
          {matchSlice}
        </mark>
      );
      cursor = sliceEnd;
    }

    if (cursor < tokenEnd) {
      const tailSlice = token.text.slice(cursor - tokenStart);
      parts.push(
        tokenClass ? (
          <span key={`${tokenIdx}-t-${cursor}`} className={tokenClass}>
            {tailSlice}
          </span>
        ) : (
          <Fragment key={`${tokenIdx}-t-${cursor}`}>{tailSlice}</Fragment>
        )
      );
    }

    return <Fragment key={tokenIdx}>{parts}</Fragment>;
  });
}
