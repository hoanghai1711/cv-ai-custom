
import { useCandidateDashboard } from '../../components/hooks/useCandidateDashboard';

import JobSearchBar from '../../components/common/JobSearchBar';
import JobSuggestions from '../candidate/JobSuggestions';
import RecentApplications from '../candidate/RecentApplications';
import ChartCard from '../../components/ui/ChartCard';
import QuickActionCard from '../../components/ui/QuickActionCard';
import { Container } from 'react-bootstrap';
import CandidateLayout from '../../layouts/CandidateLayout';
// Dữ liệu mẫu cho biểu đồ - thực tế nên lấy từ hook
const chartData = [
  { month: 'Th1', applications: 3 },
  { month: 'Th2', applications: 5 },
  { month: 'Th3', applications: 2 },
  { month: 'Th4', applications: 6 },
  { month: 'Th5', applications: 4 },
  { month: 'Th6', applications: 7 },
];

export default function CandidateDashboard() {
  const {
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
    handleSearchSubmit,
    handleKeyPress,
    handleLogout,
    handleRefreshAll,
    fetchSuggestedJobs,
    formatDate,
    formatSalary,
    getCompanyName,
    calculateDaysAgo,
    getExperienceText,
    getJobTypeText,
    getStatusText,
    withdrawApplication,
  } = useCandidateDashboard();

  const bootstrapStats = [
    {
      label: 'Đơn đã nộp',
      value: stats.find(s => s.label === 'Đơn đã nộp')?.value || 0,
      icon: <i className="bi bi-file-text fs-4" />,
      color: 'var(--color-primary-500)',
    },
    {
      label: 'Đang chờ duyệt',
      value: stats.find(s => s.label === 'Đang chờ duyệt')?.value || 0,
      icon: <i className="bi bi-clock fs-4" />,
      color: 'var(--color-warning-600)',
    },
    {
      label: 'Lịch phỏng vấn',
      value: stats.find(s => s.label === 'Lịch phỏng vấn')?.value || 0,
      icon: <i className="bi bi-calendar-check fs-4" />,
      color: 'var(--color-primary-700)',
    },
    {
      label: 'Đơn được chấp nhận',
      value: stats.find(s => s.label === 'Đơn được chấp nhận')?.value || 0,
      icon: <i className="bi bi-check-circle fs-4" />,
      color: 'var(--color-success-600)',
    },
  ];

  return (
    <CandidateLayout
    
      userName={userName}
      handleLogout={handleLogout}
      handleRefreshAll={handleRefreshAll}
      jobsLoading={jobsLoading}
      applicationsLoading={applicationsLoading}
      statsLoading={statsLoading}
      stats={bootstrapStats}
      profileCompletion={profileCompletion}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      handleSearchSubmit={handleSearchSubmit}
      handleKeyPress={handleKeyPress}
      showWelcomeSection={true}
      showSearchBar={false}
      showStatsSection={false}
      showQuickActions={false}
    >
      <Container fluid>
        <div className="pt-2 pb-4">
          <JobSearchBar
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            handleSearchSubmit={handleSearchSubmit}
            handleKeyPress={handleKeyPress}
          />

          <JobSuggestions
            suggestedJobs={suggestedJobs}
            loading={jobsLoading}
            fetchSuggestedJobs={fetchSuggestedJobs}
            formatSalary={formatSalary}
            getCompanyName={getCompanyName}
            calculateDaysAgo={calculateDaysAgo}
            getExperienceText={getExperienceText}
            getJobTypeText={getJobTypeText}
          />

          <RecentApplications
            applications={recentApplications}
            loading={applicationsLoading}
            formatDate={formatDate}
            getStatusText={getStatusText}
            onWithdraw={withdrawApplication}
          />

          <ChartCard title="Thống kê ứng tuyển theo tháng" data={chartData} />

          <QuickActionCard userType="candidate" />
        </div>
      </Container>
    </CandidateLayout>
  );
}