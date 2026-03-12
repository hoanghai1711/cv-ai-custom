// src/shared/components/Button.tsx
import React from 'react';
import { Button as BootstrapButton, Spinner } from 'react-bootstrap';
import { AppIcon } from './Icon';

interface ButtonProps extends React.ComponentProps<typeof BootstrapButton> {
  loading?: boolean;
  icon?: string;
  iconPosition?: 'left' | 'right';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  loading = false,
  icon,
  iconPosition = 'left',
  disabled,
  ...props
}) => {
  const content = (
    <>
      {loading && <Spinner as="span" animation="border" size="sm" className="me-2" />}
      {icon && iconPosition === 'left' && <AppIcon path={icon} size={0.8} className="me-2" />}
      {children}
      {icon && iconPosition === 'right' && <AppIcon path={icon} size={0.8} className="ms-2" />}
    </>
  );

  return (
    <BootstrapButton disabled={disabled || loading} {...props}>
      {content}
    </BootstrapButton>
  );
};