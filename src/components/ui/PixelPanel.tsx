import type { ReactNode } from 'react';

interface PixelPanelProps {
  title?: string;
  highlight?: boolean;
  className?: string;
  children: ReactNode;
}

export function PixelPanel({ title, highlight, className = '', children }: PixelPanelProps) {
  return (
    <div className={`pixel-panel p-4 scanline-overlay ${highlight ? 'pixel-panel-highlight' : ''} ${className}`}>
      {title && (
        <h2 className="text-[9px] text-dungeon-accent mb-3 tracking-wide uppercase">{title}</h2>
      )}
      {children}
    </div>
  );
}
