import { useCallback, useState } from 'react';
import { Upload } from 'lucide-react';

interface DropZoneProps {
  onFileSelect: (file: File) => void;
}

export function DropZone({ onFileSelect }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      const mdFile = files.find(
        (file) => file.name.endsWith('.md') || file.name.endsWith('.markdown')
      );

      if (mdFile) {
        onFileSelect(mdFile);
      } else if (files.length > 0) {
        alert('Please drop a .md or .markdown file');
      }
    },
    [onFileSelect]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        drop-zone flex flex-col items-center justify-center p-12 rounded-lg cursor-pointer
        ${isDragging ? 'drop-zone-active' : ''}
      `}
    >
      <Upload
        className={`w-16 h-16 mb-4 ${isDragging ? 'text-[var(--gh-accent-fg)]' : 'text-muted'}`}
      />
      <p className="text-lg font-medium mb-2">
        Drop a Markdown file here
      </p>
      <p className="text-sm text-muted mb-4">
        or click to browse
      </p>
      <label className="drop-zone-btn px-4 py-2 rounded-lg font-medium text-sm cursor-pointer transition-colors">
        Select File
        <input
          type="file"
          accept=".md,.markdown"
          onChange={handleFileInputChange}
          className="hidden"
        />
      </label>
    </div>
  );
}

export default DropZone;
