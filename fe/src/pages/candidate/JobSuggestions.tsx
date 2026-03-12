import React from 'react';
import { Card, Row, Col, Button, Badge, Placeholder } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Briefcase, Building, Clock, Person, CurrencyDollar } from 'react-bootstrap-icons';

interface SuggestedJobsProps {
  suggestedJobs: any[];
  loading: boolean;
  fetchSuggestedJobs: () => void;
  formatSalary: (min: number, max: number, unit: string) => string;
  getCompanyName: (job: any) => string;
  calculateDaysAgo: (date: string) => number;
  getExperienceText: (level?: string) => string;
  getJobTypeText: (type: string) => string;
}

const JobSuggestions: React.FC<SuggestedJobsProps> = ({
  suggestedJobs,
  loading,
  fetchSuggestedJobs,
  formatSalary,
  getCompanyName,
  calculateDaysAgo,
  getExperienceText,
  getJobTypeText,
}) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h5 className="card-title mb-0 fw-bold">
              <Briefcase className="me-2" size={20} />
              Công việc gợi ý
            </h5>
          </div>
          <Row>
            {[1, 2].map(i => (
              <Col md={6} key={i} className="mb-3">
                <Card className="h-100">
                  <Card.Body>
                    <Placeholder as="div" animation="wave">
                      <Placeholder xs={7} className="mb-2" bg="secondary" />
                      <Placeholder xs={4} className="mb-2" bg="secondary" />
                      <Placeholder xs={10} className="mb-2" bg="secondary" />
                      <Placeholder xs={5} bg="secondary" />
                    </Placeholder>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        </Card.Body>
      </Card>
    );
  }

  if (suggestedJobs.length === 0) {
    return (
      <Card className="mb-4 border-0 shadow-sm">
        <Card.Body className="text-center py-5">
          <Briefcase size={48} className="mb-3 text-muted" />
          <h5 className="fw-bold">Chưa có công việc gợi ý</h5>
          <p className="text-muted">Hoàn thiện hồ sơ để nhận gợi ý phù hợp.</p>
          <Button variant="primary" onClick={() => navigate('/candidate/profile/edit')}>
            Hoàn thiện hồ sơ
          </Button>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="mb-4 border-0 shadow-sm">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h5 className="card-title mb-0 fw-bold">
            <Briefcase className="me-2" size={20} />
            Công việc gợi ý
          </h5>
          <div className="d-flex gap-2">
            <Button variant="outline-secondary" size="sm" onClick={fetchSuggestedJobs} disabled={loading}>
              <i className="bi bi-arrow-clockwise me-2"></i>
              Làm mới
            </Button>
            <Button variant="outline-primary" size="sm" onClick={() => navigate('/candidate/jobs')}>
              Xem tất cả
            </Button>
          </div>
        </div>

        <Row>
          {suggestedJobs.map((job: any) => (
            <Col md={6} key={job.id} className="mb-3">
              <Card className="h-100 hover-effect border job-card">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <h6 className="mb-1 fw-bold text-primary">{job.title}</h6>
                      <p className="text-muted small mb-2">
                        <Building className="me-1" size={14} />
                        {getCompanyName(job)} • {job.location}
                      </p>
                    </div>
                    <Badge bg="light" text="dark" className="fw-normal">
                      {getJobTypeText(job.job_type)}
                    </Badge>
                  </div>

                  <div className="mb-3">
                    <Badge bg="info" className="me-2 mb-1">
                      <Person className="me-1" size={12} />
                      {getExperienceText(job.experience_level)}
                    </Badge>
                    <Badge bg="secondary" className="mb-1">
                      <Clock className="me-1" size={12} />
                      Đăng {calculateDaysAgo(job.posted_at || '')} ngày trước
                    </Badge>
                  </div>

                  <p className="small text-muted mb-3" style={{ minHeight: '40px' }}>
                    {job.description?.substring(0, 120) || 'Không có mô tả'}...
                  </p>

                  <div className="d-flex justify-content-between align-items-center mt-auto">
                    <div className="fw-bold text-primary">
                      <CurrencyDollar className="me-1" />
                      {formatSalary(job.salary_min, job.salary_max, job.salary_unit)}
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(`/candidate/jobs/${job.id}`)}
                    >
                      Ứng tuyển ngay
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </Card.Body>
    </Card>
  );
};

export default JobSuggestions;