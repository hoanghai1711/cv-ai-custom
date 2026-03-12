import React from 'react';
import {
  Card,
  Button,
  Badge,
  Table,

  Placeholder
} from 'react-bootstrap';
import Icon from '@mdi/react';
import { mdiRefresh, mdiAccount, mdiCalendar, mdiEye } from '@mdi/js';
import { Link } from 'react-router-dom';
import type { ApplicationRecord } from '../../components/hooks/useRecruitmentDashboard';

interface PendingApplicationsSectionProps {
  applications: ApplicationRecord[];
  loading: boolean;
  refreshApplications: () => void;
  formatDate: (dateString: string) => string;
  getStatusBadgeClass: (status: string) => string;
  getStatusText: (status: string) => string;
}

const PendingApplicationsSection: React.FC<PendingApplicationsSectionProps> = ({
  applications,
  loading,
  refreshApplications,
  formatDate,

  getStatusText
}) => {
  const getBadgeVariant = (status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'pending': return 'warning';
      case 'reviewed': return 'info';
      case 'shortlisted': return 'primary';
      case 'interview': return 'secondary';
      case 'offered': return 'success';
      case 'accepted': return 'success';
      case 'rejected': return 'danger';
      default: return 'light';
    }
  };

  if (loading) {
    return (
      <Card className="shadow-sm">
        <Card.Header className="d-flex justify-content-between align-items-center">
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

  if (!applications || applications.length === 0) {
    return (
      <Card className="shadow-sm">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <Card.Title className="h5 mb-0">Đơn ứng tuyển chờ xử lý</Card.Title>
          <Button
            variant="outline-primary"
            size="sm"
            onClick={refreshApplications}
            className="d-flex align-items-center"
          >
            <Icon path={mdiRefresh} size={0.8} />
            <span className="ms-2">Làm mới</span>
          </Button>
        </Card.Header>
        <Card.Body className="text-center py-5">
          <Icon path={mdiAccount} size={3} className="text-muted mb-3" />
          <p className="text-muted">Không có đơn ứng tuyển chờ xử lý</p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <Card.Header className="d-flex justify-content-between align-items-center">
        <div>
          <Card.Title className="h5 mb-0">Đơn ứng tuyển chờ xử lý</Card.Title>
          <Card.Subtitle className="text-muted mt-1">
            {applications.length} đơn cần xem xét
          </Card.Subtitle>
        </div>
        <Button
          variant="outline-primary"
          size="sm"
          onClick={refreshApplications}
          className="d-flex align-items-center"
        >
          <Icon path={mdiRefresh} size={0.8} />
          <span className="ms-2">Làm mới</span>
        </Button>
      </Card.Header>
      
      <Card.Body className="p-0">
        <Table hover className="mb-0">
          <thead>
            <tr>
              <th>Ứng viên</th>
              <th>Vị trí ứng tuyển</th>
              <th>Ngày ứng tuyển</th>
              <th>Trạng thái</th>
              <th className="text-end">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {applications.slice(0, 5).map(app => (
              <tr key={app.id}>
                <td>
                  <div className="d-flex align-items-center">
                    <Icon path={mdiAccount} size={0.8} className="text-primary me-2" />
                    <div>
                      <strong>
                      {app.candidate?.name || `Ứng viên #${app.candidate_id}`}
                    </strong>
                      <div className="text-muted small">{app.candidate?.email || ''}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="text-muted">{app.job_post?.title || 'Không xác định'}</span>
                </td>
                <td>
                  <div className="d-flex align-items-center text-muted">
                    <Icon path={mdiCalendar} size={0.7} className="me-2" />
                    {formatDate(app.applied_at)}
                  </div>
                </td>
                <td>
                  <Badge bg={getBadgeVariant(app.status)}>
                    {getStatusText(app.status)}
                  </Badge>
                </td>
                <td className="text-end">
                  <Link to={`/recruitment/applications/${app.id}`}>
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
      
      <Card.Footer className="bg-white border-top-0">
        <div className="d-flex justify-content-between align-items-center">
          <span className="text-muted">Hiển thị {Math.min(applications.length, 5)} trong tổng số {applications.length} đơn</span>
          <Link to="/recruitment/applications" className="text-decoration-none">
            Xem tất cả →
          </Link>
        </div>
      </Card.Footer>
    </Card>
  );
};

export default PendingApplicationsSection;