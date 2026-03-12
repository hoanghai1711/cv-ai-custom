/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import RecruitmentLayout from '../../layouts/RecruitmentLayout';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  Spinner,
  Alert,
  Modal,
  Form
} from 'react-bootstrap';
import Icon from '@mdi/react';
import {
  mdiArrowLeft,
  mdiAccount,
  mdiBriefcase,
  mdiFileDocument,
  mdiMapMarker,
  mdiCurrencyUsd,
  mdiCalendar,
  mdiCheckCircleOutline,
  mdiCloseCircleOutline,
  mdiProgressCheck,
  mdiEye,
  mdiCloudDownload,
  mdiEmail,
  mdiPhone,
  mdiMapMarkerOutline,
  mdiRefresh
} from '@mdi/js';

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
  // legacy fields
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
  candidate?: Candidate;
  job_post?: JobPost;
  cv_file?: CvFile;
  ai_analysis?: AiAnalysis;
}

const ApplicationDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToastContext();

  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  const getStatusBadge = (status: string) => {
    const statusLower = status.toLowerCase();
    let variant = 'secondary';
    let text = status;

    switch (statusLower) {
      case 'pending':
        variant = 'warning';
        text = 'Chờ xử lý';
        break;
      case 'reviewed':
        variant = 'info';
        text = 'Đã xem xét';
        break;
      case 'shortlisted':
        variant = 'primary';
        text = 'Đã duyệt';
        break;
      case 'interview':
        variant = 'secondary';
        text = 'Phỏng vấn';
        break;
      case 'offered':
        variant = 'success';
        text = 'Đã đề nghị';
        break;
      case 'accepted':
        variant = 'success';
        text = 'Đã chấp nhận';
        break;
      case 'rejected':
        variant = 'danger';
        text = 'Từ chối';
        break;
    }

    return <Badge bg={variant}>{text}</Badge>;
  };

  const getMatchScoreBadge = (score: number): string => {
    if (score >= 80) return 'success';
    if (score >= 50) return 'warning';
    return 'danger';
  };

  const handleReanalyze = async (appId: number) => {
    try {
      const resp = await api.post(`/recruiter/applications/${appId}/analyze`);
      if (resp.data.success ?? resp.data.successful) {
        toast.success('Đã chạy lại phân tích AI');
        fetchApplicationDetail();
      }
    } catch (err: any) {
      console.error('reanalyze error', err);
      toast.error('Không thể phân tích lại, thử lại sau');
    }
  };
  const handleDownloadAnalysis = (appId: number) => {
    // simply trigger download of JSON
    window.open(`${process.env.REACT_APP_API_BASE}/recruiter/applications/${appId}/analysis`, '_blank');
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
    if (!min && !max) return 'Thương lượng';
    
    const formatNumber = (num: number) => {
      return num.toLocaleString('vi-VN');
    };

    if (min && max) {
      return `${formatNumber(min)} - ${formatNumber(max)} ${unit}`;
    } else if (min) {
      return `Từ ${formatNumber(min)} ${unit}`;
    } else if (max) {
      return `Đến ${formatNumber(max)} ${unit}`;
    }
    
    return 'Thương lượng';
  };

  const getExperienceText = (level?: string): string => {
    if (!level) return 'Không yêu cầu';
    const levelLower = level.toLowerCase();
    
    switch (levelLower) {
      case 'intern': return 'Thực tập sinh';
      case 'fresher': return 'Mới tốt nghiệp';
      case 'junior': return 'Junior (1-3 năm)';
      case 'middle': return 'Middle (3-5 năm)';
      case 'senior': return 'Senior (5+ năm)';
      case 'manager': return 'Quản lý';
      case 'director': return 'Giám đốc';
      default: return level;
    }
  };

  const getJobTypeText = (jobType: string): string => {
    const typeLower = jobType.toLowerCase();
    
    switch (typeLower) {
      case 'fulltime': return 'Toàn thời gian';
      case 'parttime': return 'Bán thời gian';
      case 'contract': return 'Hợp đồng';
      case 'internship': return 'Thực tập';
      case 'remote': return 'Làm việc từ xa';
      default: return jobType;
    }
  };

  const fetchApplicationDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/recruiter/applications/${id}`);
      if ((response.data.success ?? response.data.successful) && response.data.data) {
        setApplication(response.data.data);
      } else {
        setError(response.data.message || 'Không thể tải chi tiết ứng tuyển');
        toast.error(response.data.message || 'Không thể tải chi tiết ứng tuyển');
      }
    } catch (err: any) {
      console.error('Error fetching application detail:', err);
      setError('Lỗi kết nối hoặc không thể tải dữ liệu');
      toast.error('Lỗi kết nối hoặc không thể tải dữ liệu');
      
      if (err.response?.status === 401 || err.response?.status === 403) {
        navigate('/login');
      } else if (err.response?.status === 404) {
        navigate('/recruitment/applications');
      }
    } finally {
      setLoading(false);
    }
  }, [id, toast, navigate]);

  useEffect(() => {
    fetchApplicationDetail();
  }, [fetchApplicationDetail]);

  const handleStatusUpdate = async (newStatus: string) => {
    if (!application || isUpdatingStatus) return;

    // For rejection, show feedback modal
    if (newStatus === 'rejected') {
      setSelectedStatus(newStatus);
      setShowFeedbackModal(true);
      return;
    }

    setIsUpdatingStatus(true);
    try {
      const response = await api.put(`/recruiter/applications/${application.id}/status`, {
        status: newStatus,
      });

      if (response.data.successful) {
        toast.success(`Cập nhật trạng thái thành công!`);
        setApplication(prev => prev ? { ...prev, status: newStatus } : null);
      } else {
        toast.error(response.data.message || 'Cập nhật trạng thái thất bại');
      }
    } catch (err: any) {
      console.error('Error updating application status:', err);
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật trạng thái');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!application || !selectedStatus) return;

    setIsUpdatingStatus(true);
    try {
      const response = await api.put(`/recruiter/applications/${application.id}/status`, {
        status: selectedStatus,
        feedback: feedback.trim()
      });

      if (response.data.successful) {
        toast.success('Đã từ chối ứng viên');
        setApplication(prev => prev ? { ...prev, status: selectedStatus } : null);
        setShowFeedbackModal(false);
        setFeedback('');
        setSelectedStatus('');
      } else {
        toast.error(response.data.message || 'Cập nhật thất bại');
      }
    } catch (err: any) {
      console.error('Error updating application status:', err);
      toast.error(err.response?.data?.message || 'Lỗi khi cập nhật trạng thái');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleViewCv = async () => {
    if (!application?.cv_file) {
      toast.info('Không tìm thấy CV.');
      return;
    }
    try {
      const response = await api.get(`/recruiter/applications/${application.id}/cv`, {
        responseType: 'blob'
      });
      const fileUrl = window.URL.createObjectURL(response.data);
      window.open(fileUrl, '_blank');
      // note: we do not revoke immediately so browser can load it
    } catch (err: any) {
      console.error('Error fetching CV for view:', err);
      toast.error(err.response?.data?.message || 'Không thể tải CV');
    }
  };

  const handleDownloadCv = async () => {
    if (!application?.cv_file) return;
    try {
      const response = await api.get(`/recruiter/applications/${application.id}/cv`, {
        responseType: 'blob'
      });
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = application.cv_file.file_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Error downloading CV:', err);
      toast.error(err.response?.data?.message || 'Không thể tải CV');
    }
  };

  const getUserName = (): string => {
    try {
      const user = localStorage.getItem('user');
      if (user) {
        const parsedUser = JSON.parse(user);
        return parsedUser.name || 'Nhà Tuyển Dụng';
      }
    } catch (error) {
      console.error('Error parsing user from localStorage:', error);
    }
    return 'Nhà Tuyển Dụng';
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    toast.success('Đăng xuất thành công');
    setTimeout(() => {
      window.location.href = '/login';
    }, 1000);
  };

  if (loading) {
    return (
      <RecruitmentLayout 
   
        userName={getUserName()} 
        handleLogout={handleLogout}
        showWelcomeSection={false}
        showSearchBar={false}
        showStatsSection={false}
        showQuickActions={false}
      >
        <Container className="py-5">
          <div className="text-center">
            <Spinner animation="border" variant="primary" />
            <p className="mt-3">Đang tải chi tiết ứng tuyển...</p>
          </div>
        </Container>
      </RecruitmentLayout>
    );
  }

  if (error) {
    return (
      <RecruitmentLayout 
       
        userName={getUserName()} 
        handleLogout={handleLogout}
        
        showSearchBar={false}
        showStatsSection={false}
        showQuickActions={false}
      >
        <Container className="py-5">
          <Alert variant="danger" className="text-center">
            <Icon path={mdiFileDocument} size={2} className="mb-3" />
            <h4>Không thể tải dữ liệu</h4>
            <p>{error}</p>
            <Button variant="primary" onClick={() => navigate('/recruitment/applications')}>
              Quay lại danh sách
            </Button>
          </Alert>
        </Container>
      </RecruitmentLayout>
    );
  }

  if (!application) {
    return (
      <RecruitmentLayout 
        
        userName={getUserName()} 
        handleLogout={handleLogout}
        showWelcomeSection={false}
        showSearchBar={false}
        showStatsSection={false}
        showQuickActions={false}
      >
        <Container className="py-5">
          <Alert variant="warning" className="text-center">
            <Icon path={mdiFileDocument} size={2} className="mb-3" />
            <h4>Không tìm thấy chi tiết ứng tuyển</h4>
            <p>Ứng tuyển này có thể đã bị xóa hoặc không tồn tại</p>
            <Button variant="primary" onClick={() => navigate('/recruitment/applications')}>
              <Icon path={mdiArrowLeft} size={0.8} className="me-2" />
              Quay lại danh sách
            </Button>
          </Alert>
        </Container>
      </RecruitmentLayout>
    );
  }

  return (
    <RecruitmentLayout 
      
      userName={getUserName()} 
      handleLogout={handleLogout}
      showWelcomeSection={false}
      showSearchBar={false}
      showStatsSection={false}
      showQuickActions={false}
    >
      <Container fluid className="py-4">
        {/* Header */}
        <Row className="mb-4 align-items-center">
          <Col>
            <Button
              variant="link"
              onClick={() => navigate('/recruitment/applications')}
              className="text-decoration-none ps-0 mb-3"
            >
              <Icon path={mdiArrowLeft} size={0.8} className="me-2" />
              Quay lại danh sách ứng tuyển
            </Button>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h2 className="h4 mb-1">
                  Chi tiết ứng tuyển: {application.candidate?.name || application.candidate?.email || 'Ứng viên'}
                </h2>
                <p className="text-muted mb-0">Vị trí: {application.job_post?.title || 'Không xác định'}</p>
              </div>
              <div>
                {getStatusBadge(application.status)}
                <div className="text-muted small mt-1">
                  Ứng tuyển ngày: {formatDate(application.applied_at)}
                </div>
              </div>
            </div>
          </Col>
        </Row>

        <Row className="g-4">
          {/* Candidate Information */}
          <Col md={6}>
            <Card className="shadow-sm h-100">
              <Card.Header className="bg-primary bg-opacity-10 border-bottom-0">
                <Card.Title className="h5 mb-0 d-flex align-items-center">
                  <Icon path={mdiAccount} size={0.9} className="me-2 text-primary" />
                  Thông tin ứng viên
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <div className="mb-4">
                  <h6 className="text-muted mb-3">Thông tin cá nhân</h6>
                  <div className="mb-2">
                    <strong>Tên:</strong>
                    <div className="mt-1">{application.candidate?.name || 'Không xác định'}</div>
                  </div>
                  <div className="mb-2">
                    <strong>Email:</strong>
                    <div className="mt-1">
                      <a href={`mailto:${application.candidate?.email}`} className="text-decoration-none">
                        <Icon path={mdiEmail} size={0.7} className="me-2" />
                        {application.candidate?.email || 'Không có'}
                      </a>
                    </div>
                  </div>
                  {application.candidate?.phone_number && (
                    <div className="mb-2">
                      <strong>Điện thoại:</strong>
                      <div className="mt-1">
                        <a href={`tel:${application.candidate.phone_number}`} className="text-decoration-none">
                          <Icon path={mdiPhone} size={0.7} className="me-2" />
                          {application.candidate.phone_number}
                        </a>
                      </div>
                    </div>
                  )}
                  {application.candidate?.address && (
                    <div className="mb-2">
                      <strong>Địa chỉ:</strong>
                      <div className="mt-1">
                        <Icon path={mdiMapMarkerOutline} size={0.7} className="me-2" />
                        {application.candidate.address}
                      </div>
                    </div>
                  )}
                </div>

                {application.cover_letter && (
                  <>
                    <h6 className="text-muted mb-3">Thư xin việc</h6>
                    <div className="border rounded p-3 bg-light">
                      <p className="mb-0">{application.cover_letter}</p>
                    </div>
                  </>
                )}

                {application.ai_analysis && (
                  <>
                    <h6 className="text-muted mb-3 mt-4">Phân tích AI</h6>
                    <div className="border rounded p-3 bg-light">
                      <p className="mb-1">
                        <strong>Điểm tổng:</strong> {application.ai_analysis.overall_score ?? application.ai_analysis.match_score}%
                        <Badge bg={getMatchScoreBadge(application.ai_analysis.overall_score ?? application.ai_analysis.match_score)} className="ms-2">
                          {application.ai_analysis.overall_score ?? application.ai_analysis.match_score}%
                        </Badge>
                      </p>
                      {application.ai_analysis.recommendation && (
                        <p className="mb-1"><em>{application.ai_analysis.recommendation}</em></p>
                      )}
                      <p className="mb-1">
                        <strong>Kỹ năng đúng:</strong> {(application.ai_analysis.skills?.matched || []).join(', ') || '—'}
                      </p>
                      <p className="mb-1">
                        <strong>Kỹ năng thiếu:</strong> {(application.ai_analysis.skills?.missing || []).join(', ') || '—'}
                      </p>
                      <p className="mb-0">
                        <strong>Phân tích:</strong> {application.ai_analysis.analysis || application.ai_analysis.summary}
                      </p>
                      <div className="mt-2">
                        <Button
                          variant="outline-secondary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleReanalyze(application.id)}
                        >
                          <Icon path={mdiRefresh} size={0.7} className="me-1" />
                          Phân tích lại
                        </Button>
                        <Button
                          variant="outline-info"
                          size="sm"
                          onClick={() => handleDownloadAnalysis(application.id)}
                        >
                          <Icon path={mdiCloudDownload} size={0.7} className="me-1" />
                          Tải báo cáo
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </Card.Body>
            </Card>
          </Col>

          {/* Job Information */}
          <Col md={6}>
            <Card className="shadow-sm h-100">
              <Card.Header className="bg-info bg-opacity-10 border-bottom-0">
                <Card.Title className="h5 mb-0 d-flex align-items-center">
                  <Icon path={mdiBriefcase} size={0.9} className="me-2 text-info" />
                  Thông tin việc làm
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <div className="mb-4">
                  <h6 className="text-muted mb-3">Chi tiết công việc</h6>
                  <div className="mb-2">
                    <strong>Tiêu đề:</strong>
                    <div className="mt-1">{application.job_post?.title || 'Không xác định'}</div>
                  </div>
                  <div className="mb-2">
                    <strong>Công ty:</strong>
                    <div className="mt-1">{application.job_post?.company_name || 'Không xác định'}</div>
                  </div>
                  <div className="mb-2">
                    <strong>Địa điểm:</strong>
                    <div className="mt-1">
                      <Icon path={mdiMapMarker} size={0.7} className="me-2" />
                      {application.job_post?.location || 'Không xác định'}
                    </div>
                  </div>
                  <div className="mb-2">
                    <strong>Mức lương:</strong>
                    <div className="mt-1">
                      <Icon path={mdiCurrencyUsd} size={0.7} className="me-2" />
                      {application.job_post ? formatSalary(application.job_post.salary_min, application.job_post.salary_max, application.job_post.salary_unit) : 'Thương lượng'}
                    </div>
                  </div>
                  <div className="mb-2">
                    <strong>Loại hình:</strong>
                    <div className="mt-1">{application.job_post ? getJobTypeText(application.job_post.job_type) : 'Không xác định'}</div>
                  </div>
                  <div className="mb-2">
                    <strong>Kinh nghiệm:</strong>
                    <div className="mt-1">{application.job_post ? getExperienceText(application.job_post.experience_level) : 'Không xác định'}</div>
                  </div>
                  <div className="mb-2">
                    <strong>Hạn chót:</strong>
                    <div className="mt-1">
                      <Icon path={mdiCalendar} size={0.7} className="me-2" />
                      {application.job_post ? formatDate(application.job_post.deadline) : 'Không xác định'}
                    </div>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>

          {/* CV and Actions */}
          <Col xs={12}>
            <Card className="shadow-sm">
              <Card.Header className="bg-warning bg-opacity-10 border-bottom-0">
                <Card.Title className="h5 mb-0 d-flex align-items-center">
                  <Icon path={mdiFileDocument} size={0.9} className="me-2 text-warning" />
                  Hồ sơ và Thao tác
                </Card.Title>
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md={6}>
                    <div className="mb-4">
                      <h6 className="text-muted mb-3">Hồ sơ ứng viên</h6>
                      {application.cv_file ? (
                        <>
                          <div className="mb-3">
                            <strong>File CV:</strong>
                            <div className="mt-1 d-flex align-items-center">
                              <Icon path={mdiFileDocument} size={0.8} className="me-2 text-primary" />
                              <span>{application.cv_file.file_name}</span>
                            </div>
                            <div className="text-muted small">
                              {Math.round(application.cv_file.file_size / 1024)} KB • {application.cv_file.file_type}
                            </div>
                          </div>
                          <div className="d-flex gap-2">
                            <Button
                              variant="outline-primary"
                              onClick={handleViewCv}
                              className="d-flex align-items-center"
                            >
                              <Icon path={mdiEye} size={0.7} className="me-2" />
                              Xem CV
                            </Button>
                            <Button
                              variant="outline-success"
                              onClick={handleDownloadCv}
                              className="d-flex align-items-center"
                            >
                              <Icon path={mdiCloudDownload} size={0.7} className="me-2" />
                              Tải xuống
                            </Button>
                          </div>
                        </>
                      ) : (
                        <Alert variant="info">
                          Ứng viên chưa tải lên CV
                        </Alert>
                      )}
                    </div>
                  </Col>
                  
                  <Col md={6}>
                    <div>
                      <h6 className="text-muted mb-3">Thao tác ứng tuyển</h6>
                      <div className="d-flex flex-wrap gap-2">
                        <Button
                          variant="outline-primary"
                          onClick={() => handleStatusUpdate('reviewed')}
                          disabled={application.status === 'reviewed' || isUpdatingStatus}
                          className="d-flex align-items-center"
                        >
                          <Icon path={mdiCheckCircleOutline} size={0.7} className="me-2" />
                          Duyệt CV
                        </Button>
                        <Button
                          variant="outline-info"
                          onClick={() => handleStatusUpdate('interview')}
                          disabled={application.status === 'interview' || isUpdatingStatus}
                          className="d-flex align-items-center"
                        >
                          <Icon path={mdiProgressCheck} size={0.7} className="me-2" />
                          Đặt lịch PV
                        </Button>
                        <Button
                          variant="outline-success"
                          onClick={() => handleStatusUpdate('accepted')}
                          disabled={application.status === 'accepted' || isUpdatingStatus}
                          className="d-flex align-items-center"
                        >
                          <Icon path={mdiCheckCircleOutline} size={0.7} className="me-2" />
                          Chấp nhận
                        </Button>
                        <Button
                          variant="outline-danger"
                          onClick={() => handleStatusUpdate('rejected')}
                          disabled={application.status === 'rejected' || isUpdatingStatus}
                          className="d-flex align-items-center"
                        >
                          <Icon path={mdiCloseCircleOutline} size={0.7} className="me-2" />
                          Từ chối
                        </Button>
                      </div>
                      {isUpdatingStatus && (
                        <div className="mt-3">
                          <Spinner animation="border" size="sm" className="me-2" />
                          <span>Đang cập nhật trạng thái...</span>
                        </div>
                      )}
                    </div>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>

          {/* Job Description and Requirements */}
          {application.job_post?.description && (
            <Col xs={12}>
              <Card className="shadow-sm">
                <Card.Header className="bg-light border-bottom-0">
                  <Card.Title className="h5 mb-0">Mô tả công việc</Card.Title>
                </Card.Header>
                <Card.Body>
                  <div className="ql-editor" dangerouslySetInnerHTML={{ __html: application.job_post.description }} />
                </Card.Body>
              </Card>
            </Col>
          )}

          {application.job_post?.requirements && (
            <Col xs={12}>
              <Card className="shadow-sm">
                <Card.Header className="bg-light border-bottom-0">
                  <Card.Title className="h5 mb-0">Yêu cầu công việc</Card.Title>
                </Card.Header>
                <Card.Body>
                  <div className="ql-editor" dangerouslySetInnerHTML={{ __html: application.job_post.requirements }} />
                </Card.Body>
              </Card>
            </Col>
          )}
        </Row>
      </Container>

      {/* Feedback Modal for Rejection */}
      <Modal show={showFeedbackModal} onHide={() => setShowFeedbackModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="d-flex align-items-center">
            <Icon path={mdiCloseCircleOutline} size={0.9} className="me-2 text-danger" />
            Lý do từ chối
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Nhập lý do từ chối (không bắt buộc)</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Ghi chú hoặc lý do từ chối ứng viên..."
              />
              <Form.Text className="text-muted">
                Phản hồi này sẽ được gửi cho ứng viên
              </Form.Text>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowFeedbackModal(false)}>
            Hủy
          </Button>
          <Button variant="danger" onClick={handleSubmitFeedback} disabled={isUpdatingStatus}>
            {isUpdatingStatus ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Đang xử lý...
              </>
            ) : (
              'Xác nhận từ chối'
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      <style>
        {`
          .ql-editor {
            font-size: 14px;
            line-height: 1.6;
          }
          
          .ql-editor p {
            margin-bottom: 1rem;
          }
          
          .ql-editor ul, .ql-editor ol {
            padding-left: 1.5rem;
            margin-bottom: 1rem;
          }
        `}
      </style>
    </RecruitmentLayout>
  );
};

export default ApplicationDetail;