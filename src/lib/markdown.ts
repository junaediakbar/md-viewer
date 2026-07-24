import MarkdownIt from 'markdown-it';
import { Heading } from '../types';

// Initialize markdown-it with CommonMark and GFM support
const md = new MarkdownIt({
  html: false, // Disable HTML tags in source
  linkify: true, // Autoconvert URL-like text to links
  typographer: true, // Enable some language-neutral replacement + quotes beautification
  breaks: false, // Convert \n to <br> (GitHub style)
}) as any;

// Function to parse YAML frontmatter and convert to table
function parseYamlFrontmatter(content: string): { content: string; hasFrontmatter: boolean } {
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n/;
  const match = content.match(frontmatterRegex);

  if (!match) {
    return { content, hasFrontmatter: false };
  }

  const yamlContent = match[1];
  const restContent = content.replace(match[0], '');

  // Parse YAML key-value pairs
  const lines = yamlContent.split('\n').filter(line => line.trim() && line.includes(':'));
  const rows = lines.map(line => {
    const colonIndex = line.indexOf(':');
    const key = line.substring(0, colonIndex).trim();
    const value = line.substring(colonIndex + 1).trim();
    return [key, value];
  });

  // Create markdown table
  let tableMarkdown = '| Key | Value |\n| --- | --- |\n';
  rows.forEach(([key, value]) => {
    // Escape pipe characters in the value
    const escapedValue = value.replace(/\|/g, '\\|');
    tableMarkdown += `| ${key} | ${escapedValue} |\n`;
  });

  return {
    content: tableMarkdown + restContent,
    hasFrontmatter: true
  };
}

// Plugin to generate heading IDs and extract headings
let headings: Heading[] = [];

const headingPlugin: any = (markdownIt: any) => {
  // Override the heading renderer to add IDs and track them
  const defaultRender = markdownIt.renderer.rules.heading_open || function(tokens: any, idx: number, options: any, _env: any, self: any) {
    return self.renderToken(tokens, idx, options);
  };

  markdownIt.renderer.rules.heading_open = function(tokens: any, idx: number, options: any, _env: any, self: any) {
    const token = tokens[idx];
    const inlineToken = tokens[idx + 1];
    const text = inlineToken.content;

    // Generate a slug/ID from the heading text
    const id = generateHeadingId(text);
    const level = parseInt(token.tag.slice(1));

    // Track the heading
    headings.push({ id, level, text });

    // Add the ID to the opening tag
    token.attrSet('id', id);

    return defaultRender(tokens, idx, options, _env, self);
  };
};

function generateHeadingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove non-word chars except spaces and hyphens
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim();
}

md.use(headingPlugin);

export function parseMarkdown(content: string): { html: string; headings: Heading[] } {
  // Reset headings for new parse
  headings = [];

  // Parse YAML frontmatter if present
  const { content: processedContent } = parseYamlFrontmatter(content);

  const html = md.render(processedContent);

  // Build heading hierarchy
  const structuredHeadings = buildHeadingHierarchy([...headings]);

  return { html, headings: structuredHeadings };
}

function buildHeadingHierarchy(flatHeadings: Heading[]): Heading[] {
  const result: Heading[] = [];
  const stack: Heading[] = [];

  for (const heading of flatHeadings) {
    const newHeading = { ...heading, children: [] };

    // Pop from stack while current level is less than or equal to stack top level
    while (stack.length > 0 && stack[stack.length - 1].level >= heading.level) {
      stack.pop();
    }

    // If stack is empty, add to root
    if (stack.length === 0) {
      result.push(newHeading);
    } else {
      // Otherwise, add as child of parent
      const parent = stack[stack.length - 1];
      if (!parent.children) {
        parent.children = [];
      }
      parent.children.push(newHeading);
    }

    stack.push(newHeading);
  }

  return result;
}

export function getHeadingId(text: string): string {
  return generateHeadingId(text);
}
