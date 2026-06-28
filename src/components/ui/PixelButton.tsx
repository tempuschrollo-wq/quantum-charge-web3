import type { ButtonHTMLAttributes, ReactNode } from 'react';

type PixelButtonVariant = 'default' | 'primary' | 'danger';

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PixelButtonVariant;
  children: ReactNode;
}

const variantClass: Record<PixelButtonVariant, string> = {
  default: '',
  primary: 'pixel-btn-primary',
  danger: 'pixel-btn-danger',
};

export function PixelButton({
  variant = 'default',
  className = '',
  children,
  ...props
}: PixelButtonProps) {
  return (
    <button className={`pixel-btn ${variantClass[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
