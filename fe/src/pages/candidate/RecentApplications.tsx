import React, { useState, useMemo } from 'react';
import {
  Card,
  ListGroup,
  Badge,
  Button,
  Row,
  Col,
  Form,
  Alert,
  Spinner,
} from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Building, Clock } from 'react-bootstrap-icons';

interface RecentApplicationsProps {
  applications: any[];
  loading: boolean;
  formatDate: (date: string) => string;
  getStatusText: (status: string) => string;
  onWithdraw: (id: number) => Promise<void>;
}

const RecentApplications: React.FC<RecentApplicationsProps> = ({
  applications,
  loading,
  formatDate,
  getStatusText,
  onWithdraw,
}) => {
  const navigate = useNavigate();
  const [filterText, setFilterText] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const getStatusVariant = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 'warning';
      case 'reviewed': return 'info';
      case 'interview': return 'primary';
      case 'accepted': return 'success';
      case 'rejected': return 'danger';
      case 'withdrawn': return 'secondary';
      default: return 'secondary';
    }
  };

  const filteredApplications = useMemo(() => {
    return applications.filter(app => {
      const matchesText = app.job_post?.title?.toLowerCase().includes(filterText.toLowerCase()) ?? true;
      const matchesStatus = filterStatus ? app.status === filterStatus : true;
      return matchesText && matchesStatus;
    });
  }, [applications, filterText, filterStatus]);

  const handleWithdraw = async (id: number) => {
    if (window.confirm('Bạn có chắc muốn hủy đơn ứng tuyển này?')) {
      await onWithdraw(id);
    }
  };

  if (loading) {
    return (
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Body className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3 text-muted">Đang tải đơn ứng tuyển...</p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="mb-4 border-0 shadow-sm">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h5 className="card-title mb-0 fw-bold">
            <i className="bi bi-file-text me-2"></i>
            Đơn ứng tuyển gần đây
          </h5>
          <Button variant="outline-primary" size="sm" onClick={() => navigate('/candidate/applications')}>
            Xem tất cả
          </Button>
        </div>

        {/* Bộ lọc */}
        <Row className="mb-3 g-2">
          <Col md={6}>
            <Form.Control
              type="text"
              placeholder="Tìm theo tên công việc"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
          </Col>
          <Col md={4}>
            <Form.Select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              <option value="pending">Chờ duyệt</option>
              <option value="reviewed">Đã xem</option>
              <option value="interview">Phỏng vấn</option>
              <option value="accepted">Chấp nhận</option>
              <option value="rejected">Từ chối</option>
              <option value="withdrawn">Đã hủy</option>
            </Form.Select>
          </Col>
        </Row>

        {filteredApplications.length === 0 ? (
          <Alert variant="info" className="text-center border-0">
            <i className="bi bi-file-text fs-1 mb-3 d-block"></i>
            <h5 className="fw-bold">Không có đơn ứng tuyển</h5>
            <p className="mb-0 text-muted">Hãy tìm việc và ứng tuyển ngay!</p>
          </Alert>
        ) : (
          <ListGroup variant="flush" className="applications-list">
            {filteredApplications.map((application) => (
              <ListGroup.Item
                key={application.id}
                className="border-0 px-0 py-3 hover-effect"
              >
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <h6 className="mb-1 fw-bold">{application.job_post?.title || 'Không có tiêu đề'}</h6>
                    <p className="text-muted small mb-0">
                      <Building className="me-1" size={14} />
                      {application.job_post?.recruiter?.company_name || application.job_post?.company_name || 'Không xác định'}
                    </p>
                  </div>
                  <Badge bg={getStatusVariant(application.status)} className="fw-normal">
                    {getStatusText(application.status)}
                  </Badge>
                </div>

                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted small">
                    <Clock className="me-1" size={14} />
                    Ứng tuyển ngày {formatDate(application.applied_at)}
                  </span>
                  <div>
                    <Button
                      variant="link"
                      size="sm"
                      className="text-primary p-0 me-3"
                      onClick={() => navigate(`/candidate/applications/${application.id}`)}
                    >
                      Xem chi tiết
                    </Button>
                    {application.status !== 'withdrawn' && (
                      <Button
                        variant="link"
                        size="sm"
                        className="text-danger p-0"
                        onClick={() => handleWithdraw(application.id)}
                      >
                        Hủy đơn
                      </Button>
                    )}
                  </div>
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Card.Body>
    </Card>
  );
};

export default RecentApplications;