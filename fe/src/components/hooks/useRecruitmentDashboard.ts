import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';

// ==================== Types ====================

export interface JobPost {
  id: number;
  title: string;
  description: string;
  requirements: string;
  location: string;
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  job_type: string;
  experience_level: string;
  status: string;
  deadline: string;
  created_at: string;
  updated_at: string;
  recruiter_id: string;
  department_id: number;
  application_count: number;
  view_count: number;
  department?: {
    id: number;
    name: string;
  };
  recruiter?: {
    id: string;
    name: string;
    email: string;
    company_name?: string;
  };
}

export interface ApplicationRecord {
  id: number;
  job_post_id: number;
  candidate_id: number;
  status: string;
  applied_at: string;
  feedback: string | null;
  cv_file_id: number | null;
  scheduled_at: string | null;
  interview_type: string | null;
  meeting_link: string | null;
  location: string | null;
  candidate_response: string | null;
  candidate?: {
    id: number;
    name: string;
    email: string;
  };
  job_post?: {
    id: number;
    title: string;
    company_name?: string;
    location: string;
    salary_min: number;
    salary_max: number;
    job_type: string;
    recruiter_id: string;
    department_id: number;
    deadline: string;
    recruiter?: {
      id: string;
      name: string;
      email: string;
      company_name?: string;
    };
  };
}

export interface Interview {
  id: number;
  application_id: number;
  scheduled_at: string;
  interview_type: string;
  meeting_link: string | null;
  location: string | null;
  application?: ApplicationRecord;
}

export interface RecruitmentStats {
  // values returned from backend may use slightly different keys;
  // we include all possible properties to avoid ts errors
  total_job_posts?: number;
  total_posts?: number;
  active_job_posts?: number;
  active_posts?: number;
  total_applications?: number;
  pending_applications?: number;
  interviews_scheduled?: number;
  offers_sent?: number;
  total_views?: number;
}

export interface StatItem {
  label: string;
  value: number;
  icon: string;
  color: string;
  suffix?: string;
}

// ==================== API Response Types ====================

interface BaseApiResponse {
  successful?: boolean;
  success?: boolean;
  message: string;
  data?: unknown;
}

interface StatsResponse extends BaseApiResponse {
  data: RecruitmentStats;
}

