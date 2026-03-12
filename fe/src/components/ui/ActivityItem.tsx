import React from 'react';
import { ListGroup } from 'react-bootstrap';

export interface Activity {
  id: number;
  message: string;
  time: string;
  type?: 'app' | 'interview' | 'job';
}

export const ActivityItem: React.FC<{ activity: Activity }> = ({ activity }) => {
  const icon = () => {
    switch (activity.type) {
      case 'app':
        return <i className="bi bi-file-text"></i>;
      case 'interview':
        return <i className="bi bi-calendar"></i>;
      case 'job':
        return <i className="bi bi-briefcase"></i>;
      default:
        return <i className="bi bi-info-circle"></i>;
    }
  };

  return (
    <ListGroup.Item className="d-flex justify-content-between align-items-start">
      <div>
        <div className="fw-semibold">{icon()} {activity.message}</div>
        <small className="text-muted">{activity.time}</small>
      </div>
    </ListGroup.Item>
  );
};