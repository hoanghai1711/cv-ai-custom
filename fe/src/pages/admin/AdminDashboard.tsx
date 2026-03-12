
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Table,
  Spinner,
  ProgressBar,
  Stack,
  Alert
} from 'react-bootstrap';
import Icon from '@mdi/react';
import {
  mdiBriefcase,
  mdiAccountGroup,
  mdiDomain,
  mdiCalendarClock,
  mdiChartBar,
  mdiClockOutline,
  mdiAlertCircle,
  mdiEye,
  mdiChevronRight,
} from '@mdi/js';

import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import ChartCard from '../../components/ui/ChartCard';
import QuickActionCard from '../../components/ui/QuickActionCard';
import AdminLayout from '../../layouts/AdminLayout';

// --- Types ---
interface PendingJob {
  id: number;
  title: string;
  company_name: string;
  created_at: string;
  recruiter_name: string;
}

interface SystemStats {
  totalJobs: number;
  totalCompanies: number;
  totalCandidates: number;
  totalRecruiters: number;
  pendingJobs: number;
  interviewsToday: number;
  jobsByStatus: {
    published: number;
    pending: number;
    draft: number;
    rejected: number;
    expired: number;
  };
  recentActivities: Array<{
    id: number;
    type: 'job' | 'user' | 'interview';
    description: string;
    time: string;
  }>;
}

// Helper: lấy tên user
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

