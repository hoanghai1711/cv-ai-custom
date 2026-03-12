/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';
import { 
  mdiArrowLeft, 
  mdiRefresh, 
  mdiChevronRight, 
  mdiFileSearch, 
  mdiMapMarker,
  mdiBriefcase,
  mdiCurrencyUsd,
  mdiClock,
  mdiOfficeBuilding,
  mdiMagnify
} from '@mdi/js';
import { useToastContext } from '../../components/contexts/ToastContext';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  InputGroup,
  Badge,
  Spinner,

  Table,
  Pagination,
  ProgressBar,

} from 'react-bootstrap';

interface Job {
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
  description?: string;
  requirements?: string;
  recruiter?: {
    company_name?: string;
  };
}

export default function CandidateJobs() {
  const navigate = useNavigate();
  const toast = useToastContext();
  const [searchParams] = useSearchParams();
  
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [locationFilter, setLocationFilter] = useState('');
  const [jobTypeFilter, setJobTypeFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');

  const fetchJobs = useCallback(async (page: number = 1) => {
    setLoading(true);
    try {
      const params: any = {
        per_page: 10,
        page: page
      };

      if (searchQuery.trim()) {
        params.keyword = searchQuery;
      }
      if (locationFilter) {
        params.location = locationFilter;
      }
      if (jobTypeFilter) {
        params.job_type = jobTypeFilter;
      }
      if (experienceFilter) {
        params.experience_level = experienceFilter;
      }

      const token = localStorage.getItem('access_token');
      const endpoint = token ? '/job-posts' : '/public/job-posts';

      const response = await api.get(endpoint, { params });

      const responseBody = response.data;
      const responseData = responseBody.data;

      if (responseBody.success && responseData && Array.isArray(responseData.data)) {
        setJobs(responseData.data);
        setTotal(responseData.total);
        setCurrentPage(responseData.current_page);
        setLastPage(responseData.last_page);
      } else {
        setJobs([]);
        setTotal(0);
        setCurrentPage(1);
        setLastPage(1);
        if (!responseBody.success) {
          toast.error('Không thể tải danh sách công việc');
        }
      }
    } catch (error: any) {
      console.error('Error fetching jobs:', error);
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra');
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, locationFilter, jobTypeFilter, experienceFilter, toast]);

  useEffect(() => {
    fetchJobs(1);
  }, [searchQuery, locationFilter, jobTypeFilter, experienceFilter, fetchJobs]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchJobs(1);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const formatSalary = (min: number, max: number, unit: string) => {
    const formatNumber = (num: number) => num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (min && max) return `${formatNumber(min)} - ${formatNumber(max)} ${unit}`;
    if (min) return `Từ ${formatNumber(min)} ${unit}`;
    if (max) return `Đến ${formatNumber(max)} ${unit}`;
    return 'Thương lượng';
  };

  const getCompanyName = (job: Job): string => {
    return job.recruiter?.company_name || job.company_name || 'Không xác định';
  };

  const calculateDaysAgo = (dateString: string): number => {
    if (!dateString) return 0;
    try {
      const postedDate = new Date(dateString);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - postedDate.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return 0;
    }
  };

  const getJobTypeText = (jobType: string): string => {
    switch (jobType?.toLowerCase()) {
      case 'fulltime': return 'Toàn thời gian';
      case 'parttime': return 'Bán thời gian';
      case 'contract': return 'Hợp đồng';
      case 'internship': return 'Thực tập';
      default: return jobType;
    }
  };

  const getJobTypeVariant = (jobType: string): string => {
    switch (jobType?.toLowerCase()) {
      case 'fulltime': return 'primary';
      case 'parttime': return 'info';
      case 'contract': return 'warning';
      case 'internship': return 'success';
      default: return 'secondary';
    }
  };

  const getExperienceText = (level?: string): string => {
    if (!level) return 'Không yêu cầu';
    switch (level?.toLowerCase()) {
      case 'intern': return 'Không yêu cầu';
      case 'fresher': return 'Dưới 1 năm';
      case 'junior': return '1-2 năm';
      case 'middle': return '3-5 năm';
      case 'senior': return 'Trên 5 năm';
      default: return level;
    }
  };

  const getExperienceVariant = (level?: string): string => {
    switch (level?.toLowerCase()) {
      case 'intern': return 'success';
      case 'fresher': return 'info';
      case 'junior': return 'primary';
      case 'middle': return 'warning';
      case 'senior': return 'danger';
      default: return 'secondary';
    }
  };

  return (
    <Container fluid className="py-4">
      {/* Header */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={6}>
              <div className="d-flex align-items-center">
                <Button 
                  variant="outline-secondary" 
                  onClick={() => navigate('/candidate/dashboard')}
                  className="me-3"
                >
                  <Icon path={mdiArrowLeft} size={0.8} className="me-1" />
                  Quay lại
                </Button>
                <div>
                  <h1 className="h3 mb-1 fw-bold">Tìm kiếm công việc</h1>
                  <p className="text-muted mb-0">Khám phá cơ hội việc làm phù hợp với bạn</p>
                </div>
              </div>
            </Col>
            <Col md={6} className="text-end">
              <Card className="border-0 bg-primary bg-opacity-10 d-inline-block">
                <Card.Body className="py-2">
                  <div className="d-flex align-items-center">
                    <div className="text-center me-3">
                      <h2 className="mb-0 fw-bold text-primary">{total}</h2>
                      <small className="text-muted">Tổng việc làm</small>
                    </div>
                    <div className="border-start ps-3">
                      <small className="text-muted d-block">Trang {currentPage}/{lastPage}</small>
                      <ProgressBar 
                        now={(currentPage / lastPage) * 100} 
                        className="mt-1" 
                        style={{ height: '5px' }}
                      />
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Filters */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>
          <h5 className="fw-bold mb-3">
            <Icon path={mdiMagnify} size={0.9} className="me-2" />
            Bộ lọc tìm kiếm
          </h5>
          
          <Row className="g-3">
            <Col md={3}>
              <Form.Group>
                <Form.Label className="fw-semibold">Tìm kiếm</Form.Label>
                <InputGroup>
                  <Form.Control
                    type="text"
                    placeholder="Vị trí, công ty, từ khóa..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
                </InputGroup>
              </Form.Group>
            </Col>
            
            <Col md={2}>
              <Form.Group>
                <Form.Label className="fw-semibold">Địa điểm</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Thành phố, tỉnh..."
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  onKeyPress={handleKeyPress}
                />
              </Form.Group>
            </Col>
            
            <Col md={2}>
              <Form.Group>
                <Form.Label className="fw-semibold">Loại việc</Form.Label>
                <Form.Select
                  value={jobTypeFilter}
                  onChange={(e) => setJobTypeFilter(e.target.value)}
                >
                  <option value="">Tất cả</option>
                  <option value="fulltime">Toàn thời gian</option>
                  <option value="parttime">Bán thời gian</option>
                  <option value="contract">Hợp đồng</option>
                  <option value="internship">Thực tập</option>
                </Form.Select>
              </Form.Group>
            </Col>
            
            <Col md={2}>
              <Form.Group>
                <Form.Label className="fw-semibold">Kinh nghiệm</Form.Label>
                <Form.Select
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                >
                  <option value="">Tất cả</option>
                  <option value="intern">Không yêu cầu</option>
                  <option value="fresher">Dưới 1 năm</option>
                  <option value="junior">1-2 năm</option>
                  <option value="middle">3-5 năm</option>
                  <option value="senior">Trên 5 năm</option>
                </Form.Select>
              </Form.Group>
            </Col>
            
            <Col md={3} className="d-flex align-items-end">
              <Button 
                variant="primary" 
                onClick={handleSearch} 
                disabled={loading}
                className="w-100"
              >
                {loading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Đang tải...
                  </>
                ) : (
                  <>
                    <Icon path={mdiRefresh} size={0.8} className="me-2" />
                    Tìm kiếm
                  </>
                )}
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Jobs Content */}
      {loading ? (
        <Card className="border-0 shadow-sm">
          <Card.Body className="text-center py-5">
            <Spinner animation="border" variant="primary"  />
            <h5 className="mt-3">Đang tải công việc...</h5>
          </Card.Body>
        </Card>
      ) : jobs.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <Card.Body className="text-center py-5">
            <Icon path={mdiFileSearch} size={3} className="text-muted mb-3" />
            <h3 className="mb-3">Không tìm thấy công việc</h3>
            <p className="text-muted mb-4">Hãy thử thay đổi bộ lọc để tìm công việc khác</p>
            <Button 
              variant="outline-primary" 
              onClick={() => {
                setSearchQuery('');
                setLocationFilter('');
                setJobTypeFilter('');
                setExperienceFilter('');
              }}
            >
              Xóa bộ lọc
            </Button>
          </Card.Body>
        </Card>
      ) : (
        <>
          <Card className="border-0 shadow-sm mb-4">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">
                  Danh sách công việc
                  <Badge bg="primary" className="ms-2">
                    {total} việc làm
                  </Badge>
                </h5>
                <div className="text-muted">
                  Hiển thị {Math.min((currentPage - 1) * 10 + 1, total)} - {Math.min(currentPage * 10, total)} của {total} công việc
                </div>
              </div>
              
              <div className="table-responsive">
                <Table hover className="mb-0">
                  <thead className="table-light">
                    <tr>
                      <th className="text-nowrap">Vị trí công việc</th>
                      <th className="text-nowrap">Địa điểm</th>
                      <th className="text-nowrap">Mức lương</th>
                      <th className="text-nowrap">Loại việc</th>
                      <th className="text-nowrap">Kinh nghiệm</th>
                      <th className="text-nowrap">Ngày đăng</th>
                      <th className="text-nowrap">Hành động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.map(job => {
                      const daysAgo = calculateDaysAgo(job.posted_at || job.created_at || '');
                      const companyName = getCompanyName(job);
                      
                      return (
                        <tr key={job.id} className="align-middle">
                          <td>
                            <div className="d-flex align-items-center">
                              <div className="bg-primary bg-opacity-10 rounded p-2 me-3">
                                <Icon path={mdiBriefcase} size={1} className="text-primary" />
                              </div>
                              <div>
                                <h6 className="mb-1 fw-semibold text-truncate" style={{ maxWidth: '200px' }}>
                                  {job.title}
                                </h6>
                                <div className="d-flex align-items-center text-muted">
                                  <Icon path={mdiOfficeBuilding} size={0.7} className="me-1" />
                                  <small className="text-truncate" style={{ maxWidth: '150px' }}>
                                    {companyName}
                                  </small>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="d-flex align-items-center">
                              <Icon path={mdiMapMarker} size={0.8} className="text-muted me-2" />
                              <span className="text-truncate" style={{ maxWidth: '120px' }}>
                                {job.location || 'Không xác định'}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="d-flex align-items-center">
                              <Icon path={mdiCurrencyUsd} size={0.8} className="text-success me-2" />
                              <div>
                                <div className="fw-semibold">
                                  {formatSalary(job.salary_min, job.salary_max, job.salary_unit)}
                                </div>
                                {job.salary_min && job.salary_max && (
                                  <small className="text-muted">
                                    {job.salary_min.toLocaleString()} - {job.salary_max.toLocaleString()} {job.salary_unit}
                                  </small>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <Badge 
                              bg={getJobTypeVariant(job.job_type)} 
                              className="fw-normal px-3 py-1"
                            >
                              {getJobTypeText(job.job_type)}
                            </Badge>
                          </td>
                          <td>
                            <Badge 
                              bg={getExperienceVariant(job.experience_level)} 
                              className="fw-normal px-3 py-1"
                            >
                              {getExperienceText(job.experience_level)}
                            </Badge>
                          </td>
                          <td>
                            <div className="d-flex align-items-center text-muted">
                              <Icon path={mdiClock} size={0.7} className="me-1" />
                              {daysAgo} ngày trước
                            </div>
                          </td>
                          <td>
                            <Button 
                              variant="outline-primary" 
                              size="sm"
                              onClick={() => navigate(`/candidate/jobs/${job.id}`)}
                            >
                              Xem chi tiết
                              <Icon path={mdiChevronRight} size={0.8} className="ms-1" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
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
                      onClick={() => {
                        setCurrentPage(currentPage - 1);
                        fetchJobs(currentPage - 1);
                      }}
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
  );
}