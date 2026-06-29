import type { ReactNode } from 'react';

interface PanelProps {
  title?: string;
  highlight?: boolean;
  className?: string;
  children: ReactNode;
}

export function Panel({ title, highlight, className = '', children }: PanelProps) {
  return (
    <div className={`qc-panel ${highlight ? 'qc-panel--highlight' : ''} ${className}`.trim()}>
      {title && <h2 className="qc-panel__title">{title}</h2>}
      {children}
    </div>
  );
}
