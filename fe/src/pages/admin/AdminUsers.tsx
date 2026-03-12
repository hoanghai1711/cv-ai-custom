import { useEffect, useState, useCallback } from 'react';
import { Table, Button, Card, Spinner, Form, Row, Col, Badge, Container } from 'react-bootstrap';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import AdminLayout from '../../layouts/AdminLayout';

// helper to read user name from localStorage (same as in AdminDashboard)
const getUserName = (): string => {
  try {
    const user = localStorage.getItem('user');
    if (user) {
      const parsed = JSON.parse(user);
      return parsed.name || 'Admin';
    }
  } catch (error) {
    console.warn('Error parsing user from localStorage', error);
  }
  return 'Admin';
};

interface User {
  id: string;
  name: string;
  email: string;
  type: 'candidate' | 'recruiter';
  is_active: number;
  created_at: string;
}

export default function AdminUsers() {
  const toast = useToastContext();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [userType, setUserType] = useState<'all' | 'candidate' | 'recruiter' | 'admin'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(15);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: userType,
        search: searchQuery,
        page: String(page),
        limit: String(limit)
      });
      const res = await api.get(`/admin/users?${params}`);
      if (res.data.data.data) {
        setUsers(res.data.data.data);
        setTotal(res.data.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch users', error);
      toast.error('Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  }, [userType, searchQuery, page, limit, toast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleLock = async (id: string) => {
    setActionLoading(id);
    try {
      await api.put(`/admin/users/${id}/lock`);
      toast.success('Tài khoản đã bị khóa');
      fetchUsers();
    } catch (error: unknown) {
      console.error(error);
      const msg = typeof error === 'object' && error !== null && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message || 'Lỗi khi khóa tài khoản'
        : 'Lỗi khi khóa tài khoản';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnlock = async (id: string) => {
    setActionLoading(id);
    try {
      await api.put(`/admin/users/${id}/unlock`);
      toast.success('Tài khoản đã được mở khóa');
      fetchUsers();
    } catch (error: unknown) {
      console.error(error);
      const msg = typeof error === 'object' && error !== null && 'response' in error
        ? (error as { response?: { data?: { message?: string } } }).response?.data?.message || 'Lỗi khi mở khóa tài khoản'
        : 'Lỗi khi mở khóa tài khoản';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSearch = () => {
    setPage(1);
  };

  const pages = Math.ceil(total / limit);

  return (
    <AdminLayout
     
      userName={getUserName()}
      handleLogout={() => { localStorage.clear(); window.location.href = '/login'; }}
      handleRefreshAll={fetchUsers}
      showQuickActions
      showStatsSection={false}
    >
      <Container fluid className="py-3">
        <Card className="mb-4 border-0 shadow-sm">
          <Card.Header className="bg-primary text-white">
            <Card.Title className="h5 mb-0">Quản lý người dùng</Card.Title>
          </Card.Header>
          <Card.Body>
            <Row className="mb-4 g-3">
              <Col md={3}>
                <Form.Select
                  value={userType}
                  onChange={(e) => {
                    setUserType(e.target.value as 'all' | 'candidate' | 'recruiter');
                    setPage(1);
                  }}
                >
                  <option value="all">Tất cả người dùng</option>
                  <option value="candidate">Ứng viên</option>
                  <option value="recruiter">Nhà tuyển dụng</option>
                  <option value="admin">Quản trị viên</option>
                </Form.Select>
              </Col>
              <Col md={6}>
                <div className="input-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Tìm theo tên hoặc email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <Button variant="outline-secondary" onClick={handleSearch}>
                    <i className="bi bi-search"></i>
                  </Button>
                </div>
              </Col>
              <Col md={3} className="text-end">
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={fetchUsers}
                  disabled={loading}
                >
                  <i className={`bi bi-arrow-clockwise ${loading ? 'spin' : ''}`}></i>
                  <span className="ms-2">Làm mới</span>
                </Button>
              </Col>
            </Row>

            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" />
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-5">
                <p className="text-muted">Không có người dùng</p>
              </div>
            ) : (
              <>
                <div className="table-responsive">
                  <Table hover className="mb-0">
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: '20%' }}>Tên</th>
                        <th style={{ width: '25%' }}>Email</th>
                        <th style={{ width: '12%' }}>Loại</th>
                        <th style={{ width: '13%' }}>Trạng thái</th>
                        <th style={{ width: '15%' }}>Ngày tạo</th>
                        <th style={{ width: '15%' }} className="text-end">Hành động</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(user => (
                        <tr key={user.id}>
                          <td className="fw-semibold">{user.name}</td>
                          <td>{user.email}</td>
                          <td>
                            <Badge bg={
                              user.type === 'candidate' ? 'info' :
                              user.type === 'recruiter' ? 'warning' :
                              'secondary'
                            }>
                              {user.type === 'candidate' ? 'Ứng viên' :
                               user.type === 'recruiter' ? 'Nhà tuyển dụng' :
                               'Admin'}
                            </Badge>
                          </td>
                          <td>
                            <Badge bg={user.is_active ? 'success' : 'danger'}>
                              {user.is_active ? '✓ Hoạt động' : '✕ Bị khóa'}
                            </Badge>
                          </td>
                          <td>{new Date(user.created_at).toLocaleDateString('vi-VN')}</td>
                          <td className="text-end">
                            {user.is_active ? (
                              <Button
                                variant="danger"
                                size="sm"
                                disabled={actionLoading === user.id}
                                onClick={() => handleLock(user.id)}
                                title="Khóa tài khoản"
                              >
                                {actionLoading === user.id ? (
                                  <Spinner animation="border" size="sm" />
                                ) : (
                                  <><i className="bi bi-lock"></i> Khóa</>
                                )}
                              </Button>
                            ) : (
                              <Button
                                variant="success"
                                size="sm"
                                disabled={actionLoading === user.id}
                                onClick={() => handleUnlock(user.id)}
                                title="Mở khóa tài khoản"
                            >
                              {actionLoading === user.id ? (
                                <Spinner animation="border" size="sm" />
                              ) : (
                                <><i className="bi bi-unlock"></i> Mở khóa</>
                              )}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <nav className="mt-4">
                  <ul className="pagination justify-content-center">
                    <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                      <button
                        className="page-link"
                        onClick={() => setPage(page - 1)}
                        disabled={page === 1}
                      >
                        Trước
                      </button>
                    </li>
                    {Array.from({ length: Math.min(pages, 5) }, (_, i) => {
                      const pageNum = Math.max(1, page - 2) + i;
                      if (pageNum > pages) return null;
                      return (
                        <li
                          key={pageNum}
                          className={`page-item ${page === pageNum ? 'active' : ''}`}
                        >
                          <button
                            className="page-link"
                            onClick={() => setPage(pageNum)}
                          >
                            {pageNum}
                          </button>
                        </li>
                      );
                    })}
                    <li className={`page-item ${page === pages ? 'disabled' : ''}`}>
                      <button
                        className="page-link"
                        onClick={() => setPage(page + 1)}
                        disabled={page === pages}
                      >
                        Sau
                      </button>
                    </li>
                  </ul>
                </nav>
              )}

              <div className="mt-3 text-muted small">
                Hiển thị {(page - 1) * limit + 1}-{Math.min(page * limit, total)} của {total} người dùng
              </div>
            </>
          )}
        </Card.Body>
      </Card>
        </Container>
    </AdminLayout>
  );
}
