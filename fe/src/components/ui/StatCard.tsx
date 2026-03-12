import React from 'react';
import { Card, Stack } from 'react-bootstrap';
import type { ReactNode } from 'react';

export interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: number | string;
  trend?: 'up' | 'down';
  color?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ icon, label, value, trend, color }) => {
  return (
    <Card className="shadow-sm h-100 stat-card" style={{ borderRadius: 12 }}>
      <Card.Body>
        <Stack direction="horizontal" gap={3} className="align-items-center">
          <div
            className="stat-icon d-flex align-items-center justify-content-center"
            style={{ color: color || '#4a4a4a', fontSize: 24 }}
          >
            {icon}
          </div>
          <div>
            <div className="stat-value fw-bold" style={{ fontSize: '1.5rem' }}>
              {value}
            </div>
            <div className="stat-label text-muted small">{label}</div>
          </div>
          {trend && (
            <div className={`ms-auto trend-${trend}`}>
              {trend === 'up' ? <span>▲</span> : <span>▼</span>}
            </div>
          )}
        </Stack>
      </Card.Body>
    </Card>
  );
};
