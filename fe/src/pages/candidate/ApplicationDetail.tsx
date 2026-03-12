import { useState, useEffect, useCallback } from 'react';
import CandidateLayout from '../../layouts/CandidateLayout';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Icon from '@mdi/react';
import {
  mdiArrowLeft,
  mdiBriefcase,
  mdiFileDocument,
  mdiMapMarker,
  mdiCurrencyUsd,
  mdiCalendar,
  mdiCloudDownload,
  mdiAlertCircleOutline,
  mdiEye,
  mdiClock,
  mdiAccount,
  mdiPhone,
  mdiEmail,
  mdiFileOutline,
  mdiRobot
} from '@mdi/js';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  Spinner,
  Alert,
  
  ListGroup,
  Tab,
  Tabs
} from 'react-bootstrap';

// helper for AI badge
const getMatchScoreBadge = (score: number): string => {
  if (score >= 80) return 'success';
  if (score >= 50) return 'warning';
  return 'danger';
};

interface Candidate {
  id: number;
  name: string;
  email: string;
  phone_number?: string;
  address?: string;
}

interface JobPost {
  id: number;
  title: string;
  company_name: string;
  location: string;
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  job_type: string;
  experience_level: string;
  description: string;
  requirements: string;
  posted_at: string;
  deadline: string;
}

interface CvFile {
  id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
}

interface SkillBreakdown {
  matched: string[];
  missing: string[];
  extra: string[];
}

interface AiAnalysis {
  overall_score: number;
  recommendation?: string;
  skills: SkillBreakdown;
  experience_match?: number;
  education_match?: number;
  strengths?: string[];
  weaknesses?: string[];
  analysis?: string;
  explanation?: string;
  match_score?: number;
  summary?: string;
}

interface Application {
  id: number;
  candidate_id: number;
  job_post_id: number;
  cv_file_id?: number;
  cover_letter?: string;
  status: string;
  applied_at: string;
  feedback?: string | null;
  rejection_reason?: string | null;
  candidate?: Candidate;
  job_post?: JobPost;
  cv_file?: CvFile;
  ai_analysis?: AiAnalysis;
}

interface ApplicationApiResponse {
  success?: boolean;
  successful: boolean;
  message: string;
  data: Application;
}

const getStatusVariant = (status: string): string => {
  const statusLower = status.toLowerCase();
  switch (statusLower) {
    case 'pending': return 'warning';
    case 'reviewed': return 'info';
    case 'shortlisted': return 'primary';
    case 'interview': return 'primary';
    case 'offered': return 'warning';
    case 'accepted': return 'success';
    case 'rejected': return 'danger';
    default: return 'secondary';
  }
};

const getStatusText = (status: string) => {
  const statusLower = status.toLowerCase();
  switch (statusLower) {
    case 'pending': return 'Đang chờ xử lý';
    case 'reviewed': return 'Đã được xem';
    case 'shortlisted': return 'Đã duyệt hồ sơ';
    case 'interview': return 'Mời phỏng vấn';
    case 'offered': return 'Đã đề nghị việc làm';
    case 'accepted': return 'Đã chấp nhận';
    case 'rejected': return 'Đã từ chối';
    default: return 'Đang chờ xử lý';
  }
};

const formatDate = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateString;
  }
};

const formatSalary = (min: number, max: number, unit: string) => {
  const formatNumber = (num: number) => num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (min && max) return `${formatNumber(min)} - ${formatNumber(max)} ${unit}`;
  if (min) return `Từ ${formatNumber(min)} ${unit}`;
  if (max) return `Đến ${formatNumber(max)} ${unit}`;
  return 'Thương lượng';
};

const getExperienceText = (level?: string): string => {
  if (!level) return 'Không yêu cầu';
  switch (level.toLowerCase()) {
    case 'intern': return 'Không yêu cầu';
    case 'fresher': return 'Dưới 1 năm';
    case 'junior': return '1 năm';
    case 'middle': return '3 năm';
    case 'senior': return '5 năm';
    default: return 'Không yêu cầu';
  }
};

