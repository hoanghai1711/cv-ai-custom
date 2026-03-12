import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';
import { useToastContext } from '../../components/contexts/ToastContext';
import { 
  mdiArrowLeft, 
  mdiSend, 
  mdiContentSave, 
  mdiBriefcase, 
  mdiMapMarker, 

  mdiCalendar,
  mdiAccountGroup,
  mdiEye,
  mdiFileDocument,

  mdiFilePdfBox,
  mdiFileWord,

  mdiCheck,

  mdiAccount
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
  Modal,
  Form,
  ProgressBar,
  ListGroup,
  Tab,
  Tabs,
  
} from 'react-bootstrap';

interface JobDetail {
  id: number;
  title: string;
  description: string;
  requirements: string;
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  location: string;
  job_type: string;
  experience_level: string;
  department: { name: string };
  deadline: string;
  created_at: string;
  published_at: string;
  view_count: number;
  application_count: number;
  status: string;
  recruiter: {
    name: string;
    email: string;
    company_name?: string;
  };
}

interface CvFile {
  id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  is_active: boolean;
  created_at: string;
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
      errors?: Record<string, string[]>;
    };
  };
}

interface ApplicationFormData {
  job_post_id: number;
  cv_file_id?: number;
  cover_letter: string;
  cv_file: File | null;
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const formatCurrency = (amount: number, unit: string) => {
  if (unit === 'VND') {
    return amount.toLocaleString('vi-VN') + ' VNĐ';
  } else {
    return '$' + amount.toLocaleString('en-US');
  }
};

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

const getFileIcon = (fileType: string) => {
  if (fileType.includes('pdf')) return mdiFilePdfBox;
  if (fileType.includes('word') || fileType.includes('msword')) return mdiFileWord;
  return mdiFileDocument;
};

export default function CandidateJobDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToastContext();
  
  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [cvFiles, setCvFiles] = useState<CvFile[]>([]);
  const [cvLoading, setCvLoading] = useState(false);
  const [formData, setFormData] = useState<ApplicationFormData>({
    job_post_id: id ? parseInt(id) : 0,
    cv_file_id: undefined,
    cover_letter: '',
    cv_file: null
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState('description');

  useEffect(() => {
    if (id) {
      fetchJob(id);
      fetchCvFiles();
    }
  }, [id]);

  const fetchJob = async (jobId: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/job-posts/${jobId}`);
      setJob(res.data.data);
      setFormData(prev => ({
        ...prev,
        job_post_id: res.data.data.id
      }));
    } catch (err: unknown) {
      console.error('Error fetching job:', err);
      const apiError = err as ApiError;
      setError(apiError.response?.data?.message || 'Không tìm thấy tin tuyển dụng');
    } finally {
      setLoading(false);
    }
  };

  const fetchCvFiles = async () => {
    setCvLoading(true);
    try {
      const res = await api.get('/cv-files');
      setCvFiles(res.data.data);
      
      const activeCv = res.data.data.find((cv: CvFile) => cv.is_active);
      if (activeCv) {
        setFormData(prev => ({
          ...prev,
          cv_file_id: activeCv.id
        }));
      }
    } catch (err: unknown) {
      console.error('Error fetching CV files:', err);
    } finally {
      setCvLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.cv_file_id && !formData.cv_file) {
      errors.cv = 'Vui lòng chọn CV hoặc tải lên CV mới';
    }

    if (formData.cover_letter.length > 2000) {
      errors.cover_letter = 'Thư xin việc không được vượt quá 2000 ký tự';
    }

    if (formData.cv_file) {
      const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      const maxSize = 5 * 1024 * 1024;

      if (!validTypes.includes(formData.cv_file.type)) {
        errors.cv_file = 'Chỉ chấp nhận file PDF, DOC, DOCX';
      }

      if (formData.cv_file.size > maxSize) {
        errors.cv_file = 'File không được lớn hơn 5MB';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleApply = async () => {
    if (!validateForm()) {
      return;
    }

    setApplying(true);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append('job_post_id', formData.job_post_id.toString());
      if (formData.cv_file_id) {
        formDataToSend.append('cv_file_id', formData.cv_file_id.toString());
      }
      if (formData.cover_letter) {
        formDataToSend.append('cover_letter', formData.cover_letter);
      }
      if (formData.cv_file) {
        formDataToSend.append('cv_file', formData.cv_file);
      }

      const res = await api.post('/applications/apply', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success(res.data.message || 'Ứng tuyển thành công!');
      setShowApplyModal(false);
      fetchJob(id!);
      navigate('/candidate/applications');
    } catch (err: unknown) {
      console.error('Error applying job:', err);
      const apiError = err as ApiError;
      
      if (apiError.response?.data?.errors) {
        const errors: Record<string, string> = {};
        Object.entries(apiError.response.data.errors).forEach(([key, messages]) => {
          if (Array.isArray(messages)) {
            errors[key] = messages[0];
          } else {
            errors[key] = String(messages);
          }
        });
        setFormErrors(errors);
        toast.error('Vui lòng kiểm tra lại các thông tin đã nhập');
      } else {
        const errorMsg = apiError.response?.data?.message || 'Có lỗi xảy ra khi ứng tuyển';
        toast.error(errorMsg);
      }
    } finally {
      setApplying(false);
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await api.post(`/job-posts/${id}/save`);
      toast.success('Đã lưu vào danh sách quan tâm!');
    } catch (err: unknown) {
      console.error('Error saving job:', err);
      const apiError = err as ApiError;
      toast.error(apiError.response?.data?.message || 'Có lỗi xảy ra khi lưu');
    } finally {
      setSaving(false);
    }
  };

  const getJobTypeText = (type: string) => {
    switch (type) {
      case 'fulltime': return 'Toàn thời gian';
      case 'parttime': return 'Bán thời gian';
      case 'contract': return 'Hợp đồng';
      case 'internship': return 'Thực tập';
      default: return type;
    }
  };

  const getExperienceText = (level: string) => {
    switch (level) {
      case 'intern': return 'Intern/Thực tập sinh';
      case 'fresher': return 'Fresher/Mới tốt nghiệp';
      case 'junior': return 'Junior (1-3 năm)';
      case 'middle': return 'Middle (3-5 năm)';
      case 'senior': return 'Senior (5+ năm)';
      default: return 'Không yêu cầu';
    }
  };

  const getJobTypeVariant = (type: string): string => {
    switch (type) {
      case 'fulltime': return 'primary';
      case 'parttime': return 'info';
      case 'contract': return 'warning';
      case 'internship': return 'success';
      default: return 'secondary';
    }
  };

  const getExperienceVariant = (level: string): string => {
    switch (level) {
      case 'intern': return 'success';
      case 'fresher': return 'info';
      case 'junior': return 'primary';
      case 'middle': return 'warning';
      case 'senior': return 'danger';
      default: return 'secondary';
    }
  };

  if (loading) {
    return (
      <Container className="py-4">
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary"  />
          <h5 className="mt-3">Đang tải thông tin công việc...</h5>
        </div>
      </Container>
    );
  }

  if (error || !job) {
    return (
      <Container className="py-4">
        <Alert variant="danger">
          <Alert.Heading>Đã xảy ra lỗi</Alert.Heading>
          <p>{error || 'Không tìm thấy tin tuyển dụng'}</p>
          <hr />
          <div className="d-flex justify-content-end">
            <Button variant="outline-danger" onClick={() => navigate('/candidate/jobs')}>
              <Icon path={mdiArrowLeft} size={0.8} className="me-2" />
              Quay lại danh sách
            </Button>
          </div>
        </Alert>
      </Container>
    );
  }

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
                  onClick={() => navigate('/candidate/jobs')}
                  className="me-3"
                >
                  <Icon path={mdiArrowLeft} size={0.8} className="me-1" />
                  Quay lại
                </Button>
                <div>
                  <h1 className="h3 mb-1 fw-bold">Chi tiết tin tuyển dụng</h1>
                  <p className="text-muted mb-0">Xem thông tin chi tiết và ứng tuyển ngay</p>
                </div>
              </div>
            </Col>
            <Col md={6} className="text-end">
              <Button
                variant="outline-primary"
                className="me-2"
                onClick={handleSaveDraft}
                disabled={saving}
              >
                {saving ? (
                  <Spinner animation="border" size="sm" className="me-2" />
                ) : (
                  <Icon path={mdiContentSave} size={0.8} className="me-2" />
                )}
                {saving ? 'Đang lưu...' : 'Lưu tin'}
              </Button>
              <Button
                variant="primary"
                onClick={() => setShowApplyModal(true)}
              >
                <Icon path={mdiSend} size={0.8} className="me-2" />
                Ứng tuyển ngay
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Row>
        <Col lg={8}>
          <Card className="border-0 shadow-sm h-100 mb-4">
            <Card.Body>
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <h2 className="fw-bold text-primary mb-2">{job.title}</h2>
                    <div className="d-flex flex-wrap gap-2 mb-3">
                      <Badge bg={getJobTypeVariant(job.job_type)} className="px-3 py-2 fs-6">
                        {getJobTypeText(job.job_type)}
                      </Badge>
                      <Badge bg={getExperienceVariant(job.experience_level)} className="px-3 py-2 fs-6">
                        {getExperienceText(job.experience_level)}
                      </Badge>
                      <Badge bg={job.status === 'published' ? 'success' : 'secondary'} className="px-3 py-2 fs-6">
                        {job.status === 'published' ? 'Đang tuyển' : 'Hết hạn'}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="h4 fw-bold text-primary mb-1">
                      {job.salary_min && job.salary_max 
                        ? `${formatCurrency(job.salary_min, job.salary_unit)} - ${formatCurrency(job.salary_max, job.salary_unit)}`
                        : 'Thỏa thuận'}
                    </div>
                    <small className="text-muted">Mức lương</small>
                  </div>
                </div>

                <Row className="g-3 mb-4">
                  <Col md={6}>
                    <div className="d-flex align-items-center">
                      <div className="bg-primary bg-opacity-10 rounded p-2 me-3">
                        <Icon path={mdiBriefcase} size={1} className="text-primary" />
                      </div>
                      <div>
                        <div className="fw-semibold">{job.department.name}</div>
                        <small className="text-muted">Phòng ban</small>
                      </div>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="d-flex align-items-center">
                      <div className="bg-primary bg-opacity-10 rounded p-2 me-3">
                        <Icon path={mdiMapMarker} size={1} className="text-primary" />
                      </div>
                      <div>
                        <div className="fw-semibold">{job.location || 'Không xác định'}</div>
                        <small className="text-muted">Địa điểm làm việc</small>
                      </div>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="d-flex align-items-center">
                      <div className="bg-primary bg-opacity-10 rounded p-2 me-3">
                        <Icon path={mdiCalendar} size={1} className="text-primary" />
                      </div>
                      <div>
                        <div className="fw-semibold">{formatDate(job.deadline)}</div>
                        <small className="text-muted">Hạn nộp hồ sơ</small>
                      </div>
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="d-flex align-items-center">
                      <div className="bg-primary bg-opacity-10 rounded p-2 me-3">
                        <Icon path={mdiCalendar} size={1} className="text-primary" />
                      </div>
                      <div>
                        <div className="fw-semibold">{formatDate(job.created_at)}</div>
                        <small className="text-muted">Ngày đăng tin</small>
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>

              <Tabs
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || 'description')}
                className="mb-3"
              >
                <Tab eventKey="description" title="Mô tả công việc">
                  <Card className="border-0">
                    <Card.Body className="p-4">
                      <div className="content-box" style={{ lineHeight: '1.8', whiteSpace: 'pre-line' }}>
                        {job.description}
                      </div>
                    </Card.Body>
                  </Card>
                </Tab>
                <Tab eventKey="requirements" title="Yêu cầu công việc">
                  <Card className="border-0">
                    <Card.Body className="p-4">
                      <div className="content-box" style={{ lineHeight: '1.8', whiteSpace: 'pre-line' }}>
                        {job.requirements}
                      </div>
                    </Card.Body>
                  </Card>
                </Tab>
              </Tabs>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="border-0 shadow-sm mb-4">
            <Card.Body>
              <h5 className="fw-bold mb-3 border-bottom pb-3">
                <Icon path={mdiAccountGroup} size={0.9} className="me-2" />
                Thông tin nhà tuyển dụng
              </h5>
              
              <ListGroup variant="flush">
                <ListGroup.Item className="d-flex align-items-center">
                  <Icon path={mdiAccount} size={0.8} className="text-primary me-3" />
                  <div>
                    <div className="fw-semibold">{job.recruiter.company_name || 'Chưa cập nhật'}</div>
                    <small className="text-muted">Tên công ty</small>
                  </div>
                </ListGroup.Item>
                <ListGroup.Item className="d-flex align-items-center">
                  <Icon path={mdiAccount} size={0.8} className="text-primary me-3" />
                  <div>
                    <div className="fw-semibold">{job.recruiter.name}</div>
                    <small className="text-muted">Người liên hệ</small>
                  </div>
                </ListGroup.Item>
                <ListGroup.Item className="d-flex align-items-center">
                  <Icon path={mdiAccount} size={0.8} className="text-primary me-3" />
                  <div>
                    <div className="fw-semibold">{job.recruiter.email}</div>
                    <small className="text-muted">Email liên hệ</small>
                  </div>
                </ListGroup.Item>
              </ListGroup>
            </Card.Body>
          </Card>

          <Card className="border-0 shadow-sm">
            <Card.Body>
              <h5 className="fw-bold mb-3 border-bottom pb-3">
                <Icon path={mdiEye} size={0.9} className="me-2" />
                Thống kê tin tuyển dụng
              </h5>
              
              <Row className="text-center">
                <Col xs={6} className="mb-3">
                  <div className="border rounded p-3 bg-light">
                    <div className="h3 fw-bold text-primary mb-1">{job.view_count}</div>
                    <small className="text-muted">Lượt xem</small>
                  </div>
                </Col>
                <Col xs={6} className="mb-3">
                  <div className="border rounded p-3 bg-light">
                    <div className="h3 fw-bold text-primary mb-1">{job.application_count}</div>
                    <small className="text-muted">Ứng tuyển</small>
                  </div>
                </Col>
              </Row>
              
              <div className="mt-3">
                <div className="d-flex justify-content-between mb-1">
                  <small className="text-muted">Tỉ lệ cạnh tranh</small>
                  <small className="text-muted">
                    {job.view_count > 0 
                      ? Math.round((job.application_count / job.view_count) * 100) 
                      : 0}%
                  </small>
                </div>
                <ProgressBar 
                  now={job.view_count > 0 ? (job.application_count / job.view_count) * 100 : 0} 
                  className="mb-3"
                  variant="primary"
                />
                <small className="text-muted d-block">
                  Còn {Math.max(0, Math.ceil((new Date(job.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} ngày để ứng tuyển
                </small>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Apply Modal */}
      <Modal show={showApplyModal} onHide={() => setShowApplyModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">
            <Icon path={mdiSend} size={0.9} className="me-2" />
            Ứng tuyển: {job.title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">Chọn CV có sẵn:</Form.Label>
              {cvLoading ? (
                <div className="text-center py-3">
                  <Spinner animation="border" size="sm" />
                  <p className="mt-2 text-muted">Đang tải CV...</p>
                </div>
              ) : cvFiles.length > 0 ? (
                <div className="cv-list-container">
                  {cvFiles.map(cv => (
                    <div 
                      key={cv.id}
                      className={`border rounded p-3 mb-2 cursor-pointer ${formData.cv_file_id === cv.id ? 'border-primary bg-primary bg-opacity-10' : 'bg-light'}`}
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          cv_file_id: cv.id,
                          cv_file: null
                        }));
                        setFormErrors(prev => ({ ...prev, cv: '', cv_file: '' }));
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center">
                          <Icon 
                            path={getFileIcon(cv.file_type)} 
                            size={0.9}
                            className={formData.cv_file_id === cv.id ? 'text-primary' : 'text-secondary'}
                          />
                          <div className="ms-3">
                            <div className="fw-semibold">
                              {cv.file_name}
                              {cv.is_active && (
                                <Badge bg="success" className="ms-2">Mặc định</Badge>
                              )}
                            </div>
                            <small className="text-muted">
                              {formatFileSize(cv.file_size)} • {new Date(cv.created_at).toLocaleDateString('vi-VN')}
                            </small>
                          </div>
                        </div>
                        {formData.cv_file_id === cv.id && (
                          <Icon path={mdiCheck} size={0.9} className="text-primary" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Alert variant="info">
                  Bạn chưa có CV nào. Vui lòng tải lên CV mới.
                </Alert>
              )}
              {formErrors.cv && (
                <Form.Text className="text-danger">{formErrors.cv}</Form.Text>
              )}
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">Hoặc tải lên CV mới:</Form.Label>
              <Form.Control
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => {
                  const file = (e.target as HTMLInputElement).files?.[0] || null;
                  setFormData(prev => ({
                    ...prev,
                    cv_file: file,
                    cv_file_id: undefined
                  }));
                  setFormErrors(prev => ({ ...prev, cv: '', cv_file: '' }));
                }}
              />
              {formData.cv_file && (
                <Alert variant="light" className="mt-2">
                  <div className="d-flex align-items-center">
                    <Icon path={getFileIcon(formData.cv_file.type)} size={0.9} className="me-2" />
                    <div>
                      <div className="fw-semibold">{formData.cv_file.name}</div>
                      <small className="text-muted">{formatFileSize(formData.cv_file.size)}</small>
                    </div>
                  </div>
                </Alert>
              )}
              {formErrors.cv_file && (
                <Form.Text className="text-danger">{formErrors.cv_file}</Form.Text>
              )}
              <Form.Text className="text-muted">
                Định dạng: PDF, DOC, DOCX (tối đa 5MB)
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold d-flex justify-content-between">
                <span>Thư xin việc (không bắt buộc):</span>
                <span className="text-muted">{formData.cover_letter.length}/2000</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                value={formData.cover_letter}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, cover_letter: e.target.value }));
                  setFormErrors(prev => ({ ...prev, cover_letter: '' }));
                }}
                placeholder="Viết thư xin việc của bạn tại đây..."
                rows={6}
                maxLength={2000}
              />
              {formErrors.cover_letter && (
                <Form.Text className="text-danger">{formErrors.cover_letter}</Form.Text>
              )}
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowApplyModal(false)} disabled={applying}>
            Hủy
          </Button>
          <Button variant="primary" onClick={handleApply} disabled={applying}>
            {applying ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Icon path={mdiSend} size={0.8} className="me-2" />
                Gửi đơn ứng tuyển
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}