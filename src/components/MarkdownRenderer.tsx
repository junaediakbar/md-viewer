import { useEffect, useState, useRef } from 'react';
import { parseMarkdown } from '../lib/markdown';
import { processCodeBlocks } from '../lib/syntax-highlight';
import { Heading } from '../types';

interface MarkdownRendererProps {
  content: string;
  isDark: boolean;
  onHeadingsChange?: (headings: Heading[]) => void;
  onHeadingClick?: (id: string) => void;
}

export function MarkdownRenderer({
  content,
  isDark,
  onHeadingsChange,
  onHeadingClick,
}: MarkdownRendererProps) {
  const [html, setHtml] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function renderMarkdown() {
      if (!content) {
        setHtml('<p class="text-github-muted">No content to display</p>');
        onHeadingsChange?.([]);
        return;
      }

      // Parse markdown to HTML and extract headings
      const { html: rawHtml, headings } = parseMarkdown(content);

      // Process code blocks with syntax highlighting
      const processedHtml = await processCodeBlocks(rawHtml, isDark);

      setHtml(processedHtml);
      onHeadingsChange?.(headings);
    }

    renderMarkdown();
  }, [content, isDark, onHeadingsChange]);

  // Track current heading in viewport for TOC highlighting
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            if (id) {
              onHeadingClick?.(id);
            }
          }
        });
      },
      {
        rootMargin: '-10% 0px -60% 0px', // Trigger when heading is near top of viewport
        threshold: 0,
      }
    );

    const headings = containerRef.current?.querySelectorAll('h1, h2, h3, h4, h5, h6');
    headings?.forEach((heading) => {
      observer.observe(heading);
    });

    return () => observer.disconnect();
  }, [html, onHeadingClick]);

  // Handle heading click for smooth scrolling
  const handleHeadingClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const heading = target.closest('h1, h2, h3, h4, h5, h6');
    if (heading && heading.id) {
      onHeadingClick?.(heading.id);
    }
  };

  return (
    <div
      ref={containerRef}
      className="markdown-body max-w-none"
      dangerouslySetInnerHTML={{ __html: html }}
      onClick={handleHeadingClick}
    />
  );
}

// Custom hook for scroll to heading
export function useScrollToHeading() {
  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return { scrollToHeading };
}