interface JobPostsApiResponse extends BaseApiResponse {
  data?: JobPost[] | {
    data: JobPost[];
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
}

interface ApplicationsApiResponse extends BaseApiResponse {
  data?: ApplicationRecord[] | {
    data: ApplicationRecord[];
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
}

interface InterviewsApiResponse extends BaseApiResponse {
  data?: Interview[] | {
    data: Interview[];
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
}

interface ApiError {
  response?: {
    status?: number;
    data?: {
      message?: string;
    };
  };
}

// ==================== Helper Functions ====================

const isSuccessfulResponse = (response: BaseApiResponse): boolean => {
  return response?.successful === true || response?.success === true;
};

const extractDataFromResponse = <T>(responseData: unknown): T[] => {
  if (!responseData) return [];

  const data = responseData as Record<string, unknown>;

  // Check for nested 'data.data' which is common for paginated results
  if (data.data && typeof data.data === 'object' && Array.isArray((data.data as Record<string, unknown>).data)) {
    return (data.data as Record<string, unknown>).data as T[];
  }

  // Check if 'data' directly contains the array
  if (Array.isArray(data.data)) {
    return data.data as T[];
  }

  // If responseData itself is an array
  if (Array.isArray(responseData)) {
    return responseData as T[];
  }

  return [];
};

// ==================== Main Hook ====================

export const useRecruitmentDashboard = () => {
  const navigate = useNavigate();
  const toast = useToastContext();

  // State
  const [userName, setUserName] = useState('Nhà tuyển dụng');
  const [stats, setStats] = useState<StatItem[]>([
    { label: 'Tin tuyển dụng hoạt động', value: 0, icon: 'mdiFileDocument', color: 'var(--color-primary-500)' },
    { label: 'Đơn ứng tuyển chờ xét', value: 0, icon: 'mdiClock', color: 'var(--color-warning-600)' },
    { label: 'Lịch phỏng vấn', value: 0, icon: 'mdiCalendarCheck', color: 'var(--color-primary-700)' },
    { label: 'Lượt xem', value: 0, icon: 'mdiEye', color: 'var(--color-info-600)' }
  ]);

  const [recentJobPosts, setRecentJobPosts] = useState<JobPost[]>([]);
  const [pendingApplications, setPendingApplications] = useState<ApplicationRecord[]>([]);
  const [upcomingInterviews, setUpcomingInterviews] = useState<Interview[]>([]);

  // analytics data for charts
  const [dailyApps, setDailyApps] = useState<{ date: string; count: number }[]>([]);
  const [statusDist, setStatusDist] = useState<{ status: string; count: number }[]>([]);
  const [topJobs, setTopJobs] = useState<{ id: number; title: string; applications: number }[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [activities, setActivities] = useState<{ id: number; message: string; time: string; type?: any }[]>([]);

  // Loading states
  const [jobsLoading, setJobsLoading] = useState(false);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [interviewsLoading, setInterviewsLoading] = useState(false);

  const isMountedRef = useRef(true);
  const hasFetchedInitialDataRef = useRef(false);
  const isLoggingOutRef = useRef(false);

  // Memoized checkAuth function
  const checkAuth = useCallback((): boolean => {
    if (isLoggingOutRef.current) {
      return false;
    }

    const token = localStorage.getItem('access_token');
    const user = localStorage.getItem('user');

    if (!token || !user) {
      toast.error('Vui lòng đăng nhập để tiếp tục');
      navigate('/login');
      return false;
    }

    try {
      const userData = JSON.parse(user);
      if (!userData || !userData.id || !userData.email) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Thông tin người dùng không hợp lệ');
        navigate('/login');
        return false;
      }

      // Check if user is recruiter (admin)
      if (userData.is_admin !== 1) {
        toast.error('Bạn không có quyền truy cập trang này');
        navigate('/login');
        return false;
      }

      setUserName(userData.name || userData.email || 'Nhà tuyển dụng');
      return true;
    } catch (error) {
      console.error('Auth error:', error);
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      toast.error('Lỗi xác thực người dùng');
      navigate('/login');
      return false;
    }
  }, [navigate, toast]);

  // Memoized fetch functions
  const fetchStats = useCallback(async () => {
    if (!isMountedRef.current) return;
    setStatsLoading(true);

    try {
      const response = await api.get<StatsResponse>('/recruiter/stats');
      
      if (isSuccessfulResponse(response.data)) {
        const statsData = response.data.data as RecruitmentStats;

        setStats([
          { 
            label: 'Tin tuyển dụng hoạt động', 
            // support both naming conventions
            value: statsData.active_posts ?? statsData.active_job_posts ?? statsData.total_posts ?? 0, 
            icon: '', 
            color: 'var(--color-primary-500)'
          },
          { 
            label: 'Đơn ứng tuyển chờ xét', 
            value: statsData.pending_applications ?? statsData.total_applications ?? 0, 
            icon: '', 
            color: 'var(--color-warning-600)'
          },
          { 
            label: 'Lịch phỏng vấn', 
            value: statsData.interviews_scheduled ?? 0, 
            icon: '', 
            color: 'var(--color-primary-700)'
          },
          { 
            label: 'Lượt xem', 
            value: statsData.total_views ?? 0, 
            icon: '', 
            color: 'var(--color-info-600)'
          }
        ]);
      } else {
        console.warn('Stats API response not successful:', response.data.message);
      }
    } catch (error: unknown) {
      console.error('Error fetching stats:', error);
      
      const apiError = error as ApiError;
      if (apiError.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      if (!toast.isActive('fetch-stats-error')) {
        toast.error('Không thể tải thống kê. Vui lòng thử lại sau.', { toastId: 'fetch-stats-error' });
      }
    } finally {
      if (isMountedRef.current) setStatsLoading(false);
    }
  }, [toast, navigate]);

  const fetchRecentJobPosts = useCallback(async () => {
    if (!isMountedRef.current) return;
    setJobsLoading(true);

    try {
      const response = await api.get<JobPostsApiResponse>('/recruiter/job-posts', {
        params: { per_page: 5 }
      });
      
      if (isSuccessfulResponse(response.data)) {
        const jobs = extractDataFromResponse<JobPost>(response.data);
        setRecentJobPosts(jobs);
      } else {
        setRecentJobPosts([]);
      }
    } finally {
      if (isMountedRef.current) setJobsLoading(false);
    }
  }, []);

  const fetchPendingApplications = useCallback(async () => {
    if (!isMountedRef.current) return;
    setApplicationsLoading(true);

    try {
      const response = await api.get<ApplicationsApiResponse>('/recruiter/applications', {
        params: { per_page: 10, status: 'pending' }
      });
      
      if (isSuccessfulResponse(response.data)) {
        const applications = extractDataFromResponse<ApplicationRecord>(response.data);
        const sortedApps = [...applications].sort((a, b) =>
          new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
        ).slice(0, 5);
        setPendingApplications(sortedApps);
      } else {
        setPendingApplications([]);
      }
    } catch (error: unknown) {
      console.error('Error fetching applications:', error);
      
      const apiError = error as ApiError;
      if (apiError.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      toast.error('Không thể tải đơn ứng tuyển. Vui lòng thử lại sau.');
      setPendingApplications([]);
    } finally {
      if (isMountedRef.current) setApplicationsLoading(false);
    }
  }, [toast, navigate]);

  const fetchUpcomingInterviews = useCallback(async () => {
    if (!isMountedRef.current) return;
    setInterviewsLoading(true);

    try {
      const response = await api.get<InterviewsApiResponse>('/recruiter/interviews/upcoming');
      
      if (isSuccessfulResponse(response.data)) {
        const interviews = extractDataFromResponse<Interview>(response.data);
        setUpcomingInterviews(interviews);
      } else {
        setUpcomingInterviews([]);
      }
    } catch (error: unknown) {
      console.error('Error fetching interviews:', error);
      
      const apiError = error as ApiError;
      if (apiError.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      toast.error('Không thể tải lịch phỏng vấn. Vui lòng thử lại sau.');
      setUpcomingInterviews([]);
    } finally {
      if (isMountedRef.current) setInterviewsLoading(false);
    }
  }, [toast, navigate]);

  // analytics data for charts and recent activity
  const fetchAnalytics = useCallback(async () => {
    if (!isMountedRef.current) return;
    try {
      const res = await api.get('/recruiter/analytics');
      if (res.data?.success && res.data.data) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const d = res.data.data as any;
        setDailyApps(d.daily_apps || []);
        setStatusDist(d.status_dist || []);
        setTopJobs(d.top_jobs || []);
        setActivities(d.activities || []);
      }
    } catch (e) {
      console.warn('Analytics endpoint not available', e);
    }
  }, []);

  // Initial data fetching
  useEffect(() => {
    isMountedRef.current = true;
    
    if (isLoggingOutRef.current) {
      return;
    }
    
    const isAuthenticated = checkAuth();
    
    if (!isAuthenticated) return;
    if (!hasFetchedInitialDataRef.current) {
      hasFetchedInitialDataRef.current = true;
      const fetchData = async () => {
        try {
          await Promise.all([
            fetchStats(),
            fetchRecentJobPosts(),
            fetchPendingApplications(),
            fetchUpcomingInterviews(),
            fetchAnalytics()
          ]);
        } catch (error) {
          console.error('Error fetching initial data:', error);
        }
      };
      fetchData();
    }

    return () => {
      isMountedRef.current = false;
    };
  }, [checkAuth, fetchStats, fetchRecentJobPosts, fetchPendingApplications, fetchUpcomingInterviews, fetchAnalytics]);

  // Memoized utility functions
  const formatDate = useCallback((dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  }, []);

  const formatSalary = useCallback((min: number, max: number, unit: string) => {
    if (!min && !max) return 'Thương lượng';
    
    const formatNumber = (num: number) => {
      if (unit === 'năm' || unit === 'year') {
        return `${(num / 1000000).toFixed(1)} triệu`;
      }
      if (unit === 'tháng' || unit === 'month') {
        return `${(num / 1000000).toFixed(1)} triệu`;
      }
      return num.toLocaleString('vi-VN');
    };
    
    return `${formatNumber(min)} - ${formatNumber(max)}/${unit}`;
  }, []);

  const calculateDaysAgo = useCallback((dateString: string): string => {
    if (!dateString) return '';
    try {
      const postedDate = new Date(dateString);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - postedDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 0) return 'Hôm nay';
      if (diffDays === 1) return 'Hôm qua';
      if (diffDays < 7) return `${diffDays} ngày trước`;
      if (diffDays < 30) return `${Math.floor(diffDays / 7)} tuần trước`;
      return `${Math.floor(diffDays / 30)} tháng trước`;
    } catch {
      return '';
    }
  }, []);

  const getStatusText = useCallback((status: string) => {
    const statusMap: Record<string, string> = {
      'pending': 'Chờ duyệt',
      'reviewing': 'Đang xem xét',
      'interviewed': 'Đã phỏng vấn',
      'offered': 'Đã gửi đề nghị',
      'accepted': 'Đã chấp nhận',
      'rejected': 'Từ chối'
    };
    return statusMap[status.toLowerCase()] || status;
  }, []);

  const getStatusBadgeClass = useCallback((status: string): string => {
    const classMap: Record<string, string> = {
      'pending': 'badge-pending',
      'reviewing': 'badge-reviewing',
      'interviewed': 'badge-interviewed',
      'offered': 'badge-offered',
      'accepted': 'badge-accepted',
      'rejected': 'badge-rejected'
    };
    return classMap[status.toLowerCase()] || 'badge-default';
  }, []);

  const getJobTypeText = useCallback((jobType: string): string => {
    switch (jobType.toLowerCase()) {
      case 'full_time': return 'Toàn thời gian';
      case 'part_time': return 'Bán thời gian';
      case 'contract': return 'Hợp đồng';
      case 'internship': return 'Thực tập';
      default: return jobType;
    }
  }, []);

  // Event handlers
  const handleLogout = useCallback(() => {
    isLoggingOutRef.current = true;
    const token = localStorage.getItem('access_token');
    
    if (token) {
      api.post('/logout', {}, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }).then(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.success('Đăng xuất thành công', 1000);
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 500);
      }).catch((error) => {
        console.error('Logout error:', error);
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.success('Đăng xuất thành công', 1000);
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 500);
      });
    } else {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      toast.success('Đăng xuất thành công', 1000);
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 500);
    }
  }, [toast, navigate]);

  const handleRefreshAll = useCallback(() => {
    Promise.all([
      fetchStats(),
      fetchRecentJobPosts(),
      fetchPendingApplications(),
      fetchUpcomingInterviews(),
      fetchAnalytics()
    ])
      .then(() => toast.success('Đã cập nhật tất cả dữ liệu'))
      .catch((error) => {
        console.error('Error refreshing data:', error);
        toast.error('Có lỗi xảy ra khi cập nhật dữ liệu');
      });
  }, [fetchStats, fetchRecentJobPosts, fetchPendingApplications, fetchUpcomingInterviews, fetchAnalytics, toast]);

  return {
    // State
    userName,
    stats,
    recentJobPosts,
    pendingApplications,
    upcomingInterviews,
    dailyApps,
    statusDist,
    topJobs,
    activities,
    
    // Loading states
    statsLoading,
    jobsLoading,
    applicationsLoading,
    interviewsLoading,

    // Handlers
    handleLogout,
    handleRefreshAll,
    
    // Fetch functions
    fetchStats,
    fetchRecentJobPosts,
    fetchPendingApplications,
    fetchUpcomingInterviews,
    
    // Utilities
    formatDate,
    formatSalary,
    calculateDaysAgo,
    getStatusText,
    getStatusBadgeClass,
    getJobTypeText
  };
};
