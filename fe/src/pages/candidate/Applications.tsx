/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from 'react';
import CandidateLayout from '../../layouts/CandidateLayout';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '@mdi/react';
import { 
  mdiBriefcase, 
  mdiOfficeBuilding, 
  mdiEye, 
  mdiRefresh, 
  mdiFileDocument,
  mdiCalendar,
  mdiRobot,
  mdiMagnify
} from '@mdi/js';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Table,
  Badge,
  Spinner,
  Alert,
  Form,
  InputGroup,
  Pagination,

} from 'react-bootstrap';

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
  job_post?: {
    id: number;
    title: string;
    company_name: string;
    location: string;
  };
  status: string;
  applied_at: string;
  ai_analysis?: AiAnalysis;
}

interface ApplicationsApiResponse {
  success?: boolean;
  successful: boolean;
  message: string;
  data: {
    data: Application[];
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
  };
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

const getMatchScoreBadge = (score: number): string => {
  if (score >= 80) return 'success';
  if (score >= 50) return 'warning';
  return 'danger';
};

const getStatusText = (status: string) => {
  const statusLower = status.toLowerCase();
  switch (statusLower) {
    case 'pending': return 'Đang chờ';
    case 'reviewed': return 'Đã xem';
    case 'shortlisted': return 'Đã duyệt';
    case 'interview': return 'Phỏng vấn';
    case 'offered': return 'Đề nghị việc';
    case 'accepted': return 'Đã chấp nhận';
    case 'rejected': return 'Đã từ chối';
    default: return 'Đang chờ';
  }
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

export default function Applications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const toast = useToastContext();
  const navigate = useNavigate();

  const fetchApplications = useCallback(async (page: number = 1) => {
    setLoading(true);
    setError(null);
    try {
      const params: any = {
        page: page,
        per_page: 10
      };

      if (searchQuery.trim()) {
        params.keyword = searchQuery;
      }

      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const response = await api.get<ApplicationsApiResponse>('/applications/my-applications', { params });
      
      if ((response.data.success ?? response.data.successful) && response.data.data) {
        setApplications(response.data.data.data);
        setCurrentPage(response.data.data.current_page);
        setLastPage(response.data.data.last_page);
        setTotal(response.data.data.total);
      } else {
        setError(response.data.message || 'Không thể tải danh sách ứng tuyển.');
        toast.error(response.data.message || 'Không thể tải danh sách ứng tuyển.');
      }
    } catch (err: unknown) {
      console.error('Error fetching applications:', err);
      let errorMsg = 'Lỗi kết nối hoặc không thể tải dữ liệu.';
      
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { message?: string }; status?: number }; message?: string };
        errorMsg = axiosError?.response?.data?.message || axiosError?.message || errorMsg;
        
        if (axiosError?.response?.status === 401 || axiosError?.response?.status === 403) {
          navigate('/login');
        }
      } else if (err instanceof Error) {
        errorMsg = err.message;
      }
      
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [toast, navigate, searchQuery, statusFilter]);

