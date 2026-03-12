import Icon from '@mdi/react';
import { mdiRefresh, mdiChevronRight, mdiFileSearch, mdiAccount, mdiStar, mdiCheckCircle } from '@mdi/js';
import { Link, useNavigate } from 'react-router-dom';
import { useToastContext } from '../../components/contexts/ToastContext';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,

  Placeholder
} from 'react-bootstrap';

interface JobSuggestion {
  id: number;
  title: string;
  company_name?: string;
  location: string;
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  job_type: string;
  experience_level?: string;
  posted_at?: string;
  created_at?: string;
  application_count?: number;
  deadline: string;
  recruiter?: {
    id: string;
    name: string;
    email: string;
    company_name?: string;
  };
}

interface JobSuggestionsSectionProps {
  jobs: JobSuggestion[];
  loading: boolean;
  isSearchMode?: boolean;
  searchQuery?: string;
  refreshJobs: () => void;
  formatSalary: (min: number, max: number, unit: string) => string;
  getCompanyName: (job: JobSuggestion) => string;
  calculateDaysAgo: (dateString: string) => number;
  getExperienceText: (level?: string) => string;
  getJobTypeText: (jobType: string) => string;
}

export default function JobSuggestionsSection({
  jobs,
  loading,
  isSearchMode = false,
  searchQuery = '',
  refreshJobs,
  formatSalary,
  getCompanyName,
  calculateDaysAgo,
  getExperienceText,
  getJobTypeText
}: JobSuggestionsSectionProps) {
  const navigate = useNavigate();
  const toast = useToastContext();

  if (loading) {
    return (
      <Container className="py-4">
        <Row className="mb-4">
          <Col>
            <div className="d-flex justify-content-between align-items-center">
              <Placeholder as="h2" animation="glow">
                <Placeholder xs={6} />
              </Placeholder>
              <Placeholder.Button xs={3} />
            </div>
          </Col>
        </Row>
        <Row>
          {[1, 2, 3, 4, 5].map(i => (
            <Col key={i} md={6} lg={4} className="mb-4">
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <Placeholder as={Card.Title} animation="glow">
                    <Placeholder xs={8} />
                  </Placeholder>
                  <Placeholder as={Card.Text} animation="glow">
                    <Placeholder xs={6} /> <Placeholder xs={4} />
                    <Placeholder xs={5} /> <Placeholder xs={7} />
                    <Placeholder xs={3} /> <Placeholder xs={9} />
                  </Placeholder>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      {/* Section Header */}
      <Row className="mb-4 align-items-center">
        <Col>
          <h2 className="mb-0">
            {isSearchMode ? `Kết quả tìm kiếm cho "${searchQuery}"` : 'Công việc phù hợp với bạn'}
          </h2>
        </Col>
        <Col xs="auto">
          <div className="d-flex align-items-center gap-3">
            {isSearchMode && (
              <span className="text-muted">
                Tìm thấy {jobs.length} công việc
              </span>
            )}
            {!isSearchMode && (
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={refreshJobs}
                disabled={loading}
              >
                <Icon
                  path={mdiRefresh}
                  size={0.7}
                  className={loading ? 'spin' : ''}
                />
                <span className="ms-2">{loading ? 'Đang tải...' : 'Làm mới'}</span>
              </Button>
            )}
            <Link to="/candidate/jobs" className="text-decoration-none">
              <Button variant="link" className="text-primary p-0">
                <span>Xem tất cả việc làm</span>
                <Icon path={mdiChevronRight} size={0.9} className="ms-1" />
              </Button>
            </Link>
          </div>
        </Col>
      </Row>

      {/* Jobs List */}
      {jobs.length > 0 ? (
        <Row>
          {jobs.slice(0, 10).map(job => {
            const daysAgo = calculateDaysAgo(job.posted_at || job.created_at || '');
            const companyName = getCompanyName(job);

            return (
              <Col key={job.id} md={6} lg={4} className="mb-4">
                <Card 
                  className="h-100 shadow-sm hover-shadow cursor-pointer"
                  onClick={() => navigate(`/candidate/jobs/${job.id}`)}
                >
                  <Card.Body className="d-flex flex-column">
                    {/* Header */}
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div style={{ flex: 1 }}>
                        <Card.Title className="h5 mb-1 text-truncate">{job.title}</Card.Title>
                        <Card.Subtitle className="mb-2 text-muted text-truncate">
                          {companyName}
                        </Card.Subtitle>
                      </div>
                      <Badge bg="primary" className="ms-2">
                        {formatSalary(job.salary_min, job.salary_max, job.salary_unit)}
                      </Badge>
                    </div>

                    {/* Job Info */}
                    <div className="mb-3">
                      <div className="d-flex flex-wrap gap-2 mb-2">
                        <Badge bg="light" text="dark" className="d-flex align-items-center">
                          <Icon path={mdiAccount} size={0.7} className="me-1" />
                          {job.location}
                        </Badge>
                        <Badge bg="light" text="dark">
                          {getExperienceText(job.experience_level)}
                        </Badge>
                        <Badge bg="light" text="dark">
                          {getJobTypeText(job.job_type)}
                        </Badge>
                      </div>
                      
                      <div className="d-flex flex-wrap gap-1">
                        <Badge bg="info" className="me-1 mb-1">
                          IT - Phần mềm
                        </Badge>
                        <Badge bg="info" className="me-1 mb-1">
                          Full-time
                        </Badge>
                        {job.application_count && job.application_count > 0 && (
                          <Badge bg="warning" className="me-1 mb-1">
                            +{job.application_count} ứng viên
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-auto d-flex justify-content-between align-items-center">
                      <div>
                        {daysAgo > 0 && (
                          <small className="text-muted">
                            Đăng {daysAgo} ngày trước
                          </small>
                        )}
                      </div>
                      <div className="d-flex gap-2">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            toast.success('Đã lưu công việc');
                          }}
                          className="d-flex align-items-center"
                        >
                          <Icon path={mdiStar} size={0.7} />
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/candidate/jobs/${job.id}/apply`);
                          }}
                          className="d-flex align-items-center"
                        >
                          <Icon path={mdiCheckCircle} size={0.7} className="me-1" />
                          Ứng tuyển
                        </Button>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      ) : (
        /* Empty State */
        <Row>
          <Col>
            <Card className="text-center border-0 shadow-sm">
              <Card.Body className="py-5">
                <div className="mb-4">
                  <Icon path={mdiFileSearch} size={4} className="text-muted" />
                </div>
                <Card.Title className="mb-3">
                  {isSearchMode
                    ? `Không tìm thấy công việc nào cho "${searchQuery}"`
                    : 'Chưa có gợi ý việc làm nào'}
                </Card.Title>
                <Card.Text className="text-muted mb-4">
                  {!isSearchMode && "Cập nhật hồ sơ để nhận gợi ý phù hợp hơn"}
                </Card.Text>
                {!isSearchMode && (
                  <Link to="/candidate/profile/edit">
                    <Button variant="primary">
                      <Icon path={mdiAccount} size={0.8} className="me-2" />
                      Cập nhật hồ sơ
                    </Button>
                  </Link>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <style>
        {`
          .spin {
            animation: spin 1s linear infinite;
          }
          
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          
          .hover-shadow {
            transition: box-shadow 0.2s ease;
          }
          
          .hover-shadow:hover {
            box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
          }
          
          .cursor-pointer {
            cursor: pointer;
          }
          
          .text-truncate {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
        `}
      </style>
    </Container>
  );
}