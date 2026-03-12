/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';

export interface JobSuggestion {
  id: number;
  title: string;
  company_name?: string;
  location: string;
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  job_type: string;
  match_percentage?: number;
  posted_at?: string;
  deadline: string;
  application_count?: number;
  description?: string;
  requirements?: string;
  recruiter_id?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
  view_count?: number;
  experience_level?: string;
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

export interface Application {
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
  job_post?: {
    id: number;
    title: string;
    company_name: string;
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
  cv_file?: {
    id: number;
    file_name: string;
    file_path: string;
    is_active: boolean;
  };
}

export interface CandidateStats {
  applications: number;
  interviews: number;
  accepted: number;
  cv_count: number;
}

export interface StatItem {
  label: string;
  value: number;
  icon: string;
  color: string;
  suffix?: string;
}

interface BaseApiResponse {
  successful?: boolean;
  success?: boolean;
  message: string;
  data?: unknown;
}

interface ApplicationsApiResponse extends BaseApiResponse {
  data?: {
    current_page?: number;
    data?: Application[];
    total?: number;
    per_page?: number;
    last_page?: number;
  } | Application[];
}



interface JobSuggestionsResponse extends BaseApiResponse {
  data?: JobSuggestion[] | {
    data: JobSuggestion[];
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
}

interface StatsResponse extends BaseApiResponse {
  data: CandidateStats;
}

// Interface cho lỗi API
interface ApiError {
  response?: {
    status?: number;
    data?: {
      message?: string;
    };
  };
}
export interface StatItem {
  label: string;
  value: number;
  icon: string;
  color: string;
  suffix?: string;
  change?: number; // Thêm thuộc tính này
}
const isSuccessfulResponse = (response: BaseApiResponse): boolean => {
  return response?.successful === true || response?.success === true;
};

const extractJobsFromResponse = (responseData: unknown): JobSuggestion[] => {
  if (!responseData) return [];

  const data = responseData as Record<string, unknown>;

  // Check for nested 'data.data' which is common for paginated results where 'data' itself is an object
  if (data.data && typeof data.data === 'object' && Array.isArray((data.data as Record<string, unknown>).data)) {
    return (data.data as Record<string, unknown>).data as JobSuggestion[];
  }

  // Check if 'data' directly contains the array of jobs
  if (Array.isArray(data.data)) {
    return data.data as JobSuggestion[];
  }
  
  // If responseData itself is an array (less common for paginated API but good to have)
  if (Array.isArray(responseData)) {
    return responseData as JobSuggestion[];
  }

  return [];
};


export const useCandidateDashboard = () => {
  const navigate = useNavigate();
  const toast = useToastContext();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState<StatItem[]>([
    { label: 'Đơn đã nộp', value: 0, icon: 'mdiFileDocument', color: 'var(--color-primary-500)' },
    { label: 'Đang chờ duyệt', value: 0, icon: 'mdiClock', color: 'var(--color-warning-600)' },
    { label: 'Lịch phỏng vấn', value: 0, icon: 'mdiCalendarCheck', color: 'var(--color-primary-700)' },
    { label: 'Đơn được chấp nhận', value: 0, icon: 'mdiCheckCircle', color: 'var(--color-success-600)' }
  ]);

  const [suggestedJobs, setSuggestedJobs] = useState<JobSuggestion[]>([]);
  const [recentApplications, setRecentApplications] = useState<Application[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);

  const [userName, setUserName] = useState('Ứng viên');
  const [profileCompletion, setProfileCompletion] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [filteredJobs, setFilteredJobs] = useState<JobSuggestion[]>([]);
  const [isSearching, ] = useState(false);
  const [isSearchMode, setIsSearchMode] = useState(false);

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

      // ensure the stored user is a candidate (is_admin === 0)
      if (userData.is_admin !== 0) {
        toast.error('Bạn không có quyền truy cập trang này');
        navigate('/login');
        return false;
      }

      setUserName(userData.name || userData.email || 'Ứng viên');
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
      const response = await api.get<StatsResponse>('/dashboard/stats');
      
      if (isSuccessfulResponse(response.data)) {
        const statsData = response.data.data as CandidateStats;
        const pendingApplications = Math.max(0,
          statsData.applications - (statsData.interviews || 0) - (statsData.accepted || 0)
        );

        setStats([
          { 
            label: 'Đơn đã nộp', 
            value: statsData.applications || 0, 
            icon: 'mdiFileDocument', 
            color: 'var(--color-primary-500)'
          },
          { 
            label: 'Đang chờ duyệt', 
            value: pendingApplications, 
            icon: 'mdiClock', 
            color: 'var(--color-warning-600)'
          },
          { 
            label: 'Lịch phỏng vấn', 
            value: statsData.interviews || 0, 
            icon: 'mdiCalendarCheck', 
            color: 'var(--color-primary-700)'
          },
          { 
            label: 'Đơn được chấp nhận', 
            value: statsData.accepted || 0, 
            icon: 'mdiCheckCircle', 
            color: 'var(--color-success-600)'
          }
        ]);

        const profileCompletionValue = Math.min(100, (statsData.cv_count || 0) * 25);
        setProfileCompletion(profileCompletionValue);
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
      toast.error('Không thể tải thống kê. Vui lòng thử lại sau.');
    } finally {
      if (isMountedRef.current) setStatsLoading(false);
    }
  }, [toast, navigate]);

