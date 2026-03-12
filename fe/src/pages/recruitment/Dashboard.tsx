
import { useRecruitmentDashboard } from '../../components/hooks/useRecruitmentDashboard';

import RecentJobPostsSection from './RecentJobPostsSection';
import PendingApplicationsSection from './PendingApplicationsSection';
import UpcomingInterviewsSection from './UpcomingInterviewsSection';
import ChartCard from '../../components/ui/ChartCard';
import { ActivityItem } from '../../components/ui/ActivityItem';
import QuickActionCard from '../../components/ui/QuickActionCard';
import { Container, Row, Col, Card } from 'react-bootstrap';

  import RecruitmentLayout from '../../layouts/RecruitmentLayout';

// Dữ liệu mẫu cho biểu đồ (fallback)
const dailyAppsData = [
  { month: 'Th1', applications: 3 },
  { month: 'Th2', applications: 5 },
  { month: 'Th3', applications: 2 },
  { month: 'Th4', applications: 6 },
  { month: 'Th5', applications: 4 },
  { month: 'Th6', applications: 7 },
];

export default function RecruitmentDashboard() {
  const {
    stats,
    recentJobPosts,
    pendingApplications,
    upcomingInterviews,
    jobsLoading,
    applicationsLoading,
    interviewsLoading,
    statsLoading,
    userName,
    handleLogout,
    handleRefreshAll,
    fetchRecentJobPosts,
    fetchPendingApplications,
    fetchUpcomingInterviews,
    formatDate,
    formatSalary,
    calculateDaysAgo,
    getStatusBadgeClass,
    getStatusText,
    dailyApps,
    statusDist,
    topJobs,
    activities,
  } = useRecruitmentDashboard();

  // Chuyển đổi dailyApps về định dạng ChartCard
  const chartDailyApps = dailyApps.length
    ? dailyApps.map(item => ({
        month: item.date,
        applications: item.count,
      }))
    : dailyAppsData; // fallback

  // Chuyển đổi statusDist
  const chartStatusDist = statusDist.map(item => ({
    month: item.status,
    applications: item.count,
  }));

  // Chuyển đổi topJobs
  const chartTopJobs = topJobs.map(item => ({
    month: item.title,
    applications: item.applications,
  }));

  return (
    <RecruitmentLayout
     
      userName={userName}
      handleLogout={handleLogout}
      handleRefreshAll={handleRefreshAll}
      jobsLoading={jobsLoading}
      applicationsLoading={applicationsLoading}
      interviewsLoading={interviewsLoading}
      statsLoading={statsLoading}
      stats={stats}
      showWelcomeSection={true}
      showStatsSection={true}
      showQuickActions={false}
    >
      <Container fluid className="py-3">
        <Row className="g-4 mb-4">
          <Col md={6} xs={12}>
            <ChartCard title="Đơn ứng tuyển theo ngày" data={chartDailyApps} />
          </Col>
          <Col md={6} xs={12}>
            <ChartCard title="Phân bố trạng thái ứng viên" data={chartStatusDist} />
          </Col>
        </Row>

        <Row className="g-4 mb-4">
          <Col md={6} xs={12}>
            <ChartCard title="Top tin tuyển dụng" data={chartTopJobs} />
          </Col>
          <Col md={6} xs={12}>
            <Card className="mb-4 border-0 shadow-sm">
              <Card.Body>
                <h5 className="card-title fw-bold mb-4">
                  <i className="bi bi-activity me-2"></i>
                  Hoạt động gần đây
                </h5>
                {activities.length ? (
                  activities.map(act => <ActivityItem key={act.id} activity={act} />)
                ) : (
                  <p className="text-muted">Không có hoạt động</p>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>

        <Row className="g-4">
          <Col xs={12}>
            <RecentJobPostsSection
              jobs={recentJobPosts}
              loading={jobsLoading}
              refreshJobs={fetchRecentJobPosts}
              formatSalary={formatSalary}
              calculateDaysAgo={calculateDaysAgo}
            />
          </Col>
          <Col xs={12}>
            <PendingApplicationsSection
              applications={pendingApplications}
              loading={applicationsLoading}
              refreshApplications={fetchPendingApplications}
              formatDate={formatDate}
              getStatusBadgeClass={getStatusBadgeClass}
              getStatusText={getStatusText}
            />
          </Col>
          <Col xs={12}>
            <UpcomingInterviewsSection
              interviews={upcomingInterviews}
              loading={interviewsLoading}
              refreshInterviews={fetchUpcomingInterviews}
              formatDate={formatDate}
            />
          </Col>
        </Row>

        <QuickActionCard userType="recruitment" />
      </Container>
    </RecruitmentLayout>
  );
}