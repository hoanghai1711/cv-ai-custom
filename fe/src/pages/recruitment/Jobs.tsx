/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Table,
  Badge,
  Spinner,
  Form,
  InputGroup,
  Pagination,
  Alert,
  Dropdown,
} from 'react-bootstrap';
import Icon from '@mdi/react';
import {
  mdiPlus,
  mdiPencil,
  mdiDelete,
  mdiEye,
 
  mdiMagnify,
  mdiRefresh,
  mdiFilterVariant,
  mdiBriefcase,
  mdiMapMarker,
  mdiClockOutline,
  mdiCurrencyUsd,

} from '@mdi/js';
import RecruitmentLayout from '../../layouts/RecruitmentLayout';
import { useRecruitmentDashboard } from '../../components/hooks/useRecruitmentDashboard';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';

// Types
interface JobPost {
  id: number;
  title: string;
  description: string;
  requirements: string;
  location: string;
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  job_type: string;
  experience_level: string;
  status: string;
  deadline: string;
  created_at: string;
  updated_at: string;
  department_id: number;
  application_count: number;
  view_count: number;
  department?: {
    id: number;
    name: string;
  };
}

export default function RecruitmentJobs() {
  const navigate = useNavigate();
  const toast = useToastContext();
  const {
    userName,
    handleLogout,
    formatSalary,
    calculateDaysAgo,
    getJobTypeText,
  } = useRecruitmentDashboard();

  // Local state
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  const fetchJobs = useCallback(async (page: number = 1) => {
    setLoading(true);
    try {
      const params: any = {
        per_page: 10,
        page,
      };
      if (searchQuery) params.keyword = searchQuery;
      if (statusFilter) params.status = statusFilter;
      if (jobTypeFilter) params.job_type = jobTypeFilter;
      if (departmentFilter) params.department_id = departmentFilter;

      const response = await api.get('/recruiter/job-posts', { params });
      if (response.data?.success) {
        const responseData = response.data.data;
        // Handle both nested and direct data
        const jobsData = responseData.data || responseData;
        if (Array.isArray(jobsData)) {
          setJobs(jobsData);
          setTotal(responseData.total || jobsData.length);
          setCurrentPage(responseData.current_page || page);
          setLastPage(responseData.last_page || 1);
        } else {
          setJobs([]);
        }
      } else {
        toast.error('Không thể tải danh sách tin tuyển dụng');
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      toast.error('Có lỗi xảy ra khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, jobTypeFilter, departmentFilter, toast]);

  useEffect(() => {
    fetchJobs(1);
  }, [searchQuery, statusFilter, jobTypeFilter, departmentFilter]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchJobs(1);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Bạn có chắc muốn xóa tin tuyển dụng này?')) return;
    try {
      const response = await api.delete(`/recruiter/job-posts/${id}`);
      if (response.data?.success) {
        toast.success('Xóa tin thành công');
        fetchJobs(currentPage);
      } else {
        toast.error('Xóa tin thất bại');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Có lỗi xảy ra');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      published: 'success',
      pending: 'warning',
      draft: 'secondary',
      rejected: 'danger',
      expired: 'dark',
    };
    const labels: Record<string, string> = {
      published: 'Đã đăng',
      pending: 'Chờ duyệt',
      draft: 'Bản nháp',
      rejected: 'Từ chối',
      expired: 'Hết hạn',
    };
    return (
      <Badge bg={variants[status] || 'secondary'} className="fw-normal">
        {labels[status] || status}
      </Badge>
    );
  };

  return (
    <RecruitmentLayout
      
      userName={userName}
      handleLogout={handleLogout}
      showWelcomeSection={false}
      showStatsSection={false}
      showQuickActions={false}
    >
      <Container fluid className="py-4">
        {/* Header */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <Row className="align-items-center">
              <Col>
                <h1 className="h3 mb-0 fw-bold">Quản lý tin tuyển dụng</h1>
                <p className="text-muted mb-0 mt-1">
                  Tạo, chỉnh sửa và theo dõi các tin tuyển dụng của bạn
                </p>
              </Col>
              <Col xs="auto">
                <Button
                  variant="primary"
                  onClick={() => navigate('/recruitment/jobs/create')}
                >
                  <Icon path={mdiPlus} size={0.8} className="me-2" />
                  Đăng tin mới
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Filters */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <h5 className="fw-bold mb-3">
              <Icon path={mdiFilterVariant} size={0.9} className="me-2" />
              Bộ lọc tìm kiếm
            </h5>
            <Row className="g-3">
              <Col md={4}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Tìm kiếm</Form.Label>
                  <InputGroup>
                    <Form.Control
                      type="text"
                      placeholder="Tiêu đề, mô tả..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={handleKeyPress}
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
              <Col md={2}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Trạng thái</Form.Label>
                  <Form.Select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">Tất cả</option>
                    <option value="published">Đã đăng</option>
                    <option value="pending">Chờ duyệt</option>
                    <option value="draft">Bản nháp</option>
                    <option value="rejected">Từ chối</option>
                    <option value="expired">Hết hạn</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={2}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Loại công việc</Form.Label>
                  <Form.Select
                    value={jobTypeFilter}
                    onChange={(e) => setJobTypeFilter(e.target.value)}
                  >
                    <option value="">Tất cả</option>
                    <option value="full_time">Toàn thời gian</option>
                    <option value="part_time">Bán thời gian</option>
                    <option value="contract">Hợp đồng</option>
                    <option value="internship">Thực tập</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={2}>
                <Form.Group>
                  <Form.Label className="fw-semibold">Phòng ban</Form.Label>
                  <Form.Select
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                  >
                    <option value="">Tất cả</option>
                    {/* Có thể fetch departments từ API và map ở đây */}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={2} className="d-flex align-items-end">
                <Button
                  variant="primary"
                  onClick={handleSearch}
                  disabled={loading}
                  className="w-100"
                >
                  {loading ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <>
                      <Icon path={mdiMagnify} size={0.8} className="me-2" />
                      Tìm kiếm
                    </>
                  )}
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Jobs Table */}
        <Card className="border-0 shadow-sm">
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">
                Danh sách tin tuyển dụng
                {total > 0 && (
                  <Badge bg="primary" className="ms-2">
                    {total}
                  </Badge>
                )}
              </h5>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => fetchJobs(currentPage)}
                disabled={loading}
              >
                <Icon path={mdiRefresh} size={0.8} className={loading ? 'spin' : ''} />
                <span className="ms-2">Làm mới</span>
              </Button>
            </div>

            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <p className="mt-3 text-muted">Đang tải dữ liệu...</p>
              </div>
            ) : jobs.length === 0 ? (
              <Alert variant="info" className="text-center border-0">
                <Icon path={mdiBriefcase} size={2} className="mb-3" />
                <h5>Chưa có tin tuyển dụng nào</h5>
                <p className="mb-3">Hãy tạo tin tuyển dụng đầu tiên để bắt đầu.</p>
                <Button
                  variant="primary"
                  onClick={() => navigate('/recruitment/jobs/create')}
                >
                  <Icon path={mdiPlus} size={0.8} className="me-2" />
                  Đăng tin ngay
                </Button>
              </Alert>
            ) : (
              <>
                <div className="table-responsive">
                  <Table hover className="mb-0 align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Tiêu đề</th>
                        <th>Phòng ban</th>
                        <th>Địa điểm</th>
                        <th>Mức lương</th>
                        <th>Loại</th>
                        <th>Trạng thái</th>
                        <th>Ứng tuyển</th>
                        <th>Lượt xem</th>
                        <th>Ngày đăng</th>
                        <th>Hạn nộp</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {jobs.map((job) => (
                        <tr key={job.id}>
                          <td className="fw-semibold">{job.title}</td>
                          <td>{job.department?.name || '—'}</td>
                          <td>
                            <Icon path={mdiMapMarker} size={0.6} className="me-1 text-muted" />
                            {job.location}
                          </td>
                          <td>
                            <Icon path={mdiCurrencyUsd} size={0.6} className="me-1 text-success" />
                            {formatSalary(job.salary_min, job.salary_max, job.salary_unit)}
                          </td>
                          <td>{getJobTypeText(job.job_type)}</td>
                          <td>{getStatusBadge(job.status)}</td>
                          <td>
                            <Badge bg="info" className="fw-normal">
                              {job.application_count}
                            </Badge>
                          </td>
                          <td>
                            <Badge bg="secondary" className="fw-normal">
                              {job.view_count}
                            </Badge>
                          </td>
                          <td>
                            <small className="text-muted">
                              <Icon path={mdiClockOutline} size={0.6} className="me-1" />
                              {calculateDaysAgo(job.created_at)}
                            </small>
                          </td>
                          <td>
                            <small className="text-muted">
                              {new Date(job.deadline).toLocaleDateString('vi-VN')}
                            </small>
                          </td>
                          <td>
                            <Dropdown align="end">
                              <Dropdown.Toggle variant="link" size="sm" className="text-decoration-none">
                                <i className="bi bi-three-dots-vertical"></i>
                              </Dropdown.Toggle>
                              <Dropdown.Menu>
                                <Dropdown.Item
                                  onClick={() => navigate(`/recruitment/jobs/${job.id}`)}
                                >
                                  <Icon path={mdiEye} size={0.6} className="me-2" />
                                  Xem chi tiết
                                </Dropdown.Item>
                                <Dropdown.Item
                                  onClick={() => navigate(`/recruitment/jobs/${job.id}/edit`)}
                                >
                                  <Icon path={mdiPencil} size={0.6} className="me-2" />
                                  Chỉnh sửa
                                </Dropdown.Item>
                                <Dropdown.Divider />
                                <Dropdown.Item
                                  className="text-danger"
                                  onClick={() => handleDelete(job.id)}
                                >
                                  <Icon path={mdiDelete} size={0.6} className="me-2" />
                                  Xóa
                                </Dropdown.Item>
                              </Dropdown.Menu>
                            </Dropdown>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>

                {/* Pagination */}
                {lastPage > 1 && (
                  <div className="d-flex justify-content-between align-items-center mt-4">
                    <div className="text-muted small">
                      Trang {currentPage} / {lastPage} (hiển thị {jobs.length} trên tổng {total})
                    </div>
                    <Pagination className="mb-0">
                      <Pagination.Prev
                        onClick={() => {
                          setCurrentPage(currentPage - 1);
                          fetchJobs(currentPage - 1);
                        }}
                        disabled={currentPage === 1}
                      />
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
                            onClick={() => {
                              setCurrentPage(pageNum);
                              fetchJobs(pageNum);
                            }}
                          >
                            {pageNum}
                          </Pagination.Item>
                        );
                      })}
                      <Pagination.Next
                        onClick={() => {
                          setCurrentPage(currentPage + 1);
                          fetchJobs(currentPage + 1);
                        }}
                        disabled={currentPage === lastPage}
                      />
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </Card.Body>
        </Card>
      </Container>
    </RecruitmentLayout>
  );
}