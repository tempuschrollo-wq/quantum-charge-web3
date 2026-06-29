import type { ReactNode } from 'react';

interface PixelPanelProps {
  title?: string;
  highlight?: boolean;
  className?: string;
  children: ReactNode;
}

/** @deprecated Prefer `Panel` — kept for gradual migration */
export function PixelPanel({ title, highlight, className = '', children }: PixelPanelProps) {
  return (
    <div
      className={`qc-panel pixel-panel ${highlight ? 'qc-panel--highlight pixel-panel-highlight' : ''} ${className}`.trim()}
    >
      {title && <h2 className="qc-panel__title">{title}</h2>}
      {children}
    </div>
  );
}
