import { useEffect, useState, useCallback } from 'react';
import { Table, Button, Card, Spinner, Container } from 'react-bootstrap';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import Icon from '@mdi/react';
import { mdiCheckCircle, mdiCloseCircle, mdiRefresh } from '@mdi/js';
import AdminLayout from '../../layouts/AdminLayout';

// helper reused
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

interface JobPost {
  id: number;
  title: string;
  department?: { id: number; name: string };
  recruiter?: { id: string; name: string; company_name?: string };
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  location?: string;
  created_at: string;
}

export default function PendingJobPosts() {
  const toast = useToastContext();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/job-posts/pending');
      setJobs(res.data.data.data || []);
    } catch (error) {
      console.error('Failed to fetch pending posts', error);
      toast.error('Không thể tải danh sách tin chờ duyệt');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleApprove = async (id: number) => {
    setActionLoading(id);
    try {
      await api.put(`/admin/job-posts/${id}/approve`);
      toast.success('Duyệt tin thành công');
      fetchJobs();
    } catch (error: unknown) {
      console.error(error);
      const msg =
        typeof error === 'object' && error !== null &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message
          ? (error as { response?: { data?: { message?: string } } }).response!.data!.message!
          : 'Lỗi khi duyệt';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: number) => {
    setActionLoading(id);
    try {
      await api.put(`/admin/job-posts/${id}/reject`);
      toast.success('Từ chối tin thành công');
      fetchJobs();
    } catch (error: unknown) {
      console.error(error);
      const msg =
        typeof error === 'object' && error !== null &&
        'response' in error &&
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message
          ? (error as { response?: { data?: { message?: string } } }).response!.data!.message!
          : 'Lỗi khi từ chối';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <AdminLayout
      
      userName={getUserName()}
      handleLogout={() => { localStorage.clear(); window.location.href = '/login'; }}
      handleRefreshAll={fetchJobs}
      showQuickActions
      showStatsSection={false}
    >
      <Container fluid className="py-3">
        <Card className="shadow-sm">
          <Card.Header className="d-flex justify-content-between align-items-center">
            <Card.Title className="h5 mb-0">Tin tuyển dụng chờ duyệt</Card.Title>
            <Button variant="outline-primary" size="sm" onClick={fetchJobs} disabled={loading}>
              <Icon path={mdiRefresh} size={0.8} />
              <span className="ms-2">Làm mới</span>
            </Button>
          </Card.Header>
          <Card.Body className="p-0">
            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" />
              </div>
            ) : jobs.length === 0 ? (
              <div className="text-center py-5">
                <p className="text-muted">Không có tin chờ duyệt</p>
              </div>
            ) : (
              <Table hover className="mb-0">
                <thead>
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Phòng ban</th>
                    <th>Người đăng</th>
                    <th>Ngày tạo</th>
                    <th className="text-end">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map(job => (
                    <tr key={job.id}>
                      <td>{job.title}</td>
                      <td>{job.department?.name || '-'}</td>
                      <td>{job.recruiter?.name || '-'} ({job.recruiter?.company_name})</td>
                      <td>{new Date(job.created_at).toLocaleDateString()}</td>
                      <td className="text-end">
                        <Button
                          variant="success"
                          size="sm"
                          disabled={!!actionLoading}
                          onClick={() => handleApprove(job.id)}
                          className="me-2"
                        >
                          {actionLoading === job.id ? <Spinner animation="border" size="sm" /> : <Icon path={mdiCheckCircle} size={0.7} />}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={!!actionLoading}
                          onClick={() => handleReject(job.id)}
                        >
                          {actionLoading === job.id ? <Spinner animation="border" size="sm" /> : <Icon path={mdiCloseCircle} size={0.7} />}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      </Container>
    </AdminLayout>
  );
}
