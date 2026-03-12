import React from 'react';
import { Card, Badge } from 'react-bootstrap';

export interface Interview {
  id: number;
  candidate: string;
  title: string;
  when: string;
  status: string;
}

export const UpcomingInterview: React.FC<{ interview: Interview }> = ({ interview }) => {
  const statusVariant = () => {
    switch (interview.status.toLowerCase()) {
      case 'confirmed': return 'success';
      case 'pending': return 'warning';
      default: return 'secondary';
    }
  };

  return (
    <Card className="mb-3" style={{ borderRadius: 10 }}>
      <Card.Body className="py-2">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <div className="fw-semibold">{interview.candidate}</div>
            <small className="text-muted">{interview.title}</small>
          </div>
          <div className="text-end">
            <div><small>{interview.when}</small></div>
            <Badge bg={statusVariant()} className="mt-1">{interview.status}</Badge>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
};