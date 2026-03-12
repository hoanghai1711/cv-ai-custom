import React from 'react';
import {
  Card,
  Button,
  Table,

  Placeholder,
  Badge
} from 'react-bootstrap';
import Icon from '@mdi/react';
import { mdiRefresh, mdiCalendar, mdiVideo, mdiMapMarker, mdiEye } from '@mdi/js';
import { Link } from 'react-router-dom';
import type { Interview } from '../../components/hooks/useRecruitmentDashboard';


interface UpcomingInterviewsSectionProps {
  interviews: Interview[];
  loading: boolean;
  refreshInterviews: () => void;
  formatDate: (dateString: string) => string;
}

const UpcomingInterviewsSection: React.FC<UpcomingInterviewsSectionProps> = ({
  interviews,
  loading,
  refreshInterviews,
  formatDate
}) => {
  if (loading) {
    return (
      <Card className="shadow-sm upcoming-interviews-card">
        <Card.Header className="d-flex justify-content-between align-items-center upcoming-interviews-header">
          <Placeholder as={Card.Title} animation="glow">
            <Placeholder xs={4} />
          </Placeholder>
          <Placeholder.Button xs={3} />
        </Card.Header>
        <Card.Body>
          {[1, 2, 3].map(i => (
            <Card key={i} className="mb-3">
              <Card.Body>
                <Placeholder as={Card.Title} animation="glow">
                  <Placeholder xs={6} />
                </Placeholder>
                <Placeholder as={Card.Text} animation="glow">
                  <Placeholder xs={8} /> <Placeholder xs={4} />
                </Placeholder>
              </Card.Body>
            </Card>
          ))}
        </Card.Body>
      </Card>
    );
  }

  if (!interviews || interviews.length === 0) {
    return (
      <Card className="shadow-sm upcoming-interviews-card">
        <Card.Header className="d-flex justify-content-between align-items-center upcoming-interviews-header">
          <Card.Title className="h5 mb-0">Lịch phỏng vấn sắp tới</Card.Title>
          <Button
            variant="outline-primary"
            size="sm"
            onClick={refreshInterviews}
            className="d-flex align-items-center"
          >
            <Icon path={mdiRefresh} size={0.8} />
            <span className="ms-2">Làm mới</span>
          </Button>
        </Card.Header>
        <Card.Body className="text-center py-5">
          <Icon path={mdiCalendar} size={3} className="text-muted mb-3" />
          <p className="text-muted">Không có lịch phỏng vấn sắp tới</p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm upcoming-interviews-card">
      <Card.Header className="d-flex justify-content-between align-items-center upcoming-interviews-header">
        <div>
          <Card.Title className="h5 mb-0">Lịch phỏng vấn sắp tới</Card.Title>
          <Card.Subtitle className="text-muted mt-1">
            {interviews.length} buổi phỏng vấn
          </Card.Subtitle>
        </div>
        <Button
          variant="outline-primary"
          size="sm"
          onClick={refreshInterviews}
          className="d-flex align-items-center"
        >
          <Icon path={mdiRefresh} size={0.8} />
          <span className="ms-2">Làm mới</span>
        </Button>
      </Card.Header>
      
      <Card.Body className="p-0">
        <Table hover className="mb-0 upcoming-interviews-table">
          <thead>
            <tr>
              <th>Ứng viên</th>
              <th>Vị trí</th>
              <th>Thời gian</th>
              <th>Hình thức</th>
              <th className="text-end">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {interviews.slice(0, 5).map(interview => (
              <tr key={interview.id}>
                <td>
                  <strong>{interview.application?.candidate?.name || 'Ứng viên'}</strong>
                </td>
                <td>
                  <span className="text-muted">{interview.application?.job_post?.title || 'Không xác định'}</span>
                </td>
                <td>
                  <div className="d-flex align-items-center">
                    <Icon path={mdiCalendar} size={0.8} className="text-primary me-2" />
                    {formatDate(interview.scheduled_at)}
                  </div>
                </td>
                <td>
                  <div className="d-flex align-items-center">
                    <Icon
                      path={interview.interview_type === 'online' ? mdiVideo : mdiMapMarker}
                      size={0.7}
                      className="text-muted me-2"
                    />
                    <span className="text-muted">
                      {interview.interview_type === 'online' ? 'Trực tuyến' : 'Trực tiếp'}
                    </span>
                    {interview.location && (
                      <Badge bg="light" text="dark" className="ms-2 interview-location-badge">
                        {interview.location}
                      </Badge>
                    )}
                  </div>
                </td>
                <td className="text-end">
                  <Link to={`/recruitment/interviews/${interview.id}`}>
                    <Button variant="outline-primary" size="sm">
                      <Icon path={mdiEye} size={0.7} className="me-1" />
                      Chi tiết
                    </Button>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card.Body>
      
      <Card.Footer className="bg-white border-top-0 upcoming-interviews-footer">
        <div className="d-flex justify-content-between align-items-center">
          <span className="text-muted">Hiển thị {Math.min(interviews.length, 5)} trong tổng số {interviews.length} buổi</span>
          <Link to="/recruitment/interviews" className="text-decoration-none view-all-link">
            Xem tất cả →
          </Link>
        </div>
      </Card.Footer>
    </Card>
  );
};

export default UpcomingInterviewsSection;
