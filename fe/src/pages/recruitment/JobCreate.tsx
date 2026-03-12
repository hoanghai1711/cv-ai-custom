/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { SuperValidate, type ValidationRules, type ValidationErrors } from '../../Utils/SuperValidate';
import { useToastContext } from '../../components/contexts/ToastContext';
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,

  Spinner
} from 'react-bootstrap';
import RecruitmentLayout from '../../layouts/RecruitmentLayout';

interface Department {
  id: number;
  name: string;
}

interface JobFormData {
  title: string;
  department_id: string;
  description: string;
  requirements: string;
  salary_min: string;
  salary_max: string;
  salary_unit: string;
  location: string;
  job_type: string;
  experience_level: string;
  deadline: string;
  status: string;
}

const JobCreate: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToastContext();
  
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  
  const [formData, setFormData] = useState<JobFormData>({
    title: '',
    department_id: '',
    description: '',
    requirements: '',
    salary_min: '',
    salary_max: '',
    salary_unit: 'VND',
    location: '',
    job_type: 'fulltime',
    experience_level: '',
    deadline: '',
    status: 'draft'
  });

  // Validation schema
  const getValidationSchema = (): ValidationRules => {
    return {
      title: {
        required: true,
        minLength: 5,
        maxLength: SuperValidate.MAX_LENGTH_255,
        displayName: 'Tiêu đề công việc'
      },
      department_id: {
        required: true,
        customValidator: (value) => {
          if (!value) return 'Vui lòng chọn phòng ban';
          return undefined;
        },
        displayName: 'Phòng ban'
      },
      description: {
        required: true,
        minLength: 20,
        maxLength: 5000,
        displayName: 'Mô tả công việc'
      },
      requirements: {
        required: true,
        minLength: 10,
        maxLength: 5000,
        displayName: 'Yêu cầu công việc'
      },
      location: {
        maxLength: SuperValidate.MAX_LENGTH_255,
        displayName: 'Địa điểm làm việc'
      },
      salary_min: {
        customValidator: (value) => {
          if (value && isNaN(Number(value))) {
            return 'Lương tối thiểu phải là số';
          }
          if (value && parseFloat(value) < 0) {
            return 'Lương tối thiểu không được âm';
          }
          return undefined;
        },
        displayName: 'Lương tối thiểu'
      },
      salary_max: {
        customValidator: (value, formData) => {
          if (value && isNaN(Number(value))) {
            return 'Lương tối đa phải là số';
          }
          if (value && parseFloat(value) < 0) {
            return 'Lương tối đa không được âm';
          }
          if (formData?.salary_min && value && parseFloat(value) < parseFloat(formData.salary_min)) {
            return 'Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu';
          }
          return undefined;
        },
        displayName: 'Lương tối đa'
      },
      deadline: {
        required: true,
        customValidator: (value) => {
          if (!value) return 'Vui lòng chọn hạn nộp hồ sơ';
          
          const deadlineDate = new Date(value);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          if (deadlineDate <= today) {
            return 'Hạn nộp phải sau ngày hiện tại';
          }
          
          const oneYearFromNow = new Date();
          oneYearFromNow.setFullYear(today.getFullYear() + 1);
          
          if (deadlineDate > oneYearFromNow) {
            return 'Hạn nộp không được quá 1 năm';
          }
          
          return undefined;
        },
        displayName: 'Hạn nộp hồ sơ'
      },
      experience_level: {
        customValidator: (value) => {
          if (!value) return 'Vui lòng chọn cấp độ kinh nghiệm';
          return undefined;
        },
        displayName: 'Cấp độ kinh nghiệm'
      }
    };
  };

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await api.get('/departments');
      setDepartments(response.data.data || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
      toast.error('Không thể tải danh sách phòng ban');
    }
  }, [toast]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const validateField = (fieldName: string, value: any): string | undefined => {
    const schema = getValidationSchema();
    const rule = schema[fieldName as keyof typeof schema];
    
    if (!rule) return undefined;
    
    return SuperValidate.validateField(fieldName, value, rule, formData);
  };

  const validateForm = (): boolean => {
    const schema = getValidationSchema();
    const validationErrors = SuperValidate.validateForm(formData, schema);
    
    setErrors(validationErrors);
    return !SuperValidate.hasErrors(validationErrors);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (touched[name]) {
      const error = validateField(name, value);
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name } = e.target;
    
    setTouched(prev => ({ ...prev, [name]: true }));
    
    const value = formData[name as keyof typeof formData];
    const error = validateField(name, value);
    setErrors(prev => ({ ...prev, [name]: error }));
  };

  // status parameter may be 'draft' (save as draft) or 'pending' (submit for approval)
  const handleSubmit = async (status: 'draft' | 'pending' | 'published' = 'draft') => {
    const allFields = Object.keys(formData);
    const newTouched: Record<string, boolean> = {};
    allFields.forEach(field => {
      newTouched[field] = true;
    });
    setTouched(newTouched);

    if (!validateForm()) {
      toast.error('Vui lòng kiểm tra lại thông tin');
      
      const firstErrorField = SuperValidate.getFirstErrorField(errors);
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField);
        if (element) {
          element.focus();
        }
      }
      return;
    }

    setLoading(true);
    try {
      const dataToSend = {
        ...formData,
        status,
        deadline: formData.deadline ? new Date(formData.deadline).toISOString().split('T')[0] : '',
        salary_min: formData.salary_min ? parseFloat(formData.salary_min) : null,
        salary_max: formData.salary_max ? parseFloat(formData.salary_max) : null
      };

      const response = await api.post('/job-posts', dataToSend);
      
      if (response.status === 201) {
        const successMessage = status === 'draft' ? 'Đã lưu bản nháp thành công' : 'Đã gửi yêu cầu duyệt — chờ admin phê duyệt';
        toast.success(successMessage);
        
        setTimeout(() => {
          navigate('/recruitment/jobs');
        }, 1500);
      }
    } catch (error: any) {
      console.error('Error creating job post:', error);
      
      if (error.response?.status === 401) {
        toast.error('Phiên đăng nhập đã hết hạn');
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }
      
      if (error.response?.data?.errors) {
        const apiErrors: ValidationErrors = {};
        Object.entries(error.response.data.errors).forEach(([key, messages]) => {
          if (Array.isArray(messages) && messages.length > 0) {
            apiErrors[key] = messages[0];
          }
        });
        
        if (Object.keys(apiErrors).length > 0) {
          setErrors(apiErrors);
          toast.error('Vui lòng kiểm tra lại thông tin');
          return;
        }
      }
      
      toast.error(error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDraft = () => handleSubmit('draft');
  // recruiter 'publishes' means send for approval – backend converts to pending
  const handlePublish = () => handleSubmit('pending');

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const oneYearFromNow = new Date();
    oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
    return oneYearFromNow.toISOString().split('T')[0];
  };

  const getUserName = (): string => {
    try {
      const user = localStorage.getItem('user');
      if (user) {
        const parsedUser = JSON.parse(user);
        return parsedUser.name || 'Người dùng';
      }
    } catch (error) {
      console.error('Error parsing user from localStorage:', error);
    }
    return 'Người dùng';
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    window.location.href = '/login';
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
      <Container className="py-4">
        <Row className="mb-4">
          <Col>
            <h1 className="h2 mb-0">➕ Đăng tin tuyển dụng mới</h1>
          </Col>
        </Row>

        <Card className="shadow-sm">
          <Card.Body className="p-4">
            <Form>
              {/* Basic Information Section */}
              <div className="mb-5">
                <h3 className="h5 mb-4 text-primary border-bottom pb-2">Thông tin cơ bản</h3>
                
                <Row className="mb-4">
                  <Col md={8}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Tiêu đề công việc <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        id="title"
                        name="title"
                        placeholder="VD: Lập trình viên Frontend React"
                        value={formData.title}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        isInvalid={!!errors.title}
                        maxLength={SuperValidate.MAX_LENGTH_255}
                        disabled={loading}
                      />
                      <Form.Text className="text-muted d-flex justify-content-between">
                        <span>{formData.title.length}/{SuperValidate.MAX_LENGTH_255} ký tự</span>
                      </Form.Text>
                      <Form.Control.Feedback type="invalid">
                        {errors.title}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Phòng ban <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        id="department_id"
                        name="department_id"
                        value={formData.department_id}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        isInvalid={!!errors.department_id}
                        disabled={loading || departments.length === 0}
                      >
                        <option value="">-- Chọn phòng ban --</option>
                        {departments.map(dep => (
                          <option key={dep.id} value={dep.id}>
                            {dep.name}
                          </option>
                        ))}
                      </Form.Select>
                      {departments.length === 0 && (
                        <Form.Text className="text-muted">
                          Đang tải danh sách phòng ban...
                        </Form.Text>
                      )}
                      <Form.Control.Feedback type="invalid">
                        {errors.department_id}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>

                <Row className="mb-4">
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Loại công việc</Form.Label>
                      <Form.Select
                        id="job_type"
                        name="job_type"
                        value={formData.job_type}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={loading}
                      >
                        <option value="fulltime">Toàn thời gian</option>
                        <option value="parttime">Bán thời gian</option>
                        <option value="contract">Hợp đồng</option>
                        <option value="internship">Thực tập</option>
                        <option value="remote">Làm việc từ xa</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>
                        Cấp độ kinh nghiệm <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        id="experience_level"
                        name="experience_level"
                        value={formData.experience_level}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        isInvalid={!!errors.experience_level}
                        disabled={loading}
                      >
                        <option value="">-- Chọn cấp độ --</option>
                        <option value="intern">Intern/Thực tập sinh</option>
                        <option value="fresher">Fresher/Mới tốt nghiệp</option>
                        <option value="junior">Junior (1-3 năm)</option>
                        <option value="middle">Middle (3-5 năm)</option>
                        <option value="senior">Senior (5+ năm)</option>
                        <option value="manager">Quản lý</option>
                        <option value="director">Giám đốc</option>
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errors.experience_level}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group className="mb-3">
                  <Form.Label>Địa điểm làm việc</Form.Label>
                  <Form.Control
                    type="text"
                    id="location"
                    name="location"
                    placeholder="VD: Hà Nội, Đà Nẵng, Hoặc Remote"
                    value={formData.location}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={loading}
                    maxLength={SuperValidate.MAX_LENGTH_255}
                  />
                  <Form.Text className="text-muted d-flex justify-content-between">
                    <span>{formData.location.length}/{SuperValidate.MAX_LENGTH_255} ký tự</span>
                  </Form.Text>
                </Form.Group>
              </div>

              {/* Job Description Section */}
              <div className="mb-5">
                <h3 className="h5 mb-4 text-primary border-bottom pb-2">Mô tả công việc</h3>
                
                <Form.Group className="mb-4">
                  <Form.Label>
                    Mô tả công việc <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    id="description"
                    name="description"
                    placeholder="Mô tả chi tiết về công việc, trách nhiệm, quyền lợi..."
                    rows={6}
                    value={formData.description}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    isInvalid={!!errors.description}
                    disabled={loading}
                    maxLength={5000}
                  />
                  <Form.Text className="text-muted d-flex justify-content-between">
                    <span>{formData.description.length}/5000 ký tự</span>
                  </Form.Text>
                  <Form.Control.Feedback type="invalid">
                    {errors.description}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>
                    Yêu cầu công việc <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    id="requirements"
                    name="requirements"
                    placeholder="Các kỹ năng, kinh nghiệm yêu cầu, bằng cấp..."
                    rows={6}
                    value={formData.requirements}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    isInvalid={!!errors.requirements}
                    disabled={loading}
                    maxLength={5000}
                  />
                  <Form.Text className="text-muted d-flex justify-content-between">
                    <span>{formData.requirements.length}/5000 ký tự</span>
                  </Form.Text>
                  <Form.Control.Feedback type="invalid">
                    {errors.requirements}
                  </Form.Control.Feedback>
                </Form.Group>
              </div>

              {/* Salary Information Section */}
              <div className="mb-5">
                <h3 className="h5 mb-4 text-primary border-bottom pb-2">Thông tin lương</h3>
                
                <Row className="mb-4">
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label>Lương tối thiểu</Form.Label>
                      <Form.Control
                        type="number"
                        id="salary_min"
                        name="salary_min"
                        placeholder="VD: 10000000"
                        value={formData.salary_min}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={loading}
                        min="0"
                        step="100000"
                      />
                      <Form.Text className="text-muted">
                        Nhập 0 nếu thỏa thuận
                      </Form.Text>
                    </Form.Group>
                  </Col>
                  
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label>Lương tối đa</Form.Label>
                      <Form.Control
                        type="number"
                        id="salary_max"
                        name="salary_max"
                        placeholder="VD: 20000000"
                        value={formData.salary_max}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        isInvalid={!!errors.salary_max}
                        disabled={loading}
                        min="0"
                        step="100000"
                      />
                      <Form.Text className="text-muted">
                        Nhập 0 nếu không giới hạn
                      </Form.Text>
                      <Form.Control.Feedback type="invalid">
                        {errors.salary_max}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label>Đơn vị tiền tệ</Form.Label>
                      <Form.Select
                        id="salary_unit"
                        name="salary_unit"
                        value={formData.salary_unit}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        disabled={loading}
                      >
                        <option value="VND">VND</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="thỏa_thuận">Thỏa thuận</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>
              </div>

              {/* Other Information Section */}
              <div className="mb-5">
                <h3 className="h5 mb-4 text-primary border-bottom pb-2">Thông tin khác</h3>
                
                <Form.Group className="mb-3">
                  <Form.Label>
                    Hạn nộp hồ sơ <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="date"
                    id="deadline"
                    name="deadline"
                    value={formData.deadline}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    isInvalid={!!errors.deadline}
                    disabled={loading}
                    min={getMinDate()}
                    max={getMaxDate()}
                  />
                  <Form.Text className="text-muted">
                    Hạn nộp phải sau ngày hiện tại và không quá 1 năm
                  </Form.Text>
                  <Form.Control.Feedback type="invalid">
                    {errors.deadline}
                  </Form.Control.Feedback>
                </Form.Group>
              </div>

              {/* Form Actions */}
              <div className="border-top pt-4 mt-4">
                <Row className="justify-content-between">
                  <Col md="auto">
                    <Button
                      variant="secondary"
                      onClick={() => navigate('/recruitment/jobs')}
                      disabled={loading}
                      className="px-4"
                    >
                      Hủy
                    </Button>
                  </Col>
                  <Col md="auto">
                    <div className="d-flex gap-3">
                      <Button
                        variant="outline-primary"
                        onClick={handleSaveDraft}
                        disabled={loading}
                        className="px-4"
                      >
                        {loading ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Đang xử lý...
                          </>
                        ) : (
                          '💾 Lưu nháp'
                        )}
                      </Button>
                      <Button
                        variant="success"
                        onClick={handlePublish}
                        disabled={loading}
                        className="px-4"
                      >
                        {loading ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            Đang đăng...
                          </>
                        ) : (
                          '� Gửi duyệt (chờ phê duyệt) '
                        )}
                      </Button>
                    </div>
                  </Col>
                </Row>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </RecruitmentLayout>
  );
};

export default JobCreate;