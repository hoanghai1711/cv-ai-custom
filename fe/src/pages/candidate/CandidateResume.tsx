/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';
import { 
  mdiUpload,
  mdiCheckCircle,
  mdiDelete,
  mdiFileDocument,
  mdiEye,
  mdiStar,
  mdiRefresh,
  mdiPlus,
  mdiRobot,
  mdiDownload,

  mdiAlert
} from '@mdi/js';
import { useToastContext } from '../../components/contexts/ToastContext';
import CandidateLayout from '../../layouts/CandidateLayout';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Modal,
  Form,
  Badge,
  Spinner,
  Alert,

} from 'react-bootstrap';


interface CVFile {
  id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  is_active: boolean;
  parsed_data?: any;
  skills?: string[];
  experience_years?: number;
  education?: any[];
  languages?: any[];
  created_at: string;
  updated_at: string;
}

export default function CandidateResume() {
  const navigate = useNavigate();
  const toast = useToastContext();
  
  const [cvFiles, setCvFiles] = useState<CVFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [setAsActive, setSetAsActive] = useState(true);
  const [parsingCvId, setParsingCvId] = useState<number | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingCvId, setDeletingCvId] = useState<number | null>(null);
  const [deletingCvName, setDeletingCvName] = useState<string>('');

  // Lấy thông tin user từ localStorage
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const fetchCVFiles = async () => {
    setLoading(true);
    try {
      const response = await api.get('/cv-files');
      if (response.data.success || response.data.successful) {
        setCvFiles(response.data.data || []);
      }
    } catch (error: any) {
      console.error('Error fetching CV files:', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      toast.error('Không thể tải danh sách CV');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCVFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error('Chỉ chấp nhận file PDF, DOC, DOCX');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) { // 5MB
        toast.error('Kích thước file tối đa là 5MB');
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Vui lòng chọn file CV');
      return;
    }

    const formData = new FormData();
    formData.append('cv_file', selectedFile);
    formData.append('set_as_active', setAsActive ? '1' : '0');

    setUploading(true);
    try {
      const response = await api.post('/cv-files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success || response.data.successful) {
        toast.success('Upload CV thành công');
        setShowUploadModal(false);
        setSelectedFile(null);
        setSetAsActive(true);
        fetchCVFiles();
      } else {
        toast.error(response.data.message || 'Upload thất bại');
      }
    } catch (error: any) {
      console.error('Error uploading CV:', error);
      
      if (error.response?.status === 422) {
        const errors = error.response.data?.errors;
        if (errors?.set_as_active) {
          toast.error('Giá trị "Đặt làm mặc định" không hợp lệ');
        } else {
          toast.error('Dữ liệu gửi lên không hợp lệ');
        }
        return;
      }
      
      if (error.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      toast.error(error.response?.data?.message || 'Upload thất bại');
    } finally {
      setUploading(false);
    }
  };

  const handleSetActive = async (id: number) => {
    try {
      const response = await api.put(`/cv-files/${id}/set-active`);
      if (response.data.success || response.data.successful) {
        toast.success('Đã đặt CV làm mặc định');
        fetchCVFiles();
      }
    } catch (error: any) {
      console.error('Error setting active CV:', error);
      toast.error(error.response?.data?.message || 'Thao tác thất bại');
    }
  };

  const handleDelete = async (id: number) => {
    const cvToDelete = cvFiles.find(cv => cv.id === id);
    setDeletingCvId(id);
    setDeletingCvName(cvToDelete?.file_name || '');
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    if (!deletingCvId) return;
    
    try {
      const response = await api.delete(`/cv-files/${deletingCvId}`);
      if (response.data.success || response.data.successful) {
        toast.success('Xóa CV thành công');
        fetchCVFiles();
        setShowDeleteConfirm(false);
        setDeletingCvId(null);
        setDeletingCvName('');
      }
    } catch (error: any) {
      console.error('Error deleting CV:', error);
      toast.error(error.response?.data?.message || 'Xóa thất bại');
    }
  };

  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setDeletingCvId(null);
    setDeletingCvName('');
  };

  const handleParseCV = async (id: number) => {
    setParsingCvId(id);
    try {
      const response = await api.post(`/cv-files/${id}/parse`);
      if (response.data.success || response.data.successful) {
        toast.success('Phân tích CV thành công');
        fetchCVFiles();
      }
    } catch (error: any) {
      console.error('Error parsing CV:', error);
      toast.error(error.response?.data?.message || 'Phân tích thất bại');
    } finally {
      setParsingCvId(null);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const downloadCV = (cv: CVFile) => {
    api.get(`/cv-files/${cv.id}/view`, {
      responseType: 'arraybuffer'
    })
    .then(response => {
      const blob = new Blob([response.data], { type: response.headers['content-type'] || 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);
    })
    .catch(error => {
      console.error('Error viewing CV:', error);
      toast.error('Không thể xem CV');
    });
  };

  const downloadCVFile = (cv: CVFile) => {
    api.get(`/cv-files/${cv.id}/download`, {
      responseType: 'blob'
    })
    .then(response => {
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', cv.file_name);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    })
    .catch(error => {
      console.error('Error downloading CV:', error);
      toast.error('Không thể tải xuống CV');
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    toast.success('Đăng xuất thành công');
    navigate('/login');
  };

  return (
    <CandidateLayout
    
      userName={user.name || 'Ứng viên'}
      handleLogout={handleLogout}
      showWelcomeSection={false}
      showSearchBar={false}
      showStatsSection={false}
      showQuickActions={false}
    >
      <Container fluid className="py-4">
        <Row className="mb-4">
          <Col>
            <div className="d-flex justify-content-between align-items-center">
              <h2 className="mb-0">Quản lý CV của tôi</h2>
              <div className="d-flex gap-2">
                <Button 
                  variant="outline-secondary"
                  onClick={fetchCVFiles}
                  disabled={loading}
                >
                  <Icon 
                    path={mdiRefresh} 
                    size={0.8} 
                    className={loading ? 'spin' : ''} 
                  />
                  <span className="ms-2">{loading ? 'Đang tải...' : 'Làm mới'}</span>
                </Button>
                <Button 
                  variant="primary"
                  onClick={() => setShowUploadModal(true)}
                >
                  <Icon path={mdiUpload} size={0.8} />
                  <span className="ms-2">Tải lên CV mới</span>
                </Button>
              </div>
            </div>
          </Col>
        </Row>

        {loading ? (
          <Row>
            <Col>
              <div className="d-flex flex-column gap-3">
                {[1, 2, 3].map(i => (
                  <Card key={i} className="shadow-sm">
                    <Card.Body>
                      <div className="placeholder-glow">
                        <div className="placeholder col-6 mb-2"></div>
                        <div className="placeholder col-8"></div>
                      </div>
                    </Card.Body>
                  </Card>
                ))}
              </div>
            </Col>
          </Row>
        ) : cvFiles.length === 0 ? (
          <Row>
            <Col>
              <Card className="text-center shadow-sm border-0">
                <Card.Body className="py-5">
                  <div className="mb-4">
                    <Icon path={mdiFileDocument} size={4} className="text-muted" />
                  </div>
                  <h3 className="mb-2">Chưa có CV nào</h3>
                  <p className="text-muted mb-4">
                    Hãy tải lên CV đầu tiên của bạn để bắt đầu ứng tuyển
                  </p>
                  <Button 
                    variant="primary"
                    size="lg"
                    onClick={() => setShowUploadModal(true)}
                  >
                    <Icon path={mdiUpload} size={0.8} />
                    <span className="ms-2">Tải lên CV đầu tiên</span>
                  </Button>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        ) : (
          <>
            <Row className="mb-4">
              <Col>
                <div className="d-flex flex-column gap-3">
                  {cvFiles.map(cv => (
                    <Card key={cv.id} className="shadow-sm hover-shadow">
                      <Card.Body>
                        <Row className="align-items-center">
                          <Col md={8}>
                            <div className="d-flex align-items-center mb-2">
                              <Icon path={mdiFileDocument} size={0.9} className="text-primary me-2" />
                              <h5 className="mb-0 me-3">{cv.file_name}</h5>
                              {cv.is_active && (
                                <Badge bg="warning" className="d-flex align-items-center">
                                  <Icon path={mdiStar} size={0.6} className="me-1" />
                                  Mặc định
                                </Badge>
                              )}
                            </div>
                            <div className="d-flex flex-wrap gap-3 text-muted small">
                              <span>{cv.file_type}</span>
                              <span>{formatFileSize(cv.file_size)}</span>
                              <span>Tải lên: {formatDate(cv.created_at)}</span>
                            </div>
                            
                            {cv.parsed_data && (
                              <div className="mt-3 pt-3 border-top">
                                <h6 className="mb-2">Thông tin từ CV:</h6>
                                <Row>
                                  {cv.skills && cv.skills.length > 0 && (
                                    <Col xs={12} className="mb-2">
                                      <strong>Kỹ năng:</strong>
                                      <div className="d-flex flex-wrap gap-1 mt-1">
                                        {cv.skills.map((skill, index) => (
                                          <Badge key={index} bg="info" className="me-1 mb-1">
                                            {skill}
                                          </Badge>
                                        ))}
                                      </div>
                                    </Col>
                                  )}
                                  {cv.experience_years && (
                                    <Col xs={12}>
                                      <strong>Kinh nghiệm:</strong>
                                      <span className="ms-2">{cv.experience_years} năm</span>
                                    </Col>
                                  )}
                                </Row>
                              </div>
                            )}
                          </Col>
                          <Col md={4}>
                            <div className="d-flex flex-wrap gap-2 justify-content-md-end">
                              {!cv.is_active && (
                                <Button 
                                  variant="outline-primary"
                                  size="sm"
                                  onClick={() => handleSetActive(cv.id)}
                                  className="d-flex align-items-center"
                                >
                                  <Icon path={mdiCheckCircle} size={0.8} />
                                  <span className="ms-1 d-none d-md-inline">Đặt mặc định</span>
                                </Button>
                              )}
                              <Button 
                                variant="outline-secondary"
                                size="sm"
                                onClick={() => downloadCV(cv)}
                                className="d-flex align-items-center"
                              >
                                <Icon path={mdiEye} size={0.8} />
                                <span className="ms-1 d-none d-md-inline">Xem</span>
                              </Button>
                              <Button 
                                variant="outline-success"
                                size="sm"
                                onClick={() => downloadCVFile(cv)}
                                className="d-flex align-items-center"
                                title="Tải xuống CV"
                              >
                                <Icon path={mdiDownload} size={0.8} />
                                <span className="ms-1 d-none d-md-inline">Tải về</span>
                              </Button>
                              <Button 
                                variant="outline-info"
                                size="sm"
                                onClick={() => handleParseCV(cv.id)}
                                disabled={parsingCvId === cv.id}
                                className="d-flex align-items-center"
                              >
                                <Icon path={mdiRobot} size={0.8} />
                                <span className="ms-1 d-none d-md-inline">
                                  {parsingCvId === cv.id ? 'Đang phân tích...' : 'Phân tích AI'}
                                </span>
                              </Button>
                              <Button 
                                variant="outline-danger"
                                size="sm"
                                onClick={() => handleDelete(cv.id)}
                                className="d-flex align-items-center"
                              >
                                <Icon path={mdiDelete} size={0.8} />
                                <span className="ms-1 d-none d-md-inline">Xóa</span>
                              </Button>
                            </div>
                          </Col>
                        </Row>
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              </Col>
            </Row>

            <Row>
              <Col>
                <Card className="shadow-sm">
                  <Card.Body>
                    <h5 className="mb-3">Thao tác nhanh</h5>
                    <Row className="g-3">
                      <Col md={6}>
                        <Card 
                          className="h-100 border-primary cursor-pointer hover-shadow"
                          onClick={() => navigate('/candidate/resume/create')}
                          style={{ cursor: 'pointer' }}
                        >
                          <Card.Body className="d-flex align-items-center">
                            <div className="bg-primary rounded p-3 me-3">
                              <Icon path={mdiPlus} size={1.2} className="text-white" />
                            </div>
                            <div>
                              <h6 className="mb-1">Tạo CV với AI</h6>
                              <p className="text-muted small mb-0">
                                Thiết kế CV chuyên nghiệp với trí tuệ nhân tạo
                              </p>
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                      <Col md={6}>
                        <Card 
                          className="h-100 border-primary cursor-pointer hover-shadow"
                          onClick={() => navigate('/candidate/profile/edit')}
                          style={{ cursor: 'pointer' }}
                        >
                          <Card.Body className="d-flex align-items-center">
                            <div className="bg-primary rounded p-3 me-3">
                              <Icon path={mdiFileDocument} size={1.2} className="text-white" />
                            </div>
                            <div>
                              <h6 className="mb-1">Cập nhật hồ sơ</h6>
                              <p className="text-muted small mb-0">
                                Hoàn thiện thông tin cá nhân
                              </p>
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Container>

      {/* Upload Modal */}
      <Modal show={showUploadModal} onHide={() => {
        setShowUploadModal(false);
        setSelectedFile(null);
      }} centered>
        <Modal.Header closeButton>
          <Modal.Title>Tải lên CV mới</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-4">
              <Form.Label className="d-block text-center">
                <div 
                  className="border-2 border-dashed rounded p-5 cursor-pointer bg-light"
                  style={{ borderColor: '#dee2e6' }}
                  onClick={() => document.getElementById('cv-upload')?.click()}
                >
                  <Icon path={mdiUpload} size={2} className="text-muted mb-3" />
                  <p className="mb-1">Kéo thả file CV hoặc click để chọn</p>
                  <p className="text-muted small mb-0">
                    Hỗ trợ: PDF, DOC, DOCX (tối đa 5MB)
                  </p>
                </div>
              </Form.Label>
              <Form.Control
                type="file"
                id="cv-upload"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                className="d-none"
              />
              {selectedFile && (
                <Alert variant="info" className="mt-3">
                  <div className="d-flex align-items-center">
                    <Icon path={mdiFileDocument} size={0.8} className="me-2" />
                    <span>{selectedFile.name}</span>
                  </div>
                </Alert>
              )}
            </Form.Group>
            
            <Form.Check className="mb-3">
              <Form.Check.Input
                type="checkbox"
                checked={setAsActive}
                onChange={(e) => setSetAsActive(e.target.checked)}
              />
              <Form.Check.Label>
                <span>Đặt làm CV mặc định</span>
                <div className="form-text">
                  CV mặc định sẽ được sử dụng khi ứng tuyển
                </div>
              </Form.Check.Label>
            </Form.Check>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button 
            variant="secondary"
            onClick={() => {
              setShowUploadModal(false);
              setSelectedFile(null);
            }}
            disabled={uploading}
          >
            Hủy
          </Button>
          <Button 
            variant="primary"
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
          >
            {uploading ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  role="status"
                  aria-hidden="true"
                  className="me-2"
                />
                Đang tải lên...
              </>
            ) : (
              <>
                <Icon path={mdiUpload} size={0.8} className="me-2" />
                Tải lên
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal show={showDeleteConfirm} onHide={cancelDelete} centered>
        <Modal.Header closeButton className="bg-danger text-white">
          <Modal.Title className="d-flex align-items-center">
            <Icon path={mdiAlert} size={1} className="me-2" />
            Xác nhận xóa CV
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>Bạn có chắc chắn muốn xóa CV này?</p>
          <Alert variant="light" className="border-start border-primary border-3">
            <strong>CV: {deletingCvName}</strong>
          </Alert>
          <p className="text-danger small mb-0">
            <Icon path={mdiAlert} size={0.8} className="me-1" />
            Thao tác này không thể hoàn tác.
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={cancelDelete}>
            Hủy
          </Button>
          <Button variant="danger" onClick={confirmDelete}>
            <Icon path={mdiDelete} size={0.8} className="me-2" />
            Xác nhận xóa
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Thêm CSS inline cho spin animation và hover effects */}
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
          
          .border-dashed {
            border-style: dashed !important;
          }
        `}
      </style>
    </CandidateLayout>
  );
}