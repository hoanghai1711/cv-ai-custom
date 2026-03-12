/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';
import { 
  mdiArrowLeft,
  mdiUpload,
  mdiFileDocument
} from '@mdi/js';
import { useToastContext } from '../../components/contexts/ToastContext';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Alert,
  Spinner
} from 'react-bootstrap';

export default function UploadCV() {
  const navigate = useNavigate();
  const toast = useToastContext();
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [setAsActive, setSetAsActive] = useState(true);
  const [uploading, setUploading] = useState(false);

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
      
      if (file.size > 5 * 1024 * 1024) {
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
    formData.append('set_as_active', setAsActive.toString());

    setUploading(true);
    try {
      const response = await api.post('/cv-files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success || response.data.successful) {
        toast.success('Upload CV thành công');
        navigate('/candidate/resume');
      } else {
        toast.error(response.data.message || 'Upload thất bại');
      }
    } catch (error: any) {
      console.error('Error uploading CV:', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      
      // Hiển thị error message từ backend
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.errors?.cv_file?.[0] ||
                          'Upload thất bại. Vui lòng thử lại.';
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ];
      
      if (!allowedTypes.includes(file.type)) {
        toast.error('Chỉ chấp nhận file PDF, DOC, DOCX');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Kích thước file tối đa là 5MB');
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <Container className="py-5">
      {/* Back Button */}
      <Row className="mb-4">
        <Col>
          <Button
            variant="link"
            onClick={() => navigate('/candidate/resume')}
            className="text-decoration-none ps-0"
          >
            <Icon path={mdiArrowLeft} size={0.9} className="me-2" />
            <span>Quay lại quản lý CV</span>
          </Button>
        </Col>
      </Row>

      {/* Upload Card */}
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="border-0 shadow-lg">
            <Card.Body className="p-5">
              {/* Header */}
              <div className="text-center mb-5">
                <div className="bg-primary bg-opacity-10 rounded-circle d-inline-flex p-4 mb-4">
                  <Icon path={mdiUpload} size={2} className="text-primary" />
                </div>
                <Card.Title as="h1" className="mb-2">
                  Tải lên CV
                </Card.Title>
                <Card.Text className="text-muted">
                  Upload CV của bạn để bắt đầu ứng tuyển
                </Card.Text>
              </div>

              {/* Upload Area */}
              <Form.Group className="mb-4">
                <Form.Label className="d-block text-center mb-0">
                  <div
                    className="border-2 border-dashed rounded-3 p-5 cursor-pointer bg-light"
                    style={{ borderColor: '#dee2e6' }}
                    onClick={() => document.getElementById('cv-upload')?.click()}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                  >
                    <Icon path={mdiFileDocument} size={3} className="text-muted mb-4" />
                    <p className="mb-2 fs-5">Kéo thả file CV hoặc click để chọn</p>
                    <p className="text-muted mb-0">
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
              </Form.Group>

              {/* Selected File */}
              {selectedFile && (
                <Alert variant="success" className="mb-4">
                  <div className="d-flex align-items-center">
                    <Icon path={mdiFileDocument} size={0.9} className="me-3" />
                    <div>
                      <div className="fw-bold">{selectedFile.name}</div>
                      <div className="text-muted small">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </div>
                    </div>
                  </div>
                </Alert>
              )}

              {/* Set as Active Checkbox */}
              <Form.Group className="mb-5">
                <Form.Check
                  type="checkbox"
                  id="set-as-active"
                  label="Đặt làm CV mặc định"
                  checked={setAsActive}
                  onChange={(e) => setSetAsActive(e.target.checked)}
                  className="mb-2"
                />
                <Form.Text className="text-muted">
                  CV mặc định sẽ được sử dụng tự động khi ứng tuyển
                </Form.Text>
              </Form.Group>

              {/* Buttons */}
              <div className="d-flex gap-3">
                <Button
                  variant="outline-secondary"
                  onClick={() => navigate('/candidate/resume')}
                  disabled={uploading}
                  className="flex-grow-1"
                >
                  Hủy
                </Button>
                <Button
                  variant="primary"
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                  className="flex-grow-1"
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
                    'Tải lên CV'
                  )}
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Inline CSS */}
      <style>
        {`
          .border-dashed {
            border-style: dashed !important;
          }
          
          .cursor-pointer {
            cursor: pointer;
          }
          
          .border-2 {
            border-width: 2px !important;
          }
          
          .transition-all {
            transition: all 0.2s ease;
          }
          
          .bg-light:hover {
            background-color: #f8f9fa !important;
          }
          
          /* Custom drag and drop styles */
          .drag-active {
            border-color: #0d6efd !important;
            background-color: rgba(13, 110, 253, 0.05) !important;
          }
        `}
      </style>
    </Container>
  );
}