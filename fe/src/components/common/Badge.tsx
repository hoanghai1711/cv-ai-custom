// src/shared/components/Badge.tsx
import React from 'react';
import { Badge as BSBadge } from 'react-bootstrap';

interface BadgeProps {
  status: string;
  children?: React.ReactNode;
  className?: string;
}

const statusVariantMap: Record<string, string> = {
  pending: 'warning',
  reviewed: 'info',
  shortlisted: 'primary',
  interview: 'secondary',
  offered: 'warning',
  accepted: 'success',
  rejected: 'danger',
  active: 'success',
  inactive: 'secondary',
  draft: 'light',
  published: 'success',
  expired: 'secondary',
};

export const Badge: React.FC<BadgeProps> = ({ status, children, className }) => {
  const variant = statusVariantMap[status.toLowerCase()] || 'secondary';
  return <BSBadge bg={variant} className={`fw-normal px-3 py-1 ${className}`}>{children || status}</BSBadge>;
};