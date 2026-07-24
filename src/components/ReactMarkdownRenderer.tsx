import { useEffect, useMemo, useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
// import rehypeSanitize from 'rehype-sanitize'; // aktifkan jika content bisa berasal dari user/sumber tak tepercaya
import * as yaml from 'js-yaml';
import { Heading } from '../types';
import { buildHeadingHierarchy, extractFlatHeadings, stripFrontmatter } from '../lib/headings';
import { codeToHtml } from 'shiki';
import type { BundledLanguage, BundledTheme } from 'shiki';

interface MarkdownRendererProps {
  content: string;
  isDark: boolean;
  onHeadingsChange?: (headings: Heading[]) => void;
  onHeadingClick?: (id: string) => void;
}

const LIGHT_THEME: BundledTheme = 'github-light';
const DARK_THEME: BundledTheme = 'github-dark-default';

function normalizeLanguage(lang: string): BundledLanguage {
  const lowerLang = lang.toLowerCase();
  const aliases: Record<string, BundledLanguage> = {
    js: 'javascript',
    ts: 'typescript',
    py: 'python',
    rb: 'ruby',
    sh: 'bash',
    shell: 'bash',
    yml: 'yaml',
    cs: 'csharp',
  };
  if (aliases[lowerLang]) return aliases[lowerLang];
  return (lowerLang as BundledLanguage) || 'text';
}

// Tag custom (role, input, rules, dll) dirender transparan seperti di GitHub —
// wrapper tidak terlihat, hanya konten markdown di dalamnya.
const PROMPT_TAGS = [
  'role', 'input', 'rules', 'process', 'output_format',
  'anti_patterns', 'calibration_tiers', 'tool_strategy',
] as const;

function TransparentBlock({ children }: { children?: React.ReactNode }) {
  return <div>{children}</div>;
}

const promptTagComponents = Object.fromEntries(
  PROMPT_TAGS.map((tag) => [tag, TransparentBlock])
);

function formatYamlValue(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (Array.isArray(value)) return value.map(String).join(', ');
  return JSON.stringify(value);
}

function parseFrontmatter(content: string): Record<string, unknown> | null {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return null;
  try {
    const parsed = yaml.load(match[1]);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

// FIX #6: generator id — lihat extractFlatHeadings di lib/headings.ts

// FIX #1 + #2: satu komponen "code" yang membedakan inline vs block,
// dan untuk block, render pre+code HASIL SHIKI APA ADANYA (tidak dipecah manual)
// supaya tidak terjadi nested <code><code>.
function createCodeRenderer(isDark: boolean) {
  return function CodeRenderer({
    className,
    children,
    ...props
  }: { className?: string; children?: React.ReactNode;[key: string]: any }) {
    const match = /language-(\w+)/.exec(className || '');

    // Tidak ada className "language-xxx" => ini inline code, render polos, JANGAN panggil Shiki.
    if (!match) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }

    // Ini code block berpagar bahasa -> highlight dengan Shiki.
    const language = match[1];
    const code = String(children ?? '').replace(/\n$/, '');
    const [html, setHtml] = useState<string>('');

    useEffect(() => {
      let cancelled = false;
      const theme = isDark ? DARK_THEME : LIGHT_THEME;
      const normalizedLang = normalizeLanguage(language);

      codeToHtml(code, { lang: normalizedLang, theme })
        .then((result) => {
          if (!cancelled) setHtml(result);
        })
        .catch(() => {
          // Bahasa tidak dikenali Shiki -> fallback ke <pre><code> polos tanpa highlight
          if (!cancelled) setHtml('');
        });

      return () => {
        cancelled = true;
      };
    }, [code, language, isDark]);

    if (!html) {
      // Fallback sebelum Shiki selesai / jika gagal
      return (
        <pre>
          <code className={className}>{children}</code>
        </pre>
      );
    }

    // Render OUTPUT SHIKI UTUH (pre+code sekaligus) -> tidak ada nested <code><code>
    return <div className="shiki-wrapper" dangerouslySetInnerHTML={{ __html: html }} />;
  };
}

export function ReactMarkdownRenderer({
  content,
  isDark,
  onHeadingsChange,
  onHeadingClick,
}: MarkdownRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const headingIndexRef = useRef(0);

  const flatHeadings = useMemo(() => extractFlatHeadings(content), [content]);

  useEffect(() => {
    if (!content) {
      onHeadingsChange?.([]);
      return;
    }
    onHeadingsChange?.(buildHeadingHierarchy(flatHeadings));
  }, [content, flatHeadings, onHeadingsChange]);

  // FIX #4: tambahkan `content` sebagai dependency supaya observer
  // di-attach ulang tiap kali heading baru dirender ke DOM.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target.id) {
            onHeadingClick?.(entry.target.id);
          }
        });
      },
      { rootMargin: '-10% 0px -60% 0px', threshold: 0 }
    );

    const headingEls = containerRef.current?.querySelectorAll('h1, h2, h3, h4, h5, h6');
    headingEls?.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [content, onHeadingClick]);

  const handleHeadingClick = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    onHeadingClick?.(id);
  };

  const yamlData = useMemo(() => parseFrontmatter(content), [content]);

  const contentWithoutYaml = useMemo(() => stripFrontmatter(content), [content]);

  const CodeRenderer = useMemo(() => createCodeRenderer(isDark), [isDark]);

  headingIndexRef.current = 0;

  if (!content) {
    return (
      <div className="markdown-body">
        <p className="text-muted">No content to display</p>
      </div>
    );
  }

  const headingRenderer = (level: 1 | 2 | 3 | 4 | 5 | 6) =>
    function HeadingComponent({ children }: { children?: React.ReactNode }) {
      const Tag = `h${level}` as const;
      const heading = flatHeadings[headingIndexRef.current];
      const id = heading?.id ?? '';
      headingIndexRef.current += 1;
      return (
        <Tag id={id} onClick={() => handleHeadingClick(id)} style={{ cursor: 'pointer' }}>
          {children}
        </Tag>
      );
    };

  return (
    <div ref={containerRef} className="markdown-body max-w-none">
      {yamlData && (
        <table className="frontmatter-table">
          <tbody>
            {Object.entries(yamlData).map(([key, value]) => (
              <tr key={key}>
                <th scope="row">{key}</th>
                <td>{formatYamlValue(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        // FIX #3: rehype-raw supaya tag custom (mis. <role>, <input>, <rules> dari prompt file)
        // tidak dibuang begitu saja. Tambahkan rehypeSanitize kalau content tidak tepercaya.
        rehypePlugins={[rehypeRaw]}
        components={{
          h1: headingRenderer(1),
          h2: headingRenderer(2),
          h3: headingRenderer(3),
          h4: headingRenderer(4),
          h5: headingRenderer(5),
          h6: headingRenderer(6),

          // FIX #1/#2: satu renderer code yang aman untuk inline & block
          code: CodeRenderer,
          // `pre` tidak perlu di-override lagi: untuk block code, CodeRenderer
          // sudah mengembalikan markup pre+code lengkap dari Shiki via <div>.

          ...promptTagComponents,
        } as any}
      >
        {contentWithoutYaml}
      </ReactMarkdown>
    </div>
  );
}

export function useScrollToHeading() {
  const scrollToHeading = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return { scrollToHeading };
}