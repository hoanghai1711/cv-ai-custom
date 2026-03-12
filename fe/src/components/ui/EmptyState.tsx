import React from 'react';
import { Card, Button } from 'react-bootstrap';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => {
  return (
    <Card className="text-center border-0" style={{ background: 'transparent' }}>
      <Card.Body>
        <div className="mb-3" style={{ fontSize: 48, color: '#ccc' }}>{icon}</div>
        <h4 className="fw-bold mb-2">{title}</h4>
        {description && <p className="text-muted mb-3">{description}</p>}
        {action && (
          <Button variant="primary" onClick={action.onClick}>{action.label}</Button>
        )}
      </Card.Body>
    </Card>
  );
};