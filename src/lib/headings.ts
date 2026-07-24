import { Heading } from '../types';

export function stripFrontmatter(content: string): string {
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
}

function makeIdGenerator() {
  const seen = new Map<string, number>();
  return (text: string) => {
    const base = text
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

/** Ekstrak heading yang benar-benar dirender (abaikan frontmatter & code fence). */
export function extractFlatHeadings(content: string): Heading[] {
  const body = stripFrontmatter(content);
  const genId = makeIdGenerator();
  const headings: Heading[] = [];
  let inCodeBlock = false;

  for (const line of body.split('\n')) {
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = /^(#{1,6})\s+(.+)$/.exec(line);
    if (!match) continue;

    const level = match[1].length;
    const text = match[2].trim();
    headings.push({ id: genId(text), level, text });
  }

  return headings;
}

export function buildHeadingHierarchy(flatHeadings: Heading[]): Heading[] {
  const result: Heading[] = [];
  const stack: Heading[] = [];

  for (const heading of flatHeadings) {
    const newHeading = { ...heading, children: [] };

    while (stack.length > 0 && stack[stack.length - 1].level >= heading.level) {
      stack.pop();
    }

    if (stack.length === 0) {
      result.push(newHeading);
    } else {
      const parent = stack[stack.length - 1];
      if (!parent.children) parent.children = [];
      parent.children.push(newHeading);
    }

    stack.push(newHeading);
  }

  return result;
}
