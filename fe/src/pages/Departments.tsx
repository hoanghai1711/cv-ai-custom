/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Form, InputGroup, Badge, Spinner, Table, Modal, Button } from 'react-bootstrap';
import Icon from '@mdi/react';
import {
  mdiAccountMultiple,
  mdiMagnify,
  mdiPencil,
  mdiDelete,
  mdiPlus,
  mdiInformation,
  mdiClose,
  mdiArrowLeft,
  
} from '@mdi/js';
import { useToastContext } from '../components/contexts/ToastContext';
import { SuperValidate, type ValidationErrors, type ValidationRules } from '../Utils/SuperValidate';
import api from '../api/api';

import RecruitmentLayout from '../layouts/RecruitmentLayout';

interface Department {
  id: number;
  name: string;
  created_date: string;
  status: string;
  note?: string;
}

interface ApiErrorResponse {
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
}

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

export default function Departments() {
  const navigate = useNavigate();
  const toast = useToastContext();

  // States
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state (Add/Edit)
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingDepartment, setDeletingDepartment] = useState<Department | null>(null);

  // Validation schema
  const getDepartmentSchema = (): ValidationRules => ({
    name: {
      required: true,
      minLength: 2,
      maxLength: 100,
      pattern: SuperValidate.PATTERNS.NO_SPECIAL_CHARS,
      patternMessage: 'Tên phòng ban không được chứa ký tự đặc biệt',
      displayName: 'Tên phòng ban'
    },
    note: {
      maxLength: SuperValidate.MAX_LENGTH_500,
      displayName: 'Ghi chú'
    }
  });

  // Fetch departments
  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/departments');
      setDepartments(res.data.data || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
      const axiosError = error as AxiosError<ApiErrorResponse>;
      if (axiosError.response?.status === 401) {
        toast.error('Phiên đăng nhập đã hết hạn');
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }
      toast.error('Không thể tải danh sách phòng ban');
      // Dữ liệu mẫu cho demo
      setDepartments([
        { id: 1, name: 'Nhân sự', created_date: '28-02-2025', status: 'Hoạt động' },
        { id: 2, name: 'Kế toán', created_date: '16-04-2025', status: 'Hoạt động' },
        { id: 3, name: 'IT', created_date: '18-11-2025', status: 'Khóa' },
        { id: 4, name: 'Marketing', created_date: '28-02-2025', status: 'Hoạt động' },
        { id: 5, name: 'Dịch vụ', created_date: '28-02-2025', status: 'Hoạt động' },
        { id: 6, name: 'Kinh Doanh', created_date: '28-02-2025', status: 'Hoạt động' },
        { id: 7, name: 'Ca chiều', created_date: '05-02-2025', status: 'Hoạt động' },
        { id: 8, name: 'Ca sáng', created_date: '05-02-2025', status: 'Hoạt động' },
      ]);
    } finally {
      setLoading(false);
    }
  }, [toast, navigate]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  // Filter departments
  const filteredDepartments = departments.filter(dept =>
    dept.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Validation helpers
  const validateField = (fieldName: string, value: any): string | undefined => {
    const schema = getDepartmentSchema();
    const rule = schema[fieldName as keyof typeof schema];
    if (!rule) return undefined;
    return SuperValidate.validateField(fieldName, value, rule, { name, note });
  };

  const validateForm = (): boolean => {
    const schema = getDepartmentSchema();
    const validationErrors = SuperValidate.validateForm({ name, note }, schema);
    setErrors(validationErrors);
    return !SuperValidate.hasErrors(validationErrors);
  };

  // Form handlers
  const resetForm = () => {
    setName('');
    setNote('');
    setEditingId(null);
    setErrors({});
    setIsSubmitting(false);
  };

  const handleAddClick = () => {
    resetForm();
    setShowFormModal(true);
  };

  const handleEditClick = (dept: Department) => {
    setEditingId(dept.id);
    setName(dept.name);
    setNote(dept.note || '');
    setErrors({});
    setShowFormModal(true);
  };

  const handleInputChange = (field: 'name' | 'note', value: string) => {
    if (field === 'name') setName(value);
    else setNote(value);

    if (errors[field]) {
      const error = validateField(field, value);
      setErrors(prev => ({ ...prev, [field]: error }));
    }
  };

  const handleBlur = (field: 'name' | 'note') => {
    const value = field === 'name' ? name : note;
    const error = validateField(field, value);
    setErrors(prev => ({ ...prev, [field]: error }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Vui lòng kiểm tra lại thông tin');
      const firstErrorField = SuperValidate.getFirstErrorField(errors);
      if (firstErrorField) {
        const element = document.getElementById(
          firstErrorField === 'name' ? 'departmentName' : 'departmentNote'
        );
        if (element) element.focus();
      }
      return;
    }

    setIsSubmitting(true);
    const departmentData = { name: name.trim(), note: note.trim() };

    try {
      if (editingId) {
        await api.put(`/departments/${editingId}`, departmentData);
        toast.success('Cập nhật phòng ban thành công!');
      } else {
        await api.post('/departments', departmentData);
        toast.success('Thêm phòng ban thành công!');
      }
      resetForm();
      setShowFormModal(false);
      fetchDepartments();
    } catch (error) {
      console.error('Error saving department:', error);
      const axiosError = error as AxiosError<ApiErrorResponse>;
      if (axiosError.response?.status === 401) {
        toast.error('Phiên đăng nhập đã hết hạn');
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }
      if (axiosError.response?.data?.errors) {
        const apiErrors: ValidationErrors = {};
        Object.entries(axiosError.response.data.errors).forEach(([key, messages]) => {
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
      const errorMessage = axiosError.response?.data?.message ||
        axiosError.response?.data?.error ||
        'Có lỗi xảy ra khi lưu phòng ban';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete handlers
  const handleDeleteClick = (dept: Department) => {
    setDeletingDepartment(dept);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingDepartment) return;
    try {
      await api.delete(`/departments/${deletingDepartment.id}`);
      toast.success('Xóa phòng ban thành công!');
      setShowDeleteModal(false);
      fetchDepartments();
    } catch (error) {
      console.error('Error deleting department:', error);
      const axiosError = error as AxiosError<ApiErrorResponse>;
      if (axiosError.response?.status === 401) {
        toast.error('Phiên đăng nhập đã hết hạn');
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }
      const errorMessage = axiosError.response?.data?.message ||
        axiosError.response?.data?.error ||
        'Có lỗi xảy ra khi xóa phòng ban';
      toast.error(errorMessage);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    toast.success('Đăng xuất thành công');
    setTimeout(() => {
      window.location.href = '/login';
    }, 1000);
  };

  // Helper: status badge
  const getStatusBadge = (status: string) => {
    let variant = 'secondary';
    if (status === 'Hoạt động') variant = 'success';
    else if (status === 'Khóa') variant = 'danger';
    return <Badge bg={variant} className="fw-normal px-3 py-1">{status}</Badge>;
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
        {/* Header Card */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <Row className="align-items-center">
              <Col md={6}>
                <div className="d-flex align-items-center">
                  <Button
                    variant="outline-secondary"
                    onClick={() => navigate('/recruitment/dashboard')}
                    className="me-3"
                  >
                    <Icon path={mdiArrowLeft} size={0.8} className="me-1" />
                    Quay lại
                  </Button>
                  <div>
                    <h1 className="h3 mb-1 fw-bold">Quản lý phòng ban</h1>
                    <p className="text-muted mb-0">Tổ chức các phòng ban trong công ty</p>
                  </div>
                </div>
              </Col>
              <Col md={6} className="text-end">
                <Card className="border-0 bg-primary bg-opacity-10 d-inline-block">
                  <Card.Body className="py-2">
                    <div className="d-flex align-items-center">
                      <div className="text-center me-3">
                        <h2 className="mb-0 fw-bold text-primary">{departments.length}</h2>
                        <small className="text-muted">Tổng phòng ban</small>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Filter Card */}
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <h5 className="fw-bold mb-3">
              <Icon path={mdiMagnify} size={0.9} className="me-2" />
              Tìm kiếm
            </h5>
            <Row className="g-3">
              <Col md={6}>
                <InputGroup>
                  <Form.Control
                    type="text"
                    placeholder="Tìm kiếm phòng ban..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <Button variant="outline-secondary" onClick={() => setSearchTerm('')}>
                      <Icon path={mdiClose} size={0.8} />
                    </Button>
                  )}
                </InputGroup>
              </Col>
              <Col md={6} className="d-flex justify-content-end">
                <Button variant="primary" onClick={handleAddClick}>
                  <Icon path={mdiPlus} size={0.8} className="me-2" />
                  Thêm phòng ban
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Table Card */}
        <Card className="border-0 shadow-sm">
          <Card.Body>
            <h5 className="fw-bold mb-3">
              Danh sách phòng ban
              <Badge bg="primary" className="ms-2">
                {filteredDepartments.length} phòng ban
              </Badge>
            </h5>

            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
                <h5 className="mt-3">Đang tải dữ liệu...</h5>
              </div>
            ) : filteredDepartments.length === 0 ? (
              <div className="text-center py-5">
                <Icon path={mdiInformation} size={3} className="text-muted mb-3" />
                <h3 className="mb-3">Không tìm thấy phòng ban</h3>
                <p className="text-muted mb-4">
                  {searchTerm
                    ? 'Hãy thử tìm kiếm với từ khóa khác'
                    : 'Bạn chưa có phòng ban nào'}
                </p>
                {!searchTerm && (
                  <Button variant="primary" onClick={handleAddClick}>
                    <Icon path={mdiPlus} size={0.8} className="me-2" />
                    Thêm phòng ban đầu tiên
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="table-responsive">
                  <Table hover className="mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>#</th>
                        <th>Tên phòng ban</th>
                        <th>Ghi chú</th>
                        <th>Ngày tạo</th>
                        <th>Trạng thái</th>
                        <th>Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDepartments.map((dept, index) => (
                        <tr key={dept.id} className="align-middle">
                          <td>{index + 1}</td>
                          <td className="fw-semibold">{dept.name}</td>
                          <td>
                            <span className="text-muted">{dept.note || '-'}</span>
                          </td>
                          <td>{dept.created_date}</td>
                          <td>{getStatusBadge(dept.status)}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleEditClick(dept)}
                                title="Sửa"
                              >
                                <Icon path={mdiPencil} size={0.7} />
                              </Button>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => handleDeleteClick(dept)}
                                title="Xóa"
                              >
                                <Icon path={mdiDelete} size={0.7} />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
                <div className="text-muted mt-3">
                  Hiển thị {filteredDepartments.length} / {departments.length} phòng ban
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      </Container>

      {/* Modal thêm/sửa phòng ban */}
      <Modal show={showFormModal} onHide={() => setShowFormModal(false)} centered size="lg">
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title>
            <Icon path={mdiAccountMultiple} size={0.9} className="me-2" />
            {editingId ? 'Sửa phòng ban' : 'Thêm phòng ban'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>
                Tên phòng ban <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                id="departmentName"
                type="text"
                value={name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                onBlur={() => handleBlur('name')}
                placeholder="Nhập tên phòng ban"
                isInvalid={!!errors.name}
                maxLength={100}
                disabled={isSubmitting}
              />
              <Form.Text className="text-muted">
                {name.length}/100 ký tự
              </Form.Text>
              <Form.Control.Feedback type="invalid">
                {errors.name}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Ghi chú</Form.Label>
              <Form.Control
                id="departmentNote"
                as="textarea"
                rows={3}
                value={note}
                onChange={(e) => handleInputChange('note', e.target.value)}
                onBlur={() => handleBlur('note')}
                placeholder="Nhập ghi chú (nếu có)"
                isInvalid={!!errors.note}
                maxLength={SuperValidate.MAX_LENGTH_500}
                disabled={isSubmitting}
              />
              <Form.Text className="text-muted">
                {note.length}/{SuperValidate.MAX_LENGTH_500} ký tự
              </Form.Text>
              <Form.Control.Feedback type="invalid">
                {errors.note}
              </Form.Control.Feedback>
            </Form.Group>

            <Row className="mb-3">
              <Col>
                <Form.Label className="text-muted">Ngày tạo</Form.Label>
                <div>{new Date().toLocaleDateString('vi-VN')}</div>
              </Col>
              <Col>
                <Form.Label className="text-muted">Người tạo</Form.Label>
                <div>admin</div>
              </Col>
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowFormModal(false)} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Đang xử lý...' : editingId ? 'Cập nhật' : 'Lưu'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Modal xác nhận xóa */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton className="bg-danger text-white">
          <Modal.Title>
            <Icon path={mdiInformation} size={0.9} className="me-2" />
            Xác nhận xóa
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {deletingDepartment && (
            <>
              <p className="fw-bold">Bạn có chắc chắn muốn xóa phòng ban này?</p>
              <div className="bg-light p-3 rounded mb-3">
                <div className="mb-2">
                  <span className="text-muted">Tên phòng ban:</span>{' '}
                  <span className="fw-semibold">{deletingDepartment.name}</span>
                </div>
                <div className="mb-2">
                  <span className="text-muted">Ngày tạo:</span>{' '}
                  <span>{deletingDepartment.created_date}</span>
                </div>
                <div>
                  <span className="text-muted">Trạng thái:</span>{' '}
                  {getStatusBadge(deletingDepartment.status)}
                </div>
              </div>
              <div className="alert alert-warning mb-0 d-flex align-items-center">
                <Icon path={mdiInformation} size={0.8} className="me-2 flex-shrink-0" />
                <span>Thao tác này không thể hoàn tác. Phòng ban sẽ bị xóa vĩnh viễn.</span>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Hủy
          </Button>
          <Button variant="danger" onClick={handleDeleteConfirm}>
            <Icon path={mdiDelete} size={0.8} className="me-2" />
            Xóa phòng ban
          </Button>
        </Modal.Footer>
      </Modal>
    </RecruitmentLayout>
  );
}