export default function AdminDashboard() {
  const toast = useToastContext();

  const [statsLoading, setStatsLoading] = useState(true);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [pendingJobs, setPendingJobs] = useState<PendingJob[]>([]);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [pendingError, setPendingError] = useState<string | null>(null);

  // Fetch data
  useEffect(() => {
    const fetchDashboardData = async () => {
      setStatsLoading(true);
      setPendingLoading(true);
      setStatsError(null);
      setPendingError(null);

      try {
        const [statsResult, pendingResult] = await Promise.allSettled([
          api.get('/dashboard/stats'),
          api.get('/admin/job-posts/pending?limit=5'),
        ]);

        if (statsResult.status === 'fulfilled') {
          const response = statsResult.value;
          if (response.data?.success) {
            const statsData = response.data.data;
            if (statsData && typeof statsData === 'object' && !Array.isArray(statsData)) {
              setStats(statsData as SystemStats);
            } else {
              console.warn('Stats data is not an object, received:', statsData);
              setStats(null);
            }
          } else {
            setStatsError('Không thể tải thống kê');
            toast.error('Không thể tải thống kê');
          }
        } else {
          setStatsError('Lỗi kết nối khi tải thống kê');
          toast.error('Lỗi kết nối khi tải thống kê');
        }

        if (pendingResult.status === 'fulfilled') {
          const response = pendingResult.value;
          if (response.data?.success) {
            const jobsData = response.data.data?.data || response.data.data;
            if (Array.isArray(jobsData)) {
              setPendingJobs(jobsData);
            } else {
              setPendingError('Dữ liệu tin chờ duyệt không hợp lệ');
              toast.error('Dữ liệu tin chờ duyệt không hợp lệ');
            }
          } else {
            setPendingError('Không thể tải danh sách tin chờ duyệt');
            toast.error('Không thể tải danh sách tin chờ duyệt');
          }
        } else {
          setPendingError('Lỗi kết nối khi tải tin chờ duyệt');
          toast.error('Lỗi kết nối khi tải tin chờ duyệt');
        }
      } catch (error) {
        console.error('Unexpected error:', error);
        toast.error('Lỗi không xác định');
      } finally {
        setStatsLoading(false);
        setPendingLoading(false);
      }
    };

    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  const getStatusPercent = (status: keyof SystemStats['jobsByStatus']) => {
    if (!stats) return 0;
    return Math.round((stats.jobsByStatus[status] / stats.totalJobs) * 100) || 0;
  };

  // Dữ liệu cho biểu đồ (chuyển đổi từ stats)
  const chartData = stats
    ? [
        { month: 'Đang hoạt động', applications: stats.jobsByStatus.published },
        { month: 'Chờ duyệt', applications: stats.jobsByStatus.pending },
        { month: 'Bản nháp', applications: stats.jobsByStatus.draft },
        { month: 'Từ chối', applications: stats.jobsByStatus.rejected },
        { month: 'Hết hạn', applications: stats.jobsByStatus.expired },
      ]
    : [];

  const mainLayoutStats = stats
    ? [
        { label: 'Tin tuyển dụng', value: stats.totalJobs, icon: <Icon path={mdiBriefcase} size={1} />, color: '#0d6efd' },
        { label: 'Công ty', value: stats.totalCompanies, icon: <Icon path={mdiDomain} size={1} />, color: '#198754' },
        { label: 'Ứng viên', value: stats.totalCandidates, icon: <Icon path={mdiAccountGroup} size={1} />, color: '#fd7e14' },
        { label: 'Nhà tuyển dụng', value: stats.totalRecruiters, icon: <Icon path={mdiAccountGroup} size={1} />, color: '#6f42c1' },
        { label: 'Chờ duyệt', value: stats.pendingJobs, icon: <Icon path={mdiClockOutline} size={1} />, color: '#ffc107' },
        { label: 'Phỏng vấn hôm nay', value: stats.interviewsToday, icon: <Icon path={mdiCalendarClock} size={1} />, color: '#dc3545' },
      ]
    : [];

  return (
    <AdminLayout
  
      userName={getUserName()}
      handleLogout={handleLogout}
      showWelcomeSection
      showStatsSection={!!stats}
      showQuickActions={false}
      stats={mainLayoutStats}
      statsLoading={statsLoading}
    >
      <Container fluid className="px-0">
        {statsError && (
          <Alert variant="danger" className="mb-4">
            <Icon path={mdiAlertCircle} size={0.8} className="me-2" />
            {statsError}
          </Alert>
        )}

        {stats && (
          <Row className="g-4 mb-4">
            <Col lg={5}>
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-white border-0 pt-4 pb-0">
                  <h5 className="fw-bold mb-0">
                    <Icon path={mdiChartBar} size={0.8} className="me-2 text-primary" />
                    Trạng thái tin tuyển dụng
                  </h5>
                </Card.Header>
                <Card.Body>
                  <div className="mb-3">
                    <Stack direction="horizontal" className="mb-1">
                      <span className="text-muted small">Đang hoạt động</span>
                      <span className="ms-auto fw-semibold">{stats.jobsByStatus.published} ({getStatusPercent('published')}%)</span>
                    </Stack>
                    <ProgressBar now={getStatusPercent('published')} variant="success" />
                  </div>
                  <div className="mb-3">
                    <Stack direction="horizontal" className="mb-1">
                      <span className="text-muted small">Chờ duyệt</span>
                      <span className="ms-auto fw-semibold">{stats.jobsByStatus.pending} ({getStatusPercent('pending')}%)</span>
                    </Stack>
                    <ProgressBar now={getStatusPercent('pending')} variant="warning" />
                  </div>
                  <div className="mb-3">
                    <Stack direction="horizontal" className="mb-1">
                      <span className="text-muted small">Bản nháp</span>
                      <span className="ms-auto fw-semibold">{stats.jobsByStatus.draft} ({getStatusPercent('draft')}%)</span>
                    </Stack>
                    <ProgressBar now={getStatusPercent('draft')} variant="secondary" />
                  </div>
                  <div className="mb-3">
                    <Stack direction="horizontal" className="mb-1">
                      <span className="text-muted small">Bị từ chối</span>
                      <span className="ms-auto fw-semibold">{stats.jobsByStatus.rejected} ({getStatusPercent('rejected')}%)</span>
                    </Stack>
                    <ProgressBar now={getStatusPercent('rejected')} variant="danger" />
                  </div>
                  <div className="mb-3">
                    <Stack direction="horizontal" className="mb-1">
                      <span className="text-muted small">Hết hạn</span>
                      <span className="ms-auto fw-semibold">{stats.jobsByStatus.expired} ({getStatusPercent('expired')}%)</span>
                    </Stack>
                    <ProgressBar now={getStatusPercent('expired')} variant="dark" />
                  </div>
                </Card.Body>
              </Card>
            </Col>
            <Col lg={7}>
              <ChartCard title="Phân bố tin tuyển dụng" data={chartData} />
            </Col>
          </Row>
        )}

        <Card className="border-0 shadow-sm">
          <Card.Header className="bg-white border-0 pt-4 pb-0 d-flex justify-content-between align-items-center">
            <h5 className="fw-bold mb-0">
              <Icon path={mdiClockOutline} size={0.8} className="me-2 text-warning" />
              Tin chờ duyệt gần đây
            </h5>
            <Link to="/admin/job-posts/pending">
              <Button variant="link" size="sm" className="text-decoration-none">
                Xem tất cả <Icon path={mdiChevronRight} size={0.7} />
              </Button>
            </Link>
          </Card.Header>
          <Card.Body className="p-0">
            {pendingLoading ? (
              <div className="text-center py-4">
                <Spinner animation="border" variant="primary" />
              </div>
            ) : pendingError ? (
              <Alert variant="danger" className="m-3">
                <Icon path={mdiAlertCircle} size={0.8} className="me-2" />
                {pendingError}
              </Alert>
            ) : pendingJobs.length === 0 ? (
              <p className="text-center text-muted py-4">Không có tin nào chờ duyệt</p>
            ) : (
              <Table hover className="mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Công ty</th>
                    <th>Người đăng</th>
                    <th>Ngày tạo</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {pendingJobs.map(job => (
                    <tr key={job.id}>
                      <td className="fw-semibold">{job.title}</td>
                      <td>{job.company_name}</td>
                      <td>{job.recruiter_name}</td>
                      <td>{formatDate(job.created_at)}</td>
                      <td>
                        <Link to={`/admin/job-posts/${job.id}`}>
                          <Button variant="outline-primary" size="sm">
                            <Icon path={mdiEye} size={0.7} />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>

        <QuickActionCard userType="admin" />
      </Container>
    </AdminLayout>
  );
}