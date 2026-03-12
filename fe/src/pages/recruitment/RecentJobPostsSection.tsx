import React from 'react';
import {
  Card,
  Button,
  Badge,
  Table,

  Placeholder,
 
} from 'react-bootstrap';
import Icon from '@mdi/react';
import { mdiRefresh, mdiEye, mdiApplicationEdit, mdiBriefcase } from '@mdi/js';
import { Link } from 'react-router-dom';
import type { JobPost } from '../../components/hooks/useRecruitmentDashboard';

interface RecentJobPostsSectionProps {
  jobs: JobPost[];
  loading: boolean;
  refreshJobs: () => void;
  formatSalary: (min: number, max: number, unit: string) => string;
  calculateDaysAgo: (date: string) => string;
}

const RecentJobPostsSection: React.FC<RecentJobPostsSectionProps> = ({
  jobs,
  loading,
  refreshJobs,
  formatSalary,
  calculateDaysAgo
}) => {
  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { variant: string; text: string }> = {
      active: { variant: 'success', text: 'Đang hoạt động' },
      pending: { variant: 'warning', text: 'Chờ duyệt' },
      closed: { variant: 'secondary', text: 'Đã đóng' },
      draft: { variant: 'info', text: 'Bản nháp' }
    };
    
    const config = statusMap[status.toLowerCase()] || { variant: 'light', text: status };
    return <Badge bg={config.variant}>{config.text}</Badge>;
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
                  <Placeholder xs={5} /> <Placeholder xs={7} />
                </Placeholder>
              </Card.Body>
            </Card>
          ))}
        </Card.Body>
      </Card>
    );
  }

  if (!jobs || jobs.length === 0) {
    return (
      <Card className="shadow-sm">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <Card.Title className="h5 mb-0">Tin tuyển dụng gần đây</Card.Title>
          <Button
            variant="outline-primary"
            size="sm"
            onClick={refreshJobs}
            className="d-flex align-items-center"
          >
            <Icon path={mdiRefresh} size={0.8} />
            <span className="ms-2">Làm mới</span>
          </Button>
        </Card.Header>
        <Card.Body className="text-center py-5">
          <Icon path={mdiBriefcase} size={3} className="text-muted mb-3" />
          <p className="text-muted">Chưa có tin tuyển dụng</p>
          <Link to="/recruitment/jobs/create">
            <Button variant="primary">
              <Icon path={mdiApplicationEdit} size={0.8} className="me-2" />
              Tạo tin mới
            </Button>
          </Link>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <Card.Header className="d-flex justify-content-between align-items-center">
        <div>
          <Card.Title className="h5 mb-0">Tin tuyển dụng gần đây</Card.Title>
          <Card.Subtitle className="text-muted mt-1">
            {jobs.length} tin đang hoạt động
          </Card.Subtitle>
        </div>
        <Button
          variant="outline-primary"
          size="sm"
          onClick={refreshJobs}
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
              <th>Tiêu đề công việc</th>
              <th>Phòng ban</th>
              <th>Mức lương</th>
              <th>Trạng thái</th>
              <th className="text-end">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {jobs.slice(0, 5).map(job => (
              <tr key={job.id}>
                <td>
                  <div>
                    <strong>{job.title}</strong>
                    <div className="text-muted small">
                      <span>{job.location || 'Không xác định'}</span>
                      <span className="ms-2">•</span>
                      <span className="ms-2">Đăng: {calculateDaysAgo(job.created_at)}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="text-muted">{job.department?.name || 'Không xác định'}</span>
                </td>
                <td>
                  {formatSalary(job.salary_min, job.salary_max, job.salary_unit)}
                </td>
                <td>
                  <div className="d-flex flex-column gap-1">
                    {getStatusBadge(job.status)}
                    <div className="text-muted small">
                      <Icon path={mdiEye} size={0.6} className="me-1" /> {job.view_count || 0} lượt xem
                      <span className="mx-1">•</span>
                      {job.application_count || 0} đơn
                    </div>
                  </div>
                </td>
                <td className="text-end">
                  <Link to={`/recruitment/jobs/${job.id}`}>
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
          <span className="text-muted">Hiển thị {Math.min(jobs.length, 5)} trong tổng số {jobs.length} tin</span>
          <Link to="/recruitment/jobs" className="text-decoration-none">
            Xem tất cả →
          </Link>
        </div>
      </Card.Footer>
    </Card>
  );
};

export default RecentJobPostsSection;