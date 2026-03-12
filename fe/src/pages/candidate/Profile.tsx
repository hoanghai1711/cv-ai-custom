/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';
import {
  mdiAccount,
  mdiEmail,
  mdiPhone,
  mdiMapMarker,
  mdiCalendar,
  mdiGenderMaleFemale,
  mdiSchool,
  mdiBriefcase,
  mdiStar,
  mdiPencil,
  mdiCheck,
  mdiClose,
  mdiUpload,
  mdiFileDocument,
  mdiLinkedin,
  mdiGithub,
  mdiWeb,
  mdiFileSearch,
  mdiChevronRight,
} from '@mdi/js';
import { useToastContext } from '../../components/contexts/ToastContext';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Badge,
  ProgressBar,
  ListGroup,
  Spinner,
  Alert,
  InputGroup,
  Modal,
  Tab,
  Tabs,
  Tooltip,
  OverlayTrigger,
} from 'react-bootstrap';

interface CandidateProfile {
  id: number;
  user_id: number;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  date_of_birth: string | null;
  gender: 'male' | 'female' | 'other' | null;
  education_level: string | null;
  university: string | null;
  major: string | null;
  graduation_year: number | null;
  current_job: string | null;
  years_of_experience: number;
  skills: string | null;
  desired_position: string | null;
  desired_location: string | null;
  desired_salary: number | null;
  desired_job_type: string | null;
  experience_level: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  bio: string | null;
  profile_picture: string | null;
  created_at: string;
  updated_at: string;
  skills_array?: string[];
}

interface CVFile {
  id: number;
  file_name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  is_active: boolean;
  uploaded_at: string;
}

