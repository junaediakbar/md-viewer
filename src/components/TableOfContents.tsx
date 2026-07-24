import { Heading } from '../types';
import { useCallback } from 'react';

interface TableOfContentsProps {
  headings: Heading[];
  currentHeading?: string | null;
  onHeadingClick?: (id: string) => void;
}

interface TOCItemProps {
  heading: Heading;
  currentHeading?: string | null;
  onHeadingClick?: (id: string) => void;
}

function TOCItem({ heading, currentHeading, onHeadingClick }: TOCItemProps) {
  const handleClick = useCallback(() => {
    onHeadingClick?.(heading.id);
  }, [heading.id, onHeadingClick]);

  const isActive = currentHeading === heading.id;

  return (
    <li>
      <button
        type="button"
        onClick={handleClick}
        className={`toc-link toc-level-${heading.level} ${isActive ? 'toc-link-active' : ''}`}
        style={{ paddingLeft: `${(heading.level - 1) * 12 + 8}px` }}
      >
        {heading.text}
      </button>
      {heading.children && heading.children.length > 0 && (
        <ul className="toc-list">
          {heading.children.map((child) => (
            <TOCItem
              key={child.id}
              heading={child}
              currentHeading={currentHeading}
              onHeadingClick={onHeadingClick}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function TableOfContents({ headings, currentHeading, onHeadingClick }: TableOfContentsProps) {
  if (!headings || headings.length === 0) {
    return null;
  }

  return (
    <nav className="toc-nav scrollbar-thin">
      <h3 className="toc-heading">Contents</h3>
      <ul className="toc-list">
        {headings.map((heading) => (
          <TOCItem
            key={heading.id}
            heading={heading}
            currentHeading={currentHeading}
            onHeadingClick={onHeadingClick}
          />
        ))}
      </ul>
    </nav>
  );
}
