// src/shared/components/Card.tsx
import React from 'react';
import { Card as BSCard } from 'react-bootstrap';

interface CardProps extends React.ComponentProps<typeof BSCard> {
  hoverable?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, hoverable, className = '', ...props }) => {
  const classes = `border-0 shadow-sm ${hoverable ? 'hover-effect' : ''} ${className}`;
  return (
    <BSCard className={classes} {...props}>
      {children}
    </BSCard>
  );
};