  const fetchSuggestedJobs = useCallback(async () => {
    if (!isMountedRef.current) return;
    setJobsLoading(true);

    try {
      const response = await api.get<JobSuggestionsResponse>('/job-posts/suggestions');
      
      if (isSuccessfulResponse(response.data)) {
        const jobs = extractJobsFromResponse(response.data);
        setSuggestedJobs(jobs);
        setFilteredJobs(jobs);
        setIsSearchMode(false);
      } else {
        setSuggestedJobs([]);
        setFilteredJobs([]);
      }
    } catch (error: unknown) {
      console.error('Error fetching suggested jobs:', error);
      
      const apiError = error as ApiError;
      if (apiError.response?.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
        return;
      }
      setSuggestedJobs([]);
      setFilteredJobs([]);
      toast.error('Không thể tải công việc gợi ý. Vui lòng thử lại sau.');
    } finally {
      if (isMountedRef.current) setJobsLoading(false);
    }
  }, [toast, navigate]);

  const fetchRecentApplications = useCallback(async () => {
    if (!isMountedRef.current) return;
    setApplicationsLoading(true);

    try {
      const response = await api.get<ApplicationsApiResponse>('/applications/my-applications');
      
      if (isSuccessfulResponse(response.data)) {
        let apps: Application[] = [];
        
        if (response.data?.data) {
          const responseData = response.data.data;
          
          if (typeof responseData === 'object' && !Array.isArray(responseData) && 'data' in responseData) {
            apps = (responseData as any).data || [];
          } else if (Array.isArray(responseData)) {
            apps = responseData;
          }
        }
        
        const sortedApps = [...apps].sort((a, b) =>
          new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
        ).slice(0, 5);
        setRecentApplications(sortedApps);
      } else {
        setRecentApplications([]);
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
      setRecentApplications([]);
    } finally {
      if (isMountedRef.current) setApplicationsLoading(false);
    }
  }, [toast, navigate]);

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
            fetchSuggestedJobs(),
            fetchRecentApplications()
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
  }, [checkAuth, fetchStats, fetchSuggestedJobs, fetchRecentApplications]);

  // Memoized utility functions
  const formatDate = useCallback((dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  }, []);

  const formatSalary = useCallback((min: number, max: number, unit: string) => {
    const formatNumber = (num: number) => num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    if (min && max) return `${formatNumber(min)} - ${formatNumber(max)} ${unit}`;
    if (min) return `Từ ${formatNumber(min)} ${unit}`;
    if (max) return `Đến ${formatNumber(max)} ${unit}`;
    return 'Thương lượng';
  }, []);

  const getCompanyName = useCallback((job: JobSuggestion): string => {
    return job.recruiter?.company_name || job.company_name || 'Không xác định';
  }, []);

  const calculateDaysAgo = useCallback((dateString: string): number => {
    if (!dateString) return 0;
    try {
      const postedDate = new Date(dateString);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - postedDate.getTime());
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return 0;
    }
  }, []);

  const getExperienceText = useCallback((level?: string): string => {
    if (!level) return 'Không yêu cầu';
    switch (level.toLowerCase()) {
      case 'intern': return 'Không yêu cầu';
      case 'fresher': return 'Dưới 1 năm';
      case 'junior': return '1 năm';
      case 'middle': return '3 năm';
      case 'senior': return '5 năm';
      default: return 'Không yêu cầu';
    }
  }, []);

  const getJobTypeText = useCallback((jobType: string): string => {
    switch (jobType.toLowerCase()) {
      case 'fulltime': return 'Toàn thời gian';
      case 'parttime': return 'Bán thời gian';
      case 'contract': return 'Hợp đồng';
      case 'internship': return 'Thực tập';
      default: return jobType;
    }
  }, []);

  const getStatusText = useCallback((status: string) => {
    const statusLower = status.toLowerCase();
    switch (statusLower) {
      case 'pending': return 'Đang chờ';
      case 'reviewed': return 'Đã xem';
      case 'interview': return 'Phỏng vấn';
      case 'accepted': return 'Chấp nhận';
      case 'rejected': return 'Từ chối';
      default: return 'Đang chờ';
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

const withdrawApplication = async (id: number) => {
  try {
    await api.put(`/applications/${id}/withdraw`);
    // Cập nhật lại danh sách
    fetchRecentApplications(); // giả sử có hàm này
    toast.success('Đã hủy đơn ứng tuyển');
  } catch (error) {
    toast.error('Hủy đơn thất bại');
  }
};
  const handleSearchSubmit = useCallback(() => {
    if (searchQuery.trim()) {
      setIsSearchFocused(false);
      navigate(`/candidate/jobs?search=${encodeURIComponent(searchQuery)}`);
    }
  }, [searchQuery, navigate]);

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearchSubmit();
  }, [handleSearchSubmit]);

  const handleRefreshAll = useCallback(() => {
    Promise.all([fetchStats(), fetchSuggestedJobs(), fetchRecentApplications()])
      .then(() => toast.success('Đã cập nhật tất cả dữ liệu'))
      .catch((error) => {
        console.error('Error refreshing data:', error);
        toast.error('Có lỗi xảy ra khi cập nhật dữ liệu');
      });
  }, [fetchStats, fetchSuggestedJobs, fetchRecentApplications, toast]);

  return {
    sidebarOpen,
    setSidebarOpen,
    stats,
    suggestedJobs,
    recentApplications,
    jobsLoading,
    applicationsLoading,
    statsLoading,
    userName,
    profileCompletion,
    searchQuery,
    setSearchQuery,
    isSearchFocused,
    setIsSearchFocused,
    filteredJobs,
    isSearching,
    isSearchMode,
    withdrawApplication,
    handleLogout,
    handleSearchSubmit,
    handleKeyPress,
    handleRefreshAll,
    fetchSuggestedJobs,
    fetchStats,
    fetchRecentApplications,
    
    formatDate,
    formatSalary,
    getCompanyName,
    calculateDaysAgo,
    getExperienceText,
    getJobTypeText,
    getStatusText
  };
};