const getJobTypeText = (jobType: string): string => {
  switch (jobType.toLowerCase()) {
    case 'fulltime': return 'Toàn thời gian';
    case 'parttime': return 'Bán thời gian';
    case 'contract': return 'Hợp đồng';
    case 'internship': return 'Thực tập';
    default: return jobType;
  }
};

const ApplicationTimeline = ({ status }: { status: string }) => {
  const steps = [
    { id: 'pending', label: 'Đã nộp hồ sơ', description: 'Hồ sơ đã được gửi thành công' },
    { id: 'reviewed', label: 'Đã xem hồ sơ', description: 'Nhà tuyển dụng đã xem hồ sơ của bạn' },
    { id: 'shortlisted', label: 'Đã duyệt hồ sơ', description: 'Hồ sơ đạt yêu cầu ban đầu' },
    { id: 'interview', label: 'Mời phỏng vấn', description: 'Bạn được mời tham gia phỏng vấn' },
    { id: 'offered', label: 'Đề nghị việc làm', description: 'Nhà tuyển dụng gửi đề nghị việc làm' },
    { id: 'accepted', label: 'Hoàn tất', description: 'Bạn đã chấp nhận đề nghị' },
  ];

  const statusOrder = ['pending', 'reviewed', 'shortlisted', 'interview', 'offered', 'accepted', 'rejected'];
  const currentIndex = statusOrder.indexOf(status.toLowerCase());
  
  return (
    <div className="application-timeline">
      {steps.map((step, index) => {
        const isActive = index <= currentIndex;
        const isCurrent = statusOrder[index] === status.toLowerCase();
        
        return (
          <div key={step.id} className="timeline-step mb-3">
            <div className="d-flex align-items-center">
              <div className={`rounded-circle d-flex align-items-center justify-content-center ${isActive ? 'bg-primary' : 'bg-light'}`}
                   style={{ width: '40px', height: '40px' }}>
                {isActive ? (
                  <span className={`${isActive ? 'text-white' : 'text-muted'}`}>
                    {index + 1}
                  </span>
                ) : (
                  <span className="text-muted">{index + 1}</span>
                )}
              </div>
              <div className="ms-3">
                <h6 className={`mb-1 ${isActive ? 'text-primary fw-bold' : 'text-muted'}`}>
                  {step.label}
                  {isCurrent && (
                    <Badge bg="primary" className="ms-2">Hiện tại</Badge>
                  )}
                </h6>
                <p className="text-muted small mb-0">{step.description}</p>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div className="timeline-line ms-4" style={{ marginLeft: '20px' }}>
                <div className={`vertical-line ${isActive ? 'bg-primary' : 'bg-light'}`} style={{ height: '30px', width: '2px' }}></div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToastContext();

  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('details');

  const fetchApplicationDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get<ApplicationApiResponse>(`/applications/${id}`);
      if ((response.data.success ?? response.data.successful) && response.data.data) {
        setApplication(response.data.data);
      } else {
        setError(response.data.message || 'Không thể tải chi tiết ứng tuyển.');
        toast.error(response.data.message || 'Không thể tải chi tiết ứng tuyển.');
      }
    } catch (err: unknown) {
      console.error('Error fetching application detail:', err);
      let errorMsg = 'Lỗi kết nối hoặc không thể tải dữ liệu.';
      
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { message?: string }; status?: number }; message?: string };
        errorMsg = axiosError?.response?.data?.message || axiosError?.message || errorMsg;
        
        if (axiosError?.response?.status === 401) {
          navigate('/login');
        } else if (axiosError?.response?.status === 403) {
          // permission denied – send back to list but keep user logged in
          navigate('/candidate/applications');
        } else if (axiosError?.response?.status === 404) {
          navigate('/candidate/applications');
        }
      } else if (err instanceof Error) {
        errorMsg = err.message;
      }
      
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [id, toast, navigate]);

  useEffect(() => {
    fetchApplicationDetail();
  }, [fetchApplicationDetail]);

  if (loading) {
    return (
      <CandidateLayout  userName="Ứng viên" handleLogout={() => {}}>
        <Container className="py-4">
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <h5 className="mt-3">Đang tải chi tiết ứng tuyển...</h5>
          </div>
        </Container>
      </CandidateLayout>
    );
  }

  if (error) {
    return (
      <CandidateLayout userName="Ứng viên" handleLogout={() => {}}>
        <Container className="py-4">
          <Alert variant="danger">
            <Alert.Heading>Đã xảy ra lỗi</Alert.Heading>
            <p>{error}</p>
            <hr />
            <div className="d-flex justify-content-end">
              <Button variant="outline-danger" onClick={() => navigate('/candidate/applications')}>
                Quay lại danh sách ứng tuyển
              </Button>
            </div>
          </Alert>
        </Container>
      </CandidateLayout>
    );
  }

  if (!application) {
    return (
      <CandidateLayout userName="Ứng viên" handleLogout={() => {}}>
        <Container className="py-4">
          <Card className="text-center border-0 shadow-sm">
            <Card.Body className="py-5">
              <Icon path={mdiFileDocument} size={3} className="text-muted mb-3" />
              <Card.Title className="mb-3">Không tìm thấy chi tiết ứng tuyển</Card.Title>
              <Card.Text className="text-muted mb-4">
                Ứng tuyển bạn đang tìm kiếm không tồn tại hoặc đã bị xóa.
              </Card.Text>
              <Button variant="primary" onClick={() => navigate('/candidate/applications')}>
                <Icon path={mdiArrowLeft} size={0.8} className="me-2" />
                Quay lại danh sách ứng tuyển
              </Button>
            </Card.Body>
          </Card>
        </Container>
      </CandidateLayout>
    );
  }

  return (
    <CandidateLayout userName="Ứng viên" handleLogout={() => {}}>
      <Container fluid className="py-4">
        {/* Header */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <Row className="align-items-center">
              <Col md={8}>
                <div className="d-flex align-items-center">
                  <Button 
                    variant="outline-secondary" 
                    onClick={() => navigate('/candidate/applications')}
                    className="me-3"
                  >
                    <Icon path={mdiArrowLeft} size={0.8} className="me-1" />
                    Quay lại
                  </Button>
                  <div>
                    <h1 className="h3 mb-1 fw-bold">Chi tiết ứng tuyển</h1>
                    <p className="text-muted mb-0">
                      {application.job_post?.title || 'Không xác định'}
                    </p>
                  </div>
                </div>
              </Col>
              <Col md={4} className="text-end">
                <Badge bg={getStatusVariant(application.status)} className="px-3 py-2 fs-6">
                  {getStatusText(application.status)}
                </Badge>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        <Row>
          <Col lg={8}>
            <Tabs
              activeKey={activeTab}
              onSelect={(k) => setActiveTab(k || 'details')}
              className="mb-3"
            >
              <Tab eventKey="details" title="Thông tin chi tiết">
                <Card className="border-0 shadow-sm h-100">
                  <Card.Body>
                    <h5 className="fw-bold mb-4 border-bottom pb-3">
                      <Icon path={mdiBriefcase} size={0.9} className="me-2" />
                      Thông tin việc làm
                    </h5>
                    
                    <Row className="mb-4">
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiBriefcase} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Tiêu đề:</strong>
                          <span>{application.job_post?.title || 'Không xác định'}</span>
                        </div>
                      </Col>
                      
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiAccount} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Công ty:</strong>
                          <span>{application.job_post?.company_name || 'Không xác định'}</span>
                        </div>
                      </Col>
                      
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiMapMarker} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Địa điểm:</strong>
                          <span>{application.job_post?.location || 'Không xác định'}</span>
                        </div>
                      </Col>
                      
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiCurrencyUsd} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Mức lương:</strong>
                          <span>
                            {application.job_post ? 
                              formatSalary(application.job_post.salary_min, application.job_post.salary_max, application.job_post.salary_unit) 
                              : 'Thương lượng'}
                          </span>
                        </div>
                      </Col>
                      
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiBriefcase} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Loại hình:</strong>
                          <span>{application.job_post ? getJobTypeText(application.job_post.job_type) : 'Không xác định'}</span>
                        </div>
                      </Col>
                      
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiAccount} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Kinh nghiệm:</strong>
                          <span>{application.job_post ? getExperienceText(application.job_post.experience_level) : 'Không xác định'}</span>
                        </div>
                      </Col>
                      
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiCalendar} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Ngày ứng tuyển:</strong>
                          <span>{formatDate(application.applied_at)}</span>
                        </div>
                      </Col>
                      
                      <Col md={6} className="mb-3">
                        <div className="d-flex align-items-center mb-2">
                          <Icon path={mdiCalendar} size={0.8} className="text-primary me-2" />
                          <strong className="me-2">Hạn chót:</strong>
                          <span>{application.job_post ? formatDate(application.job_post.deadline) : 'Không xác định'}</span>
                        </div>
                      </Col>
                    </Row>

                    {application.job_post?.description && (
                      <>
                        <h6 className="fw-bold mt-4 mb-3">Mô tả công việc</h6>
                        <div className="border rounded p-3 bg-light mb-4">
                          {application.job_post.description}
                        </div>
                      </>
                    )}

                    {application.ai_analysis && (
                      <>
                        <h6 className="fw-bold mt-4 mb-3">
                          <Icon path={mdiRobot} size={0.9} className="me-2" />
                          Phân tích AI
                        </h6>
                        <div className="border rounded p-3 mb-4">
                          <p>
                            <strong>Điểm tổng:</strong>{' '}
                            {(application.ai_analysis.overall_score ?? application.ai_analysis.match_score) || 0}%
                            <Badge bg={getMatchScoreBadge((application.ai_analysis.overall_score ?? application.ai_analysis.match_score) || 0)} className="ms-2">
                              {(application.ai_analysis.overall_score ?? application.ai_analysis.match_score) || 0}%
                            </Badge>
                          </p>
                          {application.ai_analysis.recommendation && (
                            <p><strong>Đề xuất:</strong> {application.ai_analysis.recommendation}</p>
                          )}
                          <p><strong>Kỹ năng phù hợp:</strong> {(application.ai_analysis.skills?.matched || []).join(', ') || '—'}</p>
                          <p><strong>Kỹ năng thiếu:</strong> {(application.ai_analysis.skills?.missing || []).join(', ') || '—'}</p>
                          {application.ai_analysis.analysis && (
                            <p><strong>Phân tích:</strong> {application.ai_analysis.analysis}</p>
                          )}
                          {application.ai_analysis.strengths && application.ai_analysis.strengths.length > 0 && (
                            <p><strong>Ưu điểm:</strong> {application.ai_analysis.strengths.join(', ')}</p>
                          )}
                          {application.ai_analysis.weaknesses && application.ai_analysis.weaknesses.length > 0 && (
                            <p><strong>Hạn chế:</strong> {application.ai_analysis.weaknesses.join(', ')}</p>
                          )}
                        </div>
                      </>
                    )}

                    {application.cover_letter && (
                      <>
                        <h6 className="fw-bold mt-4 mb-3">Thư xin việc của bạn</h6>
                        <div className="border rounded p-3 bg-light">
                          {application.cover_letter}
                        </div>
                      </>
                    )}

                    {application.job_post?.id && (
                      <div className="text-center mt-4">
                        <Link to={`/candidate/jobs/${application.job_post.id}`}>
                          <Button variant="outline-primary">
                            <Icon path={mdiEye} size={0.7} className="me-2" />
                            Xem chi tiết tin tuyển dụng
                          </Button>
                        </Link>
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </Tab>
              
              <Tab eventKey="timeline" title="Tiến trình">
                <Card className="border-0 shadow-sm h-100">
                  <Card.Body>
                    <h5 className="fw-bold mb-4 border-bottom pb-3">
                      <Icon path={mdiClock} size={0.9} className="me-2" />
                      Tiến trình ứng tuyển
                    </h5>
                    <ApplicationTimeline status={application.status} />
                    
                    {(application.feedback || application.rejection_reason) && (
                      <div className="mt-4">
                        <h6 className="fw-bold mb-3">Phản hồi từ nhà tuyển dụng</h6>
                        {application.feedback && (
                          <Alert variant="info">
                            <Alert.Heading>Nhận xét:</Alert.Heading>
                            <p className="mb-0">{application.feedback}</p>
                          </Alert>
                        )}
                        {application.rejection_reason && application.status === 'rejected' && (
                          <Alert variant="danger">
                            <Alert.Heading>Lý do từ chối:</Alert.Heading>
                            <p className="mb-0">{application.rejection_reason}</p>
                          </Alert>
                        )}
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </Tab>
            </Tabs>
          </Col>

          <Col lg={4}>
            <Card className="border-0 shadow-sm mb-4">
              <Card.Body>
                <h5 className="fw-bold mb-4 border-bottom pb-3">
                  <Icon path={mdiAlertCircleOutline} size={0.9} className="me-2" />
                  Tóm tắt
                </h5>
                
                <ListGroup variant="flush">
                  <ListGroup.Item className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold">Trạng thái</span>
                    <Badge bg={getStatusVariant(application.status)}>
                      {getStatusText(application.status)}
                    </Badge>
                  </ListGroup.Item>
                  
                  <ListGroup.Item className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold">Ngày ứng tuyển</span>
                    <span>{formatDate(application.applied_at)}</span>
                  </ListGroup.Item>
                  
                  <ListGroup.Item className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold">Mã ứng tuyển</span>
                    <Badge bg="secondary">#{application.id}</Badge>
                  </ListGroup.Item>
                  
                  {application.cv_file && (
                    <ListGroup.Item>
                      <div className="mb-2">
                        <strong>CV đã nộp:</strong>
                      </div>
                      <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center">
                          <Icon path={mdiFileOutline} size={0.8} className="text-primary me-2" />
                          <span>{application.cv_file.file_name}</span>
                        </div>
                        <a 
                          href={`${import.meta.env.VITE_API_BASE_URL.replace(/\/api$/, '')}/storage/${application.cv_file.file_path}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline-primary" size="sm">
                            <Icon path={mdiCloudDownload} size={0.7} className="me-1" />
                            Tải
                          </Button>
                        </a>
                      </div>
                      <small className="text-muted">
                        {(application.cv_file.file_size / 1024).toFixed(2)} KB
                      </small>
                    </ListGroup.Item>
                  )}
                </ListGroup>
              </Card.Body>
            </Card>

            <Card className="border-0 shadow-sm">
              <Card.Body>
                <h5 className="fw-bold mb-4 border-bottom pb-3">
                  <Icon path={mdiAccount} size={0.9} className="me-2" />
                  Thông tin của bạn
                </h5>
                
                <ListGroup variant="flush">
                  <ListGroup.Item className="d-flex align-items-center">
                    <Icon path={mdiAccount} size={0.8} className="text-primary me-3" />
                    <div>
                      <div className="fw-semibold">{application.candidate?.name || 'Chưa cập nhật'}</div>
                      <small className="text-muted">Họ và tên</small>
                    </div>
                  </ListGroup.Item>
                  
                  <ListGroup.Item className="d-flex align-items-center">
                    <Icon path={mdiEmail} size={0.8} className="text-primary me-3" />
                    <div>
                      <div className="fw-semibold">{application.candidate?.email || 'Chưa cập nhật'}</div>
                      <small className="text-muted">Email</small>
                    </div>
                  </ListGroup.Item>
                  
                  {application.candidate?.phone_number && (
                    <ListGroup.Item className="d-flex align-items-center">
                      <Icon path={mdiPhone} size={0.8} className="text-primary me-3" />
                      <div>
                        <div className="fw-semibold">{application.candidate.phone_number}</div>
                        <small className="text-muted">Số điện thoại</small>
                      </div>
                    </ListGroup.Item>
                  )}
                  
                  {application.candidate?.address && (
                    <ListGroup.Item className="d-flex align-items-center">
                      <Icon path={mdiMapMarker} size={0.8} className="text-primary me-3" />
                      <div>
                        <div className="fw-semibold">{application.candidate.address}</div>
                        <small className="text-muted">Địa chỉ</small>
                      </div>
                    </ListGroup.Item>
                  )}
                </ListGroup>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </CandidateLayout>
  );
}