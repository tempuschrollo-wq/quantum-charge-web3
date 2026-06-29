import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'default' | 'primary' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const variantClass: Record<ButtonVariant, string> = {
  default: '',
  primary: 'qc-btn--primary',
  danger: 'qc-btn--danger',
};

export function Button({
  variant = 'default',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={`qc-btn ${variantClass[variant]} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
