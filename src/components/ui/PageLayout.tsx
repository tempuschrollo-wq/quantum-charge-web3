import type { ReactNode } from 'react';

interface PageLayoutProps {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function PageLayout({ title, subtitle, actions, children, className = '' }: PageLayoutProps) {
  return (
    <div className={`qc-page ${className}`.trim()}>
      {(title || subtitle || actions) && (
        <header className="qc-page__header">
          <div>
            {title && <h2 className="qc-page__title">{title}</h2>}
            {subtitle && <p className="qc-page__subtitle">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </div>
  );
}
