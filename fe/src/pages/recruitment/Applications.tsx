/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import RecruitmentLayout from '../../layouts/RecruitmentLayout';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Table,
  Form,
  InputGroup,
  Badge,
  Spinner,
  Pagination,
  Alert,
  OverlayTrigger,
  Tooltip
} from 'react-bootstrap';
import Icon from '@mdi/react';
import {
  mdiAccount,
  mdiBriefcase,
  mdiFileDocument,
  mdiEye,
  mdiRefresh,
  mdiMagnify,
  mdiCalendar,
  mdiRobot,
  mdiSortAscending,
  mdiSortDescending
} from '@mdi/js';

// Define the AI analysis structure (new ATS-style response)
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
  // legacy fields in case older backend responses still send them
  match_score?: number;
  summary?: string;
}

// Extend the Application interface
interface Application {
  id: number;
  candidate_id: number;
  job_post_id: number;
  status: string;
  applied_at: string;
  candidate?: {
    id: number;
    name: string;
    email: string;
  };
  job_post?: {
    id: number;
    title: string;
    company_name: string;
  };
  ai_analysis?: AiAnalysis; // added AI analysis
}

const Applications: React.FC = () => {
  const toast = useToastContext();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [threshold, setThreshold] = useState<number | ''>(''); // % filter
  
  // Sorting state
  const [sortBy, setSortBy] = useState<'match_score' | 'applied_at'>('applied_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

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
    window.location.href = '/login';
  };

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

  // Helper for match score badge color
  const getMatchScoreBadge = (score: number): string => {
    if (score >= 80) return 'success';
    if (score >= 50) return 'warning';
    return 'danger';
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const fetchApplications = useCallback(async (page: number = 1) => {
    // when threshold or other filters change we may need to repeat
  
    setLoading(true);
    setError(null);
    try {
      // pass threshold and other filters to backend
      let url = `/recruiter/applications?page=${page}`;
      if (threshold !== '') {
        url += `&match_threshold=${threshold}`;
      }
      const response = await api.get(url);
      if ((response.data.success ?? response.data.successful) && response.data.data) {
        setApplications(response.data.data.applications || []);
        setTotalPages(response.data.data.pagination?.last_page || 1);
      } else {
        setError('Không thể tải danh sách ứng tuyển');
        toast.error('Không thể tải danh sách ứng tuyển');
      }
    } catch (err: any) {
      console.error('Error fetching applications:', err);
      setError('Lỗi kết nối hoặc không thể tải dữ liệu');
      toast.error('Lỗi kết nối hoặc không thể tải dữ liệu');

      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    } finally {
      setLoading(false);
    }
  }, [toast, threshold]);

  useEffect(() => {
    fetchApplications(currentPage);
  }, [fetchApplications, currentPage]);

  // Filter applications based on search term and threshold
  const filteredApplications = applications.filter(app =>
    (app.candidate?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.candidate?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.job_post?.title?.toLowerCase().includes(searchTerm.toLowerCase())) &&
    (threshold === '' || ((app.ai_analysis?.overall_score ?? app.ai_analysis?.match_score) ?? 0) >= threshold)
  );

  // Sort applications
  const sortedApplications = [...filteredApplications].sort((a, b) => {
    if (sortBy === 'match_score') {
      const scoreA = (a.ai_analysis?.overall_score ?? a.ai_analysis?.match_score) ?? 0;
      const scoreB = (b.ai_analysis?.overall_score ?? b.ai_analysis?.match_score) ?? 0;
      return sortOrder === 'desc' ? scoreB - scoreA : scoreA - scoreB;
    } else {
      // sort by applied_at
      const dateA = new Date(a.applied_at).getTime();
      const dateB = new Date(b.applied_at).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    }
  });

  // Toggle sort
  const handleSort = (field: 'match_score' | 'applied_at') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleReanalyze = async (appId: number) => {
    try {
      const resp = await api.post(`/recruiter/applications/${appId}/analyze`);
      if (resp.data.success ?? resp.data.successful) {
        toast.success('Đã chạy lại phân tích AI');
        fetchApplications(currentPage);
      }
    } catch (err: any) {
      console.error('reanalyze error', err);
      toast.error('Không thể phân tích lại, thử lại sau');
    }
  };

  const renderPagination = () => {
    const items = [];
    for (let i = 1; i <= totalPages; i++) {
      items.push(
        <Pagination.Item
          key={i}
          active={i === currentPage}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </Pagination.Item>
      );
    }

    return (
      <Pagination className="mt-4 justify-content-center">
        <Pagination.First
          onClick={() => handlePageChange(1)}
          disabled={currentPage === 1}
        />
        <Pagination.Prev
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        />
        {items}
        <Pagination.Next
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        />
        <Pagination.Last
          onClick={() => handlePageChange(totalPages)}
          disabled={currentPage === totalPages}
        />
      </Pagination>
    );
  };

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
            <h2 className="h4 mb-0">Danh sách ứng viên đã ứng tuyển</h2>
            <p className="text-muted mb-0">Quản lý và xem xét các đơn ứng tuyển</p>
          </Col>
          <Col xs="auto">
            <div className="d-flex gap-3">
              <Button
                variant="outline-primary"
                onClick={() => fetchApplications(currentPage)}
                disabled={loading}
                className="d-flex align-items-center"
              >
                <Icon path={mdiRefresh} size={0.8} className={loading ? 'spinner-border spinner-border-sm' : ''} />
                <span className="ms-2">Làm mới</span>
              </Button>
              <Link to="/recruitment/jobs/create">
                <Button variant="primary" className="d-flex align-items-center">
                  <Icon path={mdiBriefcase} size={0.8} className="me-2" />
                  Đăng tin mới
                </Button>
              </Link>
            </div>
          </Col>
        </Row>

        {/* Search Box */}
        <Card className="mb-4 shadow-sm">
          <Card.Body>
            <div className="d-flex flex-wrap gap-2">
              <InputGroup style={{ maxWidth: '300px' }}>
                <InputGroup.Text>
                  <Icon path={mdiMagnify} size={0.8} />
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Tìm kiếm theo tên ứng viên, email hoặc vị trí ứng tuyển..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <Button
                    variant="outline-secondary"
                    onClick={() => setSearchTerm('')}
                  >
                    Xóa
                  </Button>
                )}
              </InputGroup>

              <InputGroup style={{ maxWidth: '200px' }}>
                <InputGroup.Text>% AI ≥</InputGroup.Text>
                <Form.Control
                  type="number"
                  placeholder="Ngưỡng"
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                  min={0}
                  max={100}
                />
                {threshold !== '' && (
                  <Button variant="outline-secondary" onClick={() => setThreshold('')}>
                    Xóa
                  </Button>
                )}
              </InputGroup>

              {threshold !== '' && (
                <Button
                  variant="outline-danger"
                  onClick={async () => {
                    if (!threshold) return;
                    if (!window.confirm(`Tự động từ chối các ứng viên dưới ${threshold}%?`)) return;
                    try {
                      const response = await api.post('/recruiter/applications/auto-reject', { threshold });
                      if (response.data.success ?? response.data.successful) {
                        toast.success(`Đã từ chối ${response.data.data.count} ứng viên`);
                        fetchApplications(currentPage);
                      }
                    } catch (err: any) {
                      console.error(err);
                      toast.error('Lỗi khi tự động từ chối');
                    }
                  }}
                >
                  Tự động từ chối
                </Button>
              )}
            </div>
          </Card.Body>
        </Card>

        {/* Main Content */}
        {loading ? (
          <Card className="shadow-sm">
            <Card.Body className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-3">Đang tải danh sách ứng tuyển...</p>
            </Card.Body>
          </Card>
        ) : error ? (
          <Alert variant="danger" className="text-center">
            <Icon path={mdiFileDocument} size={2} className="mb-3" />
            <h4>Không thể tải dữ liệu</h4>
            <p>{error}</p>
            <Button variant="primary" onClick={() => fetchApplications(currentPage)}>
              Thử lại
            </Button>
          </Alert>
        ) : sortedApplications.length === 0 ? (
          <Card className="shadow-sm">
            <Card.Body className="text-center py-5">
              <Icon path={mdiFileDocument} size={3} className="text-muted mb-3" />
              <h4 className="mb-3">Chưa có ứng viên nào ứng tuyển</h4>
              <p className="text-muted mb-4">Các tin tuyển dụng của bạn chưa nhận được đơn ứng tuyển nào</p>
              <Link to="/recruitment/jobs/create">
                <Button variant="primary" size="lg">
                  <Icon path={mdiBriefcase} size={0.8} className="me-2" />
                  Đăng tin tuyển dụng ngay
                </Button>
              </Link>
            </Card.Body>
          </Card>
        ) : (
          <>
            <Card className="shadow-sm">
              <Card.Body className="p-0">
                <div className="table-responsive">
                  <Table hover className="mb-0">
                    <thead className="bg-light">
                      <tr>
                        <th className="border-0 py-3">Ứng viên</th>
                        <th className="border-0 py-3">Vị trí ứng tuyển</th>
                        <th className="border-0 py-3">Ngày ứng tuyển</th>
                        <th className="border-0 py-3">Trạng thái</th>
                        {/* AI Match column with sort */}
                        <th 
                          className="border-0 py-3" 
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleSort('match_score')}
                        >
                          <div className="d-flex align-items-center">
                            <Icon path={mdiRobot} size={0.8} className="me-1" />
                            AI Match
                            {sortBy === 'match_score' && (
                              <Icon 
                                path={sortOrder === 'desc' ? mdiSortDescending : mdiSortAscending} 
                                size={0.8} 
                                className="ms-1" 
                              />
                            )}
                          </div>
                        </th>
                        <th className="border-0 py-3 text-end">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedApplications.map(app => (
                        <tr key={app.id}>
                          <td className="py-3">
                            <div className="d-flex align-items-center">
                              <div className="bg-primary bg-opacity-10 rounded-circle p-2 me-3">
                                <Icon path={mdiAccount} size={0.8} className="text-primary" />
                              </div>
                              <div>
                                <div className="fw-semibold">{app.candidate?.name || 'Không xác định'}</div>
                                <div className="text-muted small">{app.candidate?.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="d-flex align-items-center">
                              <div className="bg-info bg-opacity-10 rounded-circle p-2 me-3">
                                <Icon path={mdiBriefcase} size={0.8} className="text-info" />
                              </div>
                              <div>
                                <div className="fw-semibold">{app.job_post?.title || 'Không xác định'}</div>
                                <div className="text-muted small">{app.job_post?.company_name}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="d-flex align-items-center">
                              <Icon path={mdiCalendar} size={0.8} className="text-muted me-2" />
                              {formatDate(app.applied_at)}
                            </div>
                          </td>
                          <td className="py-3">
                            {getStatusBadge(app.status)}
                          </td>
                          {/* AI Match cell */}
                          <td className="py-3">
                            {app.ai_analysis ? (
                              <OverlayTrigger
                                placement="top"
                                overlay={
                                  <Tooltip id={`tooltip-${app.id}`}>
                                    <strong>Điểm tổng:</strong> {app.ai_analysis.overall_score ?? app.ai_analysis.match_score}%<br />
                                    {app.ai_analysis.recommendation && (
                                      <span className="badge bg-info me-2">
                                        {app.ai_analysis.recommendation}
                                      </span>
                                    )}
                                    <strong>Kỹ năng đúng:</strong> {app.ai_analysis.skills?.matched?.join(', ') || '—'}<br />
                                    <strong>Kỹ năng thiếu:</strong> {app.ai_analysis.skills?.missing?.join(', ') || '—'}<br />
                                    <strong>Phân tích:</strong> {app.ai_analysis.analysis || app.ai_analysis.summary}
                                  </Tooltip>
                                }
                              >
                                <div className="d-flex flex-column">
                                  <Badge bg={getMatchScoreBadge((app.ai_analysis?.overall_score ?? app.ai_analysis?.match_score) || 0)}>
                                    {(app.ai_analysis?.overall_score ?? app.ai_analysis?.match_score) || 0}%
                                  </Badge>
                                  <small className="text-muted mt-1">
                                    {(app.ai_analysis.skills?.matched || []).slice(0,3).join(', ')}
                                    {(app.ai_analysis.skills?.matched?.length || 0) > 3 ? '...' : ''}
                                  </small>
                                </div>
                              </OverlayTrigger>
                            ) : (
                              <span className="text-muted">Chưa phân tích</span>
                            )}
                          </td>
                          <td className="py-3 text-end">
                            <div className="d-flex">
                            <Link to={`/recruitment/applications/${app.id}`}>\
                              <Button variant="outline-primary" size="sm" className="d-flex align-items-center">
                                <Icon path={mdiEye} size={0.7} className="me-1" />
                                Xem chi tiết
                              </Button>
                            </Link>
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              className="d-flex align-items-center ms-2"
                              onClick={() => handleReanalyze(app.id)}
                            >
                              <Icon path={mdiRefresh} size={0.7} className="me-1" />
                              Phân tích lại
                            </Button>
                          </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>
            </Card>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4">
                {renderPagination()}
                <div className="text-center text-muted mt-2">
                  Trang {currentPage} của {totalPages} • Tổng cộng {applications.length} ứng viên
                </div>
              </div>
            )}
          </>
        )}
      </Container>
    </RecruitmentLayout>
  );
};

export default Applications;