export default function CandidateProfile() {
  const navigate = useNavigate();
  const toast = useToastContext();

  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [cvFiles, setCvFiles] = useState<CVFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<CandidateProfile>>({});
  const [skillsInput, setSkillsInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [cvToDelete, setCvToDelete] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('personal');

  const checkAuth = useCallback(() => {
    const token = localStorage.getItem('access_token');
    const user = localStorage.getItem('user');

    if (!token || !user) {
      toast.error('Vui lòng đăng nhập để tiếp tục');
      navigate('/login');
      return false;
    }
    return true;
  }, [navigate, toast]);

  const fetchProfile = useCallback(async () => {
    if (!checkAuth()) return;

    setLoading(true);
    try {
      const response = await api.get('/candidate/profile');
      if (response.data.success) {
        const profileData = response.data.data;
        setProfile(profileData);
        setFormData(profileData);
        
        const skills = profileData.skills_array || 
                      (profileData.skills ? profileData.skills.split(',') : []);
        setSkillsInput(skills.join(', '));
        
        const cvResponse = await api.get('/cv-files');
        if (cvResponse.data.success) {
          setCvFiles(cvResponse.data.data || []);
        }
      }
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      if (error.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      toast.error('Không thể tải thông tin hồ sơ');
    } finally {
      setLoading(false);
    }
  }, [checkAuth, navigate, toast]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSaveProfile = async () => {
    try {
      const skillsArray = skillsInput.split(',')
        .map(s => s.trim())
        .filter(s => s);
      
      const dataToSend = {
        ...formData,
        skills: skillsArray.join(',')
      };

      const response = await api.put('/candidate/profile', dataToSend);
      if (response.data.success) {
        setProfile(response.data.data);
        setIsEditing(false);
        toast.success('Cập nhật hồ sơ thành công');
        
        const updatedSkills = response.data.data.skills_array || 
                            (response.data.data.skills ? response.data.data.skills.split(',') : []);
        setSkillsInput(updatedSkills.join(', '));
      }
    } catch (error: any) {
      console.error('Error saving profile:', error);
      toast.error(error.response?.data?.message || 'Cập nhật hồ sơ thất bại');
    }
  };

  const handleUploadCV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.doc') && !file.name.toLowerCase().endsWith('.docx')) {
      toast.error('Chỉ chấp nhận file PDF hoặc Word');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File không được vượt quá 5MB');
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('cv_file', file);

    try {
      const response = await api.post('/cv-files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data.success) {
        const newCV = response.data.data;
        setCvFiles(prev => [newCV, ...prev]);
        toast.success('Upload CV thành công');
        fetchProfile();
      }
    } catch (error: any) {
      console.error('Error uploading CV:', error);
      toast.error(error.response?.data?.message || 'Upload CV thất bại');
    } finally {
      setIsUploading(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleSetActiveCV = async (cvId: number) => {
    try {
      await api.put(`/cv-files/${cvId}/set-active`);
      
      setCvFiles(prev => prev.map(cv => ({
        ...cv,
        is_active: cv.id === cvId
      })));
      
      toast.success('Đã đặt CV làm mặc định');
    } catch (error: any) {
      console.error('Error setting active CV:', error);
      toast.error('Cập nhật CV thất bại');
    }
  };

  const handleDeleteCV = async (cvId: number) => {
    try {
      await api.delete(`/cv-files/${cvId}`);
      setCvFiles(prev => prev.filter(cv => cv.id !== cvId));
      toast.success('Đã xóa CV');
      setShowDeleteConfirm(false);
    } catch (error: any) {
      console.error('Error deleting CV:', error);
      toast.error('Xóa CV thất bại');
    }
  };

  const calculateProfileCompletion = () => {
    if (!profile) return 0;

    let completion = 0;
    const fields = [
      'full_name',
      'phone',
      'address',
      'date_of_birth',
      'gender',
      'education_level',
      'university',
      'major',
      'current_job',
      'desired_position',
      'desired_location',
      'skills'
    ];

    fields.forEach(field => {
      if (field === 'skills') {
        if (skillsInput.trim()) completion += 8.33;
      } else if ((profile as any)[field]) {
        completion += 8.33;
      }
    });

    return Math.round(completion);
  };

  const getJobSuggestions = async () => {
    try {
      const response = await api.get('/candidate/profile/job-suggestions');
      if (response.data.success) {
        navigate('/candidate/jobs', { 
          state: { 
            filteredJobs: response.data.data,
            fromProfile: true 
          } 
        });
      }
    } catch (error: any) {
      console.error('Error getting job suggestions:', error);
      toast.error('Không thể lấy gợi ý công việc');
    }
  };

  if (loading) {
    return (
      <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
        <div className="text-center">
          <Spinner animation="border" variant="primary" />
          <p className="mt-3 text-muted">Đang tải thông tin hồ sơ...</p>
        </div>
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
                  onClick={() => navigate('/candidate/dashboard')}
                  className="me-3"
                >
                  <Icon path={mdiChevronRight} size={0.8} style={{ transform: 'rotate(180deg)' }} />
                </Button>
                <div>
                  <h1 className="h3 mb-1 fw-bold">Hồ sơ cá nhân</h1>
                  <p className="text-muted mb-0">Quản lý thông tin cá nhân và nghề nghiệp</p>
                </div>
              </div>
            </Col>
            <Col md={6} className="text-end">
              <Button
                variant="primary"
                onClick={() => getJobSuggestions()}
                className="me-2"
              >
                <Icon path={mdiFileSearch} size={0.8} className="me-1" />
                Xem việc phù hợp
              </Button>
              {isEditing ? (
                <>
                  <Button variant="success" onClick={handleSaveProfile} className="me-2">
                    <Icon path={mdiCheck} size={0.8} className="me-1" />
                    Lưu thay đổi
                  </Button>
                  <Button variant="secondary" onClick={() => setIsEditing(false)}>
                    <Icon path={mdiClose} size={0.8} className="me-1" />
                    Hủy
                  </Button>
                </>
              ) : (
                <Button variant="primary" onClick={() => setIsEditing(true)}>
                  <Icon path={mdiPencil} size={0.8} className="me-1" />
                  Chỉnh sửa hồ sơ
                </Button>
              )}
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Profile Completion */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={8}>
              <h5 className="fw-bold mb-2">Hoàn thiện hồ sơ</h5>
              <p className="text-muted mb-2">
                Hoàn thiện hồ sơ để nhận được gợi ý công việc phù hợp nhất
              </p>
              <ProgressBar now={calculateProfileCompletion()} className="mb-2" style={{ height: '10px' }} />
            </Col>
            <Col md={4} className="text-end">
              <h2 className="fw-bold text-primary mb-0">{calculateProfileCompletion()}%</h2>
              <p className="text-muted">Độ hoàn thiện</p>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Row>
        <Col lg={3} className="mb-4">
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="text-center mb-4">
                {profile?.profile_picture ? (
                  <img 
                    src={profile.profile_picture} 
                    alt="Profile" 
                    className="rounded-circle mb-3" 
                    style={{ width: '120px', height: '120px', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="bg-light rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                       style={{ width: '120px', height: '120px' }}>
                    <Icon path={mdiAccount} size={3} className="text-secondary" />
                  </div>
                )}
                <h5 className="fw-bold">{profile?.full_name || 'Chưa cập nhật'}</h5>
                <p className="text-muted mb-0">{profile?.current_job || 'Chưa cập nhật công việc'}</p>
              </div>

              <Tabs
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k || 'personal')}
                className="flex-column mb-3 border-bottom-0"
                fill
              >
                <Tab eventKey="personal" title={
                  <span className="d-flex align-items-center">
                    <Icon path={mdiAccount} size={0.8} className="me-2" />
                    Thông tin cá nhân
                  </span>
                } />
                <Tab eventKey="skills" title={
                  <span className="d-flex align-items-center">
                    <Icon path={mdiStar} size={0.8} className="me-2" />
                    Kỹ năng & CV
                  </span>
                } />
                <Tab eventKey="career" title={
                  <span className="d-flex align-items-center">
                    <Icon path={mdiBriefcase} size={0.8} className="me-2" />
                    Sự nghiệp
                  </span>
                } />
                <Tab eventKey="preferences" title={
                  <span className="d-flex align-items-center">
                    <Icon path={mdiFileSearch} size={0.8} className="me-2" />
                    Mong muốn
                  </span>
                } />
              </Tabs>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={9}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              {/* Personal Information Tab */}
              {activeTab === 'personal' && (
                <div>
                  <h5 className="fw-bold mb-4 border-bottom pb-3">
                    <Icon path={mdiAccount} size={0.9} className="me-2" />
                    Thông tin cá nhân
                  </h5>
                  
                  <Row className="mb-3">
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Họ và tên</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="full_name"
                            value={formData.full_name || ''}
                            onChange={handleInputChange}
                            placeholder="Nhập họ và tên"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.full_name || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">
                          <Icon path={mdiEmail} size={0.7} className="me-1" />
                          Email
                        </Form.Label>
                        <p className="form-control-plaintext border rounded p-2 bg-light">
                          {profile?.email || 'Chưa cập nhật'}
                        </p>
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">
                          <Icon path={mdiPhone} size={0.7} className="me-1" />
                          Số điện thoại
                        </Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="phone"
                            value={formData.phone || ''}
                            onChange={handleInputChange}
                            placeholder="Nhập số điện thoại"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.phone || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">
                          <Icon path={mdiMapMarker} size={0.7} className="me-1" />
                          Địa chỉ
                        </Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="address"
                            value={formData.address || ''}
                            onChange={handleInputChange}
                            placeholder="Nhập địa chỉ"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.address || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">
                          <Icon path={mdiCalendar} size={0.7} className="me-1" />
                          Ngày sinh
                        </Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="date"
                            name="date_of_birth"
                            value={formData.date_of_birth || ''}
                            onChange={handleInputChange}
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.date_of_birth 
                              ? new Date(profile.date_of_birth).toLocaleDateString('vi-VN')
                              : 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">
                          <Icon path={mdiGenderMaleFemale} size={0.7} className="me-1" />
                          Giới tính
                        </Form.Label>
                        {isEditing ? (
                          <Form.Select
                            name="gender"
                            value={formData.gender || ''}
                            onChange={handleInputChange}
                          >
                            <option value="">Chọn giới tính</option>
                            <option value="male">Nam</option>
                            <option value="female">Nữ</option>
                            <option value="other">Khác</option>
                          </Form.Select>
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.gender === 'male' ? 'Nam' : 
                             profile?.gender === 'female' ? 'Nữ' : 
                             profile?.gender === 'other' ? 'Khác' : 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>

                    <Col md={12} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Giới thiệu bản thân</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            as="textarea"
                            name="bio"
                            value={formData.bio || ''}
                            onChange={handleInputChange}
                            placeholder="Giới thiệu ngắn gọn về bản thân, kinh nghiệm, mục tiêu nghề nghiệp..."
                            rows={4}
                          />
                        ) : (
                          <div className="border rounded p-3 bg-light">
                            {profile?.bio || 'Chưa có giới thiệu nào. Hãy thêm một vài dòng về bản thân!'}
                          </div>
                        )}
                      </Form.Group>
                    </Col>
                  </Row>

                  <h6 className="fw-bold mt-4 mb-3">Liên kết mạng xã hội</h6>
                  <Row>
                    <Col md={4} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold d-flex align-items-center">
                          <Icon path={mdiLinkedin} size={0.8} className="me-2" />
                          LinkedIn
                        </Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="url"
                            name="linkedin_url"
                            value={formData.linkedin_url || ''}
                            onChange={handleInputChange}
                            placeholder="https://linkedin.com/in/username"
                          />
                        ) : (
                          <div className="d-flex align-items-center">
                            {profile?.linkedin_url ? (
                              <a 
                                href={profile.linkedin_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="btn btn-outline-primary btn-sm"
                              >
                                LinkedIn Profile
                              </a>
                            ) : (
                              <span className="text-muted">Chưa cập nhật</span>
                            )}
                          </div>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={4} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold d-flex align-items-center">
                          <Icon path={mdiGithub} size={0.8} className="me-2" />
                          GitHub
                        </Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="url"
                            name="github_url"
                            value={formData.github_url || ''}
                            onChange={handleInputChange}
                            placeholder="https://github.com/username"
                          />
                        ) : (
                          <div className="d-flex align-items-center">
                            {profile?.github_url ? (
                              <a 
                                href={profile.github_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="btn btn-outline-dark btn-sm"
                              >
                                GitHub Profile
                              </a>
                            ) : (
                              <span className="text-muted">Chưa cập nhật</span>
                            )}
                          </div>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={4} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold d-flex align-items-center">
                          <Icon path={mdiWeb} size={0.8} className="me-2" />
                          Portfolio
                        </Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="url"
                            name="portfolio_url"
                            value={formData.portfolio_url || ''}
                            onChange={handleInputChange}
                            placeholder="https://portfolio.com"
                          />
                        ) : (
                          <div className="d-flex align-items-center">
                            {profile?.portfolio_url ? (
                              <a 
                                href={profile.portfolio_url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="btn btn-outline-info btn-sm"
                              >
                                Portfolio
                              </a>
                            ) : (
                              <span className="text-muted">Chưa cập nhật</span>
                            )}
                          </div>
                        )}
                      </Form.Group>
                    </Col>
                  </Row>
                </div>
              )}

              {/* Skills & CV Tab */}
              {activeTab === 'skills' && (
                <div>
                  <h5 className="fw-bold mb-4 border-bottom pb-3">
                    <Icon path={mdiStar} size={0.9} className="me-2" />
                    Kỹ năng & CV
                  </h5>
                  
                  <div className="mb-5">
                    <h6 className="fw-bold mb-3">Kỹ năng</h6>
                    {isEditing ? (
                      <Form.Group>
                        <Form.Label>Kỹ năng của bạn (phân cách bằng dấu phẩy)</Form.Label>
                        <Form.Control
                          as="textarea"
                          value={skillsInput}
                          onChange={(e) => setSkillsInput(e.target.value)}
                          placeholder="Nhập kỹ năng, phân cách bằng dấu phẩy. Ví dụ: HTML, CSS, JavaScript, React"
                          rows={3}
                        />
                        <Form.Text className="text-muted">
                          Phân cách kỹ năng bằng dấu phẩy (,)
                        </Form.Text>
                      </Form.Group>
                    ) : (
                      <div>
                        {skillsInput ? (
                          <div className="d-flex flex-wrap gap-2">
                            {skillsInput.split(',').map((skill, index) => (
                              skill.trim() && (
                                <Badge key={index} bg="primary" pill className="px-3 py-2">
                                  {skill.trim()}
                                </Badge>
                              )
                            ))}
                          </div>
                        ) : (
                          <Alert variant="info">
                            Chưa có kỹ năng nào được thêm. Hãy thêm kỹ năng để tăng cơ hội việc làm!
                          </Alert>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <h6 className="fw-bold mb-3 d-flex justify-content-between align-items-center">
                      <span>CV của tôi</span>
                      <div>
                        <input
                          type="file"
                          id="cv-upload"
                          accept=".pdf,.doc,.docx"
                          onChange={handleUploadCV}
                          style={{ display: 'none' }}
                          disabled={isUploading}
                        />
                        <label htmlFor="cv-upload">
                          <Button variant="outline-primary" as="span" disabled={isUploading}>
                            {isUploading ? (
                              <>
                                <Spinner animation="border" size="sm" className="me-2" />
                                Đang upload...
                              </>
                            ) : (
                              <>
                                <Icon path={mdiUpload} size={0.8} className="me-2" />
                                Upload CV mới
                              </>
                            )}
                          </Button>
                        </label>
                      </div>
                    </h6>
                    
                    <p className="text-muted mb-3">Hỗ trợ PDF, Word (tối đa 5MB)</p>
                    
                    {cvFiles.length === 0 ? (
                      <Alert variant="light" className="text-center py-5">
                        <Icon path={mdiFileDocument} size={3} className="text-muted mb-3" />
                        <h5>Chưa có CV nào</h5>
                        <p>Upload CV đầu tiên của bạn để bắt đầu ứng tuyển</p>
                      </Alert>
                    ) : (
                      <ListGroup>
                        {cvFiles.map(cv => (
                          <ListGroup.Item 
                            key={cv.id} 
                            className={`d-flex justify-content-between align-items-center ${cv.is_active ? 'border-primary' : ''}`}
                          >
                            <div className="d-flex align-items-center">
                              <Icon path={mdiFileDocument} size={1} className="me-3 text-primary" />
                              <div>
                                <h6 className="mb-1 fw-bold">{cv.file_name}</h6>
                                <small className="text-muted">
                                  Upload: {new Date(cv.uploaded_at).toLocaleDateString('vi-VN')} • 
                                  {(cv.file_size / 1024 / 1024).toFixed(2)} MB
                                </small>
                              </div>
                            </div>
                            <div className="d-flex gap-2">
                              {cv.is_active && (
                                <Badge bg="success">Mặc định</Badge>
                              )}
                              <OverlayTrigger
                                placement="top"
                                overlay={<Tooltip>Xem CV</Tooltip>}
                              >
                                <a 
                                  href={cv.file_path} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="btn btn-outline-primary btn-sm"
                                >
                                  <Icon path={mdiFileDocument} size={0.7} />
                                </a>
                              </OverlayTrigger>
                              {!cv.is_active && (
                                <Button
                                  variant="outline-success"
                                  size="sm"
                                  onClick={() => handleSetActiveCV(cv.id)}
                                >
                                  Đặt mặc định
                                </Button>
                              )}
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => {
                                  setCvToDelete(cv.id);
                                  setShowDeleteConfirm(true);
                                }}
                              >
                                Xóa
                              </Button>
                            </div>
                          </ListGroup.Item>
                        ))}
                      </ListGroup>
                    )}
                  </div>
                </div>
              )}

              {/* Career Information Tab */}
              {activeTab === 'career' && (
                <div>
                  <h5 className="fw-bold mb-4 border-bottom pb-3">
                    <Icon path={mdiBriefcase} size={0.9} className="me-2" />
                    Thông tin nghề nghiệp
                  </h5>
                  
                  <Row>
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Công việc hiện tại</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="current_job"
                            value={formData.current_job || ''}
                            onChange={handleInputChange}
                            placeholder="Ví dụ: Frontend Developer"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.current_job || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Số năm kinh nghiệm</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="number"
                            name="years_of_experience"
                            value={formData.years_of_experience || 0}
                            onChange={handleInputChange}
                            min="0"
                            max="50"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.years_of_experience ? `${profile.years_of_experience} năm` : 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">
                          <Icon path={mdiSchool} size={0.7} className="me-1" />
                          Trình độ học vấn
                        </Form.Label>
                        {isEditing ? (
                          <Form.Select
                            name="education_level"
                            value={formData.education_level || ''}
                            onChange={handleInputChange}
                          >
                            <option value="">Chọn trình độ</option>
                            <option value="high_school">Trung học phổ thông</option>
                            <option value="intermediate">Trung cấp</option>
                            <option value="college">Cao đẳng</option>
                            <option value="university">Đại học</option>
                            <option value="master">Thạc sĩ</option>
                            <option value="phd">Tiến sĩ</option>
                          </Form.Select>
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.education_level || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Trường đại học</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="university"
                            value={formData.university || ''}
                            onChange={handleInputChange}
                            placeholder="Tên trường đại học"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.university || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Chuyên ngành</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="major"
                            value={formData.major || ''}
                            onChange={handleInputChange}
                            placeholder="Tên chuyên ngành"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.major || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Năm tốt nghiệp</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="number"
                            name="graduation_year"
                            value={formData.graduation_year || ''}
                            onChange={handleInputChange}
                            min="1900"
                            max={new Date().getFullYear()}
                            placeholder="Ví dụ: 2023"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.graduation_year || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                  </Row>
                </div>
              )}

              {/* Preferences Tab */}
              {activeTab === 'preferences' && (
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3">
                    <h5 className="fw-bold mb-0">
                      <Icon path={mdiFileSearch} size={0.9} className="me-2" />
                      Mong muốn công việc
                    </h5>
                    <Button variant="primary" onClick={() => getJobSuggestions()}>
                      <Icon path={mdiFileSearch} size={0.8} className="me-2" />
                      Tìm việc phù hợp
                    </Button>
                  </div>
                  
                  <Row>
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Vị trí mong muốn</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="desired_position"
                            value={formData.desired_position || ''}
                            onChange={handleInputChange}
                            placeholder="Ví dụ: Frontend Developer, Product Manager"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.desired_position || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Địa điểm làm việc</Form.Label>
                        {isEditing ? (
                          <Form.Control
                            type="text"
                            name="desired_location"
                            value={formData.desired_location || ''}
                            onChange={handleInputChange}
                            placeholder="Ví dụ: Hà Nội, TP.HCM"
                          />
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.desired_location || 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Mức lương mong muốn (VND)</Form.Label>
                        {isEditing ? (
                          <InputGroup>
                            <Form.Control
                              type="number"
                              name="desired_salary"
                              value={formData.desired_salary || ''}
                              onChange={handleInputChange}
                              placeholder="Ví dụ: 15000000"
                            />
                            <InputGroup.Text>VND</InputGroup.Text>
                          </InputGroup>
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.desired_salary 
                              ? `${profile.desired_salary.toLocaleString()} VND` 
                              : 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Loại công việc</Form.Label>
                        {isEditing ? (
                          <Form.Select
                            name="desired_job_type"
                            value={formData.desired_job_type || ''}
                            onChange={handleInputChange}
                          >
                            <option value="">Chọn loại công việc</option>
                            <option value="fulltime">Toàn thời gian</option>
                            <option value="parttime">Bán thời gian</option>
                            <option value="contract">Hợp đồng</option>
                            <option value="internship">Thực tập</option>
                            <option value="remote">Làm việc từ xa</option>
                          </Form.Select>
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.desired_job_type === 'fulltime' ? 'Toàn thời gian' :
                             profile?.desired_job_type === 'parttime' ? 'Bán thời gian' :
                             profile?.desired_job_type === 'contract' ? 'Hợp đồng' :
                             profile?.desired_job_type === 'internship' ? 'Thực tập' :
                             profile?.desired_job_type === 'remote' ? 'Làm việc từ xa' :
                             'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                    
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label className="fw-semibold">Cấp bậc kinh nghiệm</Form.Label>
                        {isEditing ? (
                          <Form.Select
                            name="experience_level"
                            value={formData.experience_level || ''}
                            onChange={handleInputChange}
                          >
                            <option value="">Chọn cấp bậc</option>
                            <option value="intern">Intern/Thực tập sinh</option>
                            <option value="fresher">Fresher/Mới tốt nghiệp</option>
                            <option value="junior">Junior/Nhân viên</option>
                            <option value="middle">Middle/Chuyên viên</option>
                            <option value="senior">Senior/Chuyên viên cao cấp</option>
                            <option value="manager">Manager/Quản lý</option>
                            <option value="director">Director/Giám đốc</option>
                          </Form.Select>
                        ) : (
                          <p className="form-control-plaintext border rounded p-2 bg-light">
                            {profile?.experience_level 
                              ? profile.experience_level.charAt(0).toUpperCase() + profile.experience_level.slice(1)
                              : 'Chưa cập nhật'}
                          </p>
                        )}
                      </Form.Group>
                    </Col>
                  </Row>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteConfirm} onHide={() => setShowDeleteConfirm(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Xác nhận xóa CV</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Bạn có chắc chắn muốn xóa CV này không? Hành động này không thể hoàn tác.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
            Hủy
          </Button>
          <Button 
            variant="danger" 
            onClick={() => cvToDelete && handleDeleteCV(cvToDelete)}
          >
            Xóa CV
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}