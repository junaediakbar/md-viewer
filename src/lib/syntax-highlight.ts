import {
  codeToHtml,
  type BundledLanguage,
  type BundledTheme,
} from 'shiki';

// GitHub-style themes
const LIGHT_THEME: BundledTheme = 'github-light';
const DARK_THEME: BundledTheme = 'github-dark';

// Common languages to support
const COMMON_LANGUAGES: BundledLanguage[] = [
  'javascript',
  'typescript',
  'jsx',
  'tsx',
  'python',
  'rust',
  'go',
  'java',
  'c',
  'cpp',
  'csharp',
  'php',
  'ruby',
  'swift',
  'kotlin',
  'dart',
  'html',
  'css',
  'scss',
  'json',
  'yaml',
  'toml',
  'bash',
  'shell',
  'sql',
  'markdown',
  'latex',
  'diff',
];

let highlighter: Awaited<ReturnType<typeof codeToHtml>> | null = null;
let currentTheme: BundledTheme = LIGHT_THEME;

export async function initHighlighter(isDark: boolean = false): Promise<void> {
  const theme = isDark ? DARK_THEME : LIGHT_THEME;

  if (highlighter && currentTheme === theme) {
    return; // Already initialized with this theme
  }

  currentTheme = theme;

  // Re-highlighting not needed - codeToHtml handles it
  highlighter = null;
}

export async function highlightCode(
  code: string,
  lang: string = 'text',
  isDark: boolean = false
): Promise<string> {
  const theme = isDark ? DARK_THEME : LIGHT_THEME;

  // Normalize language
  const normalizedLang = normalizeLanguage(lang);

  try {
    const html = await codeToHtml(code, {
      lang: normalizedLang,
      theme,
    });

    return html;
  } catch (error) {
    // If language is not supported, fall back to text
    console.warn(`Language '${normalizedLang}' not supported, falling back to text`);
    try {
      const html = await codeToHtml(code, {
        lang: 'text',
        theme,
      });
      return html;
    } catch (fallbackError) {
      // If everything fails, return escaped HTML
      return `<pre><code>${escapeHtml(code)}</code></pre>`;
    }
  }
}

function normalizeLanguage(lang: string): BundledLanguage {
  const lowerLang = lang.toLowerCase();

  // Map common aliases
  const aliases: Record<string, BundledLanguage> = {
    'js': 'javascript',
    'ts': 'typescript',
    'py': 'python',
    'rb': 'ruby',
    'sh': 'bash',
    'yml': 'yaml',
    'cs': 'csharp',
    'fs': 'fsharp',
    'vue': 'vue',
    'svelte': 'svelte',
  };

  if (aliases[lowerLang]) {
    return aliases[lowerLang];
  }

  // Check if it's a known language
  if (COMMON_LANGUAGES.includes(lowerLang as BundledLanguage)) {
    return lowerLang as BundledLanguage;
  }

  return 'text' as BundledLanguage;
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export async function processCodeBlocks(
  html: string,
  isDark: boolean = false
): Promise<string> {
  // This regex matches <pre><code class="language-xyz">...</code></pre>
  const regex = /<pre><code class="language-(\w+)">([\s\S]*?)<\/code><\/pre>/g;

  const replacements: Promise<{ original: string; replacement: string }>[] = [];
  let match;

  // Find all code blocks
  while ((match = regex.exec(html)) !== null) {
    const [fullMatch, lang, encodedCode] = match;

    // Decode HTML entities
    const decodedCode = decodeHtmlEntities(encodedCode);

    replacements.push(
      highlightCode(decodedCode, lang, isDark).then((highlightedHtml) => ({
        original: fullMatch,
        replacement: highlightedHtml,
      }))
    );
  }

  if (replacements.length === 0) {
    return html;
  }

  // Wait for all highlights to complete
  const results = await Promise.all(replacements);

  // Replace all code blocks in the original HTML
  let processedHtml = html;
  for (const { original, replacement } of results) {
    processedHtml = processedHtml.replace(original, replacement);
  }

  return processedHtml;
}

function decodeHtmlEntities(text: string): string {
  const div = document.createElement('div');
  div.innerHTML = text;
  return div.textContent || div.innerText || '';
}

export function isLanguageSupported(lang: string): boolean {
  const normalizedLang = normalizeLanguage(lang);
  return COMMON_LANGUAGES.includes(normalizedLang);
}