  useEffect(() => {
    fetchApplications(1);
  }, [fetchApplications]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchApplications(1);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= lastPage) {
      setCurrentPage(page);
      fetchApplications(page);
    }
  };

  const getStatusStats = () => {
    const stats: Record<string, number> = {};
    applications.forEach(app => {
      const status = app.status.toLowerCase();
      stats[status] = (stats[status] || 0) + 1;
    });
    return stats;
  };

  const statusStats = getStatusStats();
  

  return (
    <CandidateLayout 
   
      userName="Ứng viên" 
      handleLogout={() => {}} 
      showWelcomeSection={false}
    >
      <Container fluid className="py-4">
        {/* Header */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <Row className="align-items-center">
              <Col md={6}>
                <div className="d-flex align-items-center">
                  <div>
                    <h1 className="h3 mb-1 fw-bold">Việc làm đã ứng tuyển</h1>
                    <p className="text-muted mb-0">Theo dõi tất cả đơn ứng tuyển của bạn</p>
                  </div>
                </div>
              </Col>
              <Col md={6} className="text-end">
                <Button
                  variant="outline-primary"
                  onClick={() => fetchApplications(currentPage)}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Đang tải...
                    </>
                  ) : (
                    <>
                      <Icon path={mdiRefresh} size={0.8} className="me-2" />
                      Làm mới
                    </>
                  )}
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Filter Section */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <h5 className="fw-bold mb-3">
              <Icon path={mdiMagnify} size={0.9} className="me-2" />
              Lọc ứng tuyển
            </h5>
            
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <InputGroup>
                    <Form.Control
                      type="text"
                      placeholder="Tìm kiếm theo vị trí, công ty..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={handleKeyPress}
                    />
                    <Button variant="primary" onClick={handleSearch}>
                      Tìm kiếm
                    </Button>
                  </InputGroup>
                </Form.Group>
              </Col>
              
              <Col md={3}>
                <Form.Group>
                  <Form.Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="pending">Đang chờ</option>
                    <option value="reviewed">Đã xem</option>
                    <option value="shortlisted">Đã duyệt</option>
                    <option value="interview">Phỏng vấn</option>
                    <option value="offered">Đề nghị việc</option>
                    <option value="accepted">Đã chấp nhận</option>
                    <option value="rejected">Đã từ chối</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              
              <Col md={3}>
                <Button variant="outline-secondary" onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setCurrentPage(1);
                }} className="w-100">
                  Xóa bộ lọc
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Stats Summary */}
        <Row className="mb-4">
          <Col md={3} sm={6} className="mb-3">
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="text-center">
                <h2 className="fw-bold text-primary mb-0">{total}</h2>
                <p className="text-muted mb-0">Tổng đơn ứng tuyển</p>
              </Card.Body>
            </Card>
          </Col>
          
          <Col md={3} sm={6} className="mb-3">
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="text-center">
                <h2 className="fw-bold text-warning mb-0">{statusStats.pending || 0}</h2>
                <p className="text-muted mb-0">Đang chờ xử lý</p>
              </Card.Body>
            </Card>
          </Col>
          
          <Col md={3} sm={6} className="mb-3">
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="text-center">
                <h2 className="fw-bold text-info mb-0">{statusStats.reviewed || 0}</h2>
                <p className="text-muted mb-0">Đã được xem</p>
              </Card.Body>
            </Card>
          </Col>
          
          <Col md={3} sm={6} className="mb-3">
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="text-center">
                <h2 className="fw-bold text-success mb-0">{statusStats.accepted || 0}</h2>
                <p className="text-muted mb-0">Đã chấp nhận</p>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Main Content */}
        {loading ? (
          <Card className="border-0 shadow-sm">
            <Card.Body className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <h5 className="mt-3">Đang tải danh sách ứng tuyển...</h5>
            </Card.Body>
          </Card>
        ) : error ? (
          <Alert variant="danger">
            <Alert.Heading>Đã xảy ra lỗi</Alert.Heading>
            <p>{error}</p>
            <hr />
            <div className="d-flex justify-content-end">
              <Button variant="outline-danger" onClick={() => fetchApplications(currentPage)}>
                Thử lại
              </Button>
            </div>
          </Alert>
        ) : applications.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <Card.Body className="text-center py-5">
              <Icon path={mdiFileDocument} size={3} className="text-muted mb-3" />
              <h3 className="mb-3">Bạn chưa ứng tuyển công việc nào</h3>
              <p className="text-muted mb-4">
                {searchQuery || statusFilter !== 'all' 
                  ? 'Không tìm thấy ứng tuyển nào phù hợp với bộ lọc của bạn.' 
                  : 'Hãy tìm kiếm và ứng tuyển công việc đầu tiên của bạn!'}
              </p>
              <Link to="/candidate/jobs">
                <Button variant="primary" className="px-4">
                  <Icon path={mdiBriefcase} size={0.8} className="me-2" />
                  Tìm việc ngay
                </Button>
              </Link>
            </Card.Body>
          </Card>
        ) : (
          <>
            <Card className="border-0 shadow-sm mb-4">
              <Card.Body>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0">
                    Danh sách ứng tuyển
                    <Badge bg="primary" className="ms-2">
                      {total} đơn
                    </Badge>
                  </h5>
                  <div className="text-muted">
                    Hiển thị {Math.min((currentPage - 1) * 10 + 1, total)} - {Math.min(currentPage * 10, total)} của {total} ứng tuyển
                  </div>
                </div>
                
                <div className="table-responsive">
                  <Table hover className="mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="text-nowrap">Vị trí ứng tuyển</th>
                        <th className="text-nowrap">Công ty</th>
                        <th className="text-nowrap">Ngày ứng tuyển</th>
                        <th className="text-nowrap">Điểm AI</th>
                        <th className="text-nowrap">Trạng thái</th>
                        <th className="text-nowrap">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.map(app => (
                        <tr key={app.id}>
                          <td>
                            <div className="d-flex align-items-center">
                              <div className="bg-primary bg-opacity-10 rounded p-2 me-3">
                                <Icon path={mdiBriefcase} size={1} className="text-primary" />
                              </div>
                              <div>
                                <h6 className="mb-1 fw-semibold text-truncate" style={{ maxWidth: '200px' }}>
                                  {app.job_post?.title || 'Không có tiêu đề'}
                                </h6>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="d-flex align-items-center">
                              <Icon path={mdiOfficeBuilding} size={0.9} className="text-muted me-2" />
                              <span className="text-truncate" style={{ maxWidth: '150px' }}>
                                {app.job_post?.company_name || 'Không xác định'}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="d-flex align-items-center text-muted">
                              <Icon path={mdiCalendar} size={0.7} className="me-1" />
                              {formatDate(app.applied_at)}
                            </div>
                          </td>
                          <td>
                            {app.ai_analysis ? (
                              <div className="d-flex align-items-center">
                                <Icon path={mdiRobot} size={0.8} className="me-1 text-secondary" />
                                <Badge bg={getMatchScoreBadge((app.ai_analysis.overall_score ?? app.ai_analysis.match_score) || 0)}>
                                  {(app.ai_analysis.overall_score ?? app.ai_analysis.match_score) || 0}%
                                </Badge>
                              </div>
                            ) : (
                              <span className="text-muted">--</span>
                            )}
                          </td>
                          <td>
                            <Badge 
                              bg={getStatusVariant(app.status)} 
                              className="fw-normal px-3 py-1"
                            >
                              {getStatusText(app.status)}
                            </Badge>
                          </td>
                          <td>
                            <Link to={`/candidate/applications/${app.id}`}>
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
                </div>
              </Card.Body>
            </Card>

            {/* Pagination */}
            {lastPage > 1 && (
              <Card className="border-0 shadow-sm">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-center">
                    <div className="text-muted">
                      Trang {currentPage} / {lastPage}
                    </div>
                    <Pagination className="mb-0">
                      <Pagination.Prev 
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                      >
                        Trang trước
                      </Pagination.Prev>
                      
                      {Array.from({ length: Math.min(5, lastPage) }, (_, i) => {
                        let pageNum;
                        if (lastPage <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= lastPage - 2) {
                          pageNum = lastPage - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        
                        return (
                          <Pagination.Item
                            key={pageNum}
                            active={pageNum === currentPage}
                            onClick={() => handlePageChange(pageNum)}
                          >
                            {pageNum}
                          </Pagination.Item>
                        );
                      })}
                      
                      <Pagination.Next 
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === lastPage}
                      >
                        Trang sau
                      </Pagination.Next>
                    </Pagination>
                  </div>
                </Card.Body>
              </Card>
            )}
          </>
        )}
      </Container>
    </CandidateLayout>
  );
}