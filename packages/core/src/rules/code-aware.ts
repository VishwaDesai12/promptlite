export interface TextSegment {
  text: string;
  isCode: boolean;
}

export function splitCodeBlocks(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const codeBlockRegex = /```[\s\S]*?```|`[^`\n]+`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), isCode: false });
    }
    segments.push({ text: match[0], isCode: true });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), isCode: false });
  }

  if (segments.length === 0) {
    segments.push({ text, isCode: false });
  }

  return segments;
}

export function applyToTextOnly(
  text: string,
  transform: (s: string) => string
): string {
  return splitCodeBlocks(text)
    .map(seg => (seg.isCode ? seg.text : transform(seg.text)))
    .join('');
}
