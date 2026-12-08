function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'")
      .replace(/\\\\/g, '\\');
  }
  return trimmed;
}

function parseInlineArray(raw: string): string[] {
  const inner = raw.trim().slice(1, -1).trim();
  if (!inner) return [];
  const items: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let escape = false;

  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (escape) {
      current += ch;
      escape = false;
      continue;
    }
    if (ch === '\\') {
      current += ch;
      escape = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      }
      current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === ',') {
      const val = unquote(current);
      if (val.length > 0) items.push(val);
      current = '';
      continue;
    }
    current += ch;
  }

  const tail = unquote(current);
  if (tail.length > 0) items.push(tail);
  return items;
}

function parseScalar(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return parseInlineArray(trimmed);
  }
  return unquote(trimmed);
}

export function parseFrontmatter(raw: string): {
  data: Record<string, unknown>;
  content: string;
} {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, content: raw };
  }

  const closingIndex = normalized.indexOf('\n---', 4);
  if (closingIndex === -1) {
    return { data: {}, content: raw };
  }

  const afterFence = normalized.slice(closingIndex + 4);
  if (afterFence.length > 0 && afterFence[0] !== '\n') {
    return { data: {}, content: raw };
  }

  const fmBlock = normalized.slice(4, closingIndex);
  const content = afterFence.startsWith('\n') ? afterFence.slice(1) : afterFence;

  const data: Record<string, unknown> = {};
  const lines = fmBlock.split('\n');
  let activeArrayKey: string | null = null;

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) {
      continue;
    }

    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && activeArrayKey) {
      const arr = data[activeArrayKey] as string[];
      arr.push(unquote(listMatch[1]));
      continue;
    }

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) {
      activeArrayKey = null;
      continue;
    }

    const key = line.slice(0, colonIndex).trim();
    const rest = line.slice(colonIndex + 1).trim();

    if (rest === '') {
      data[key] = [];
      activeArrayKey = key;
    } else {
      data[key] = parseScalar(rest);
      activeArrayKey = null;
    }
  }

  return { data, content };
}
