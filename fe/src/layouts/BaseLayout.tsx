/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useMemo, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Container,
  Navbar,
  Nav,
  Button,
  Card,
  Row,
  Col,
  Badge,
  ProgressBar,
  Dropdown,
  Stack,
  Spinner,
} from 'react-bootstrap';
import { StatCard } from '../components/ui/StatCard';
import type { ReactNode } from 'react';

export interface BaseLayoutProps {
  children: ReactNode;
  userType: 'candidate' | 'recruitment' | 'admin';
  userName: string;
  handleLogout: () => void;
  logoIcon: ReactNode;
  logoText: string;
  userTitle: string;
  defaultMainNav: Array<{ name: string; path: string; icon?: ReactNode }>;
  defaultSidebar: Array<{ name: string; icon: ReactNode; path: string }>;
  
  // Dashboard props
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
  handleSearchSubmit?: () => void;
  handleKeyPress?: (e: React.KeyboardEvent) => void;
  handleRefreshAll?: () => void;

  // Loading states
  jobsLoading?: boolean;
  applicationsLoading?: boolean;
  statsLoading?: boolean;
  interviewsLoading?: boolean;

  // Stats
  stats?: Array<{
    label: string;
    value: number;
    icon: ReactNode;
    color: string;
    suffix?: string;
  }>;

  profileCompletion?: number;

  // Navigation customization
  mainNavItems?: Array<{
    name: string;
    path: string;
    icon?: ReactNode;
  }>;

  sidebarItems?: Array<{
    name: string;
    icon: ReactNode;
    path: string;
    active?: boolean;
  }>;

  // Section visibility
  showWelcomeSection?: boolean;
  showSearchBar?: boolean;
  showStatsSection?: boolean;
  showQuickActions?: boolean;
}

// Component con: WelcomeSection
interface WelcomeSectionProps {
  userName: string;
  userType: 'candidate' | 'recruitment' | 'admin';
}

const WelcomeSection = ({ userName, userType }: WelcomeSectionProps) => {
  const navigate = useNavigate();

  return (
    <Card
      className="mb-4 border-0 shadow-sm welcome-card"
      style={{
        background: '#F9FAFB',
        color: '#111827',
        marginTop: '1rem',
      }}
    >
      <Card.Body className="p-4">
        <Row className="align-items-center">
          <Col md={8}>
            <h1
              className="mb-2"
              style={{
                fontSize: '28px',
                fontWeight: 700,
                color: '#111827',
              }}
            >
              Chào mừng trở lại, {userName}!
            </h1>
            <p
              className="mb-0"
              style={{
                fontSize: '16px',
                color: '#6B7280',
              }}
            >
              Khám phá cơ hội việc làm phù hợp và quản lý sự nghiệp của bạn
            </p>
          </Col>
          <Col md={4} className="text-end">
            <div className="d-flex flex-column align-items-end">
              <Stack direction="horizontal" gap={2} className="mb-3">
                {userType === 'candidate' ? (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/candidate/jobs')}
                      className="fw-semibold"
                    >
                      <i className="bi bi-briefcase me-2"></i>
                      Tìm việc ngay
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/candidate/resume/create')}
                    >
                      <i className="bi bi-file-text me-2"></i>
                      Tạo CV mới
                    </Button>
                    <Dropdown>
                      <Dropdown.Toggle variant="primary" size="sm">
                        <i className="bi bi-tools me-1"></i>Tools
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => navigate('/candidate/ai/suggestions')}>
                          <i className="bi bi-lightbulb me-2"></i>Gợi ý công việc
                        </Dropdown.Item>
                        <Dropdown.Item onClick={() => navigate('/candidate/analysis')}>
                          <i className="bi bi-file-earmark-text me-2"></i>Xem phân tích CV
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </>
                ) : userType === 'recruitment' ? (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/recruitment/jobs/create')}
                      className="fw-semibold"
                    >
                      <i className="bi bi-briefcase me-2"></i>
                      Đăng tin tuyển dụng
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/recruitment/departments')}
                    >
                      <i className="bi bi-building me-2"></i>
                      Quản lý phòng ban
                    </Button>
                    <Dropdown>
                      <Dropdown.Toggle variant="primary" size="sm">
                        <i className="bi bi-tools me-1"></i>Tools
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => navigate('/recruitment/ai/reanalyze')}>
                          <i className="bi bi-arrow-clockwise me-2"></i>Phân tích lại CV
                        </Dropdown.Item>
                        <Dropdown.Item onClick={() => navigate('/recruitment/ai/download')}>
                          <i className="bi bi-cloud-download me-2"></i>Tải báo cáo
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </>
                ) : (
                  <>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/admin/job-posts/pending')}
                      className="fw-semibold"
                    >
                      <i className="bi bi-check2-circle me-2"></i>
                      Duyệt tin tuyển dụng
                    </Button>
                    <Dropdown>
                      <Dropdown.Toggle variant="primary" size="sm">
                        <i className="bi bi-tools me-1"></i>Tools
                      </Dropdown.Toggle>
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => navigate('/admin/settings/threshold')}>
                          <i className="bi bi-sliders me-2"></i>Ngưỡng AI toàn cục
                        </Dropdown.Item>
                        <Dropdown.Item onClick={() => navigate('/admin/analysis')}>
                          <i className="bi bi-file-earmark-text me-2"></i>Xem mọi phân tích
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </>
                )}
              </Stack>
            </div>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
};

// Component con: SearchBarSection (giữ lại nhưng không dùng)
const SearchBarSection = ({ ...props }: any) => null;

// Component con: StatsSection
interface StatsSectionProps {
  stats: Array<{
    label: string;
    value: number;
    icon: ReactNode;
    color: string;
    suffix?: string;
  }>;
  statsLoading: boolean;
}

const StatsSection = ({ stats, statsLoading }: StatsSectionProps) => (
  <div className="mb-4">
    <h2 className="h5 fw-bold mb-3">
      <i className="bi bi-graph-up-arrow me-2"></i>
      Thống kê
    </h2>
    {statsLoading ? (
      <Row>
        {[1, 2, 3, 4].map(i => (
          <Col md={3} sm={6} key={i} className="mb-3">
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="text-center p-4">
                <Spinner animation="border" variant="primary" />
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    ) : (
      <Row>
        {stats.map((stat, index) => (
          <Col md={3} sm={6} key={index} className="mb-3">
            <StatCard
              icon={stat.icon || <i className="bi bi-graph-up" />}
              label={stat.label}
              value={stat.value}
              color={stat.color}
            />
          </Col>
        ))}
      </Row>
    )}
  </div>
);

// Component con: QuickActionsSection
const QuickActionsSection = ({ userType }: { userType: 'candidate' | 'recruitment' | 'admin' }) => {
  const navigate = useNavigate();

  const candidateQuickActions = [
    {
      title: 'Tạo CV mới',
      icon: <i className="bi bi-file-text fs-4"></i>,
      description: 'Tạo CV chuyên nghiệp với AI',
      path: '/candidate/resume/create',
    },
    {
      title: 'Tìm việc làm',
      icon: <i className="bi bi-briefcase fs-4"></i>,
      description: 'Khám phá cơ hội việc làm',
      path: '/candidate/jobs',
    },
    {
      title: 'Luyện phỏng vấn',
      icon: <i className="bi bi-people fs-4"></i>,
      description: 'Thực hành với AI',
      path: '/candidate/interview-practice',
    },
    {
      title: 'Cập nhật hồ sơ',
      icon: <i className="bi bi-person-circle fs-4"></i>,
      description: 'Hoàn thiện thông tin cá nhân',
      path: '/candidate/profile/edit',
    },
  ];

  const employerQuickActions = [
    {
      title: 'Đăng tin tuyển dụng',
      icon: <i className="bi bi-briefcase fs-4"></i>,
      description: 'Tạo tin tuyển dụng mới',
      path: '/recruitment/jobs/create',
    },
    {
      title: 'Quản lý phòng ban',
      icon: <i className="bi bi-building fs-4"></i>,
      description: 'Tạo và quản lý phòng ban',
      path: '/recruitment/departments',
    },
    {
      title: 'Lịch phỏng vấn',
      icon: <i className="bi bi-calendar-check fs-4"></i>,
      description: 'Quản lý lịch phỏng vấn',
      path: '/recruitment/interviews',
    },
    {
      title: 'Thống kê',
      icon: <i className="bi bi-graph-up-arrow fs-4"></i>,
      description: 'Xem thống kê tuyển dụng',
      path: '/recruitment/stats',
    },
  ];

  let quickActions: any[] = [];
  if (userType === 'candidate') quickActions = candidateQuickActions;
  else if (userType === 'recruitment') quickActions = employerQuickActions;
  else return null;

  return (
    <div className="mb-4">
      <h2 className="h5 fw-bold mb-3">
        <i className="bi bi-lightning me-2"></i>
        Thao tác nhanh
      </h2>
      <Row>
        {quickActions.map((action, index) => (
          <Col md={3} sm={6} key={index} className="mb-3">
            <Card
              className="border-0 shadow-sm h-100 hover-effect quick-action-card"
              onClick={() => navigate(action.path)}
              style={{ cursor: 'pointer' }}
            >
              <Card.Body className="p-4 text-center">
                <div
                  className="rounded-circle p-3 mb-3 d-inline-flex align-items-center justify-content-center"
                  style={{
                    backgroundColor: 'var(--color-primary-50)',
                    color: 'var(--color-primary-800)',
                    width: '70px',
                    height: '70px',
                  }}
                >
                  {action.icon}
                </div>
                <h3 className="h6 fw-bold mb-2">{action.title}</h3>
                <p className="text-muted small mb-0">{action.description}</p>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
};

// Base Layout Component
export default function BaseLayout({
  children,
  userType,
  userName,
  handleLogout,
  logoIcon,
  logoText,
  userTitle,
  defaultMainNav,
  defaultSidebar,

  // Dashboard props
  searchQuery = '',
  setSearchQuery = () => {},
  handleSearchSubmit = () => {},
  handleKeyPress = () => {},
  handleRefreshAll = () => {},

  // Loading states
  jobsLoading = false,
  applicationsLoading = false,
  statsLoading = false,
  interviewsLoading = false,

  // Stats
  stats = [],

  profileCompletion = 0,

  // Navigation customization
  mainNavItems,
  sidebarItems,

  // Section visibility
  showWelcomeSection = false,
  showSearchBar = false,
  showStatsSection = false,
  showQuickActions = false,
}: BaseLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false); // for mobile
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false); // for desktop collapse
  const location = useLocation();
  const isLoading = jobsLoading || applicationsLoading || statsLoading || interviewsLoading;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = mainNavItems || defaultMainNav;
  const menuItems = sidebarItems || defaultSidebar;

  // Cập nhật trạng thái active cho menu items dựa trên current path
  const updatedMenuItems = useMemo(
    () =>
      menuItems.map(item => ({
        ...item,
        active: location.pathname === item.path || location.pathname.startsWith(`${item.path}/`),
      })),
    [menuItems, location.pathname]
  );

  return (
    <>
      {/* Header Navbar với gradient - chiều cao 60px */}
      <Navbar
        expand="lg"
        className={`navbar-scrolled ${scrolled ? 'shadow-lg' : ''}`}
        fixed="top"
        style={{
          background: 'linear-gradient(135deg, #2c3e50 0%, #3498db 100%)',
          zIndex: 1030,
          height: '60px',
          minHeight: '60px',
          padding: '0 16px',
        }}
      >
        <Container fluid className="h-100">
          {/* Hamburger button cho sidebar collapse (desktop) */}
          <Button
            variant="outline-light"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="me-2 d-none d-lg-flex align-items-center"
            style={{ width: 40, height: 40 }}
          >
            <i className="bi bi-list"></i>
          </Button>

          {/* Nút mở sidebar cho mobile */}
          <Button
            variant="outline-light"
            onClick={() => setSidebarOpen(true)}
            className="me-2 d-lg-none"
            style={{ width: 40, height: 40 }}
          >
            <i className="bi bi-list"></i>
          </Button>

          <Navbar.Brand as={Link} to="/" className="text-white fw-bold">
            <Stack direction="horizontal" gap={2}>
              {logoIcon}
              <span>{logoText}</span>
            </Stack>
          </Navbar.Brand>

          <Navbar.Toggle aria-controls="main-navbar" />

          <Navbar.Collapse id="main-navbar">
            {/* Main Navigation */}
            <Nav className="me-auto">
              {navItems.map((item, index) => (
                <Nav.Link
                  key={index}
                  as={Link as any}
                  to={item.path}
                  active={location.pathname === item.path}
                  className="text-white px-3"
                >
                  <Stack direction="horizontal" gap={1}>
                    {item.icon}
                    <span>{item.name}</span>
                  </Stack>
                </Nav.Link>
              ))}
            </Nav>

            {/* Header Actions */}
            <Stack direction="horizontal" gap={3} className="align-items-center h-100">
              {handleRefreshAll && (
                <Button
                  variant="outline-light"
                  size="sm"
                  onClick={handleRefreshAll}
                  disabled={isLoading}
                  className="d-none d-md-flex"
                >
                  <i className={`bi bi-arrow-clockwise ${isLoading ? 'spin' : ''}`}></i>
                  <span className="ms-1">Làm mới</span>
                </Button>
              )}

              <Button variant="outline-light" size="sm" className="position-relative">
                <i className="bi bi-bell"></i>
                <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle">
                  3
                </Badge>
              </Button>

              <Button variant="outline-light" size="sm" className="position-relative">
                <i className="bi bi-envelope"></i>
                <Badge bg="danger" pill className="position-absolute top-0 start-100 translate-middle">
                  5
                </Badge>
              </Button>

              {/* User Dropdown - chỉ giữ icon avatar */}
              <Dropdown align="end">
                <Dropdown.Toggle
                  variant="outline-light"
                  id="user-dropdown"
                  className="d-flex align-items-center p-0 border-0"
                  style={{ background: 'transparent' }}
                >
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                      width: 40,
                      height: 40,
                      backgroundColor: 'rgba(255,255,255,0.2)',
                      color: 'white',
                    }}
                  >
                    <i className="bi bi-person-circle fs-4"></i>
                  </div>
                </Dropdown.Toggle>

                <Dropdown.Menu>
                  <Dropdown.Item as={Link as any} to={userType === 'candidate' ? '/candidate/profile' : '/recruitment/account'}>
                    <i className="bi bi-person-circle me-2"></i>
                    Hồ sơ cá nhân
                  </Dropdown.Item>
                  <Dropdown.Item as={Link as any} to={userType === 'candidate' ? '/candidate/settings' : '/recruitment/settings'}>
                    <i className="bi bi-gear me-2"></i>
                    Cài đặt
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item onClick={handleLogout} className="text-danger">
                    <i className="bi bi-box-arrow-right me-2"></i>
                    Đăng xuất
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </Stack>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      {/* Spacer cho header */}
      <div style={{ height: '60px' }}></div>

      {/* Main Content */}
      <Container fluid>
        <Row>
          {/* Sidebar for desktop - có thể thu gọn */}
          <Col
            lg={sidebarCollapsed ? 'auto' : 3}
            xl={sidebarCollapsed ? 'auto' : 2}
            className="d-none d-lg-block"
          >
            <Card
              className={`border-0 shadow-sm sticky-top sidebar-desktop ${
                sidebarCollapsed ? 'collapsed' : ''
              }`}
              style={{ top: '80px' }}
            >
              <Card.Header className="bg-light text-dark border-0">
                <Stack direction="horizontal" gap={2}>
                  {logoIcon}
                  {!sidebarCollapsed && (
                    <div>
                      <div className="fw-bold">{userTitle}</div>
                      <small>{userName}</small>
                    </div>
                  )}
                </Stack>
              </Card.Header>

              <Card.Body className="p-0">
                <Nav className="flex-column p-3">
                  {updatedMenuItems.map((item, index) => (
                    <Nav.Link
                      key={index}
                      as={Link as any}
                      to={item.path}
                      className={`mb-2 rounded py-2 d-flex align-items-center ${
                        item.active
                          ? 'bg-primary bg-opacity-10 text-primary fw-semibold'
                          : 'text-dark'
                      }`}
                      style={item.active ? {} : { transition: 'all 0.2s' }}
                    >
                      {item.icon}
                      {!sidebarCollapsed && <span className="ms-2">{item.name}</span>}
                    </Nav.Link>
                  ))}
                </Nav>
              </Card.Body>

              {userType === 'candidate' && profileCompletion !== undefined && !sidebarCollapsed && (
                <Card.Footer className="border-top bg-white">
                  <div className="mb-3">
                    <Stack direction="horizontal" className="mb-2">
                      <span className="text-muted">Hoàn thiện hồ sơ</span>
                      <span className="ms-auto fw-bold text-primary">{profileCompletion}%</span>
                    </Stack>
                    <ProgressBar
                      now={profileCompletion}
                      className="mb-3"
                      variant={profileCompletion < 50 ? 'warning' : profileCompletion < 80 ? 'info' : 'success'}
                    />
                    <Link
                      to="/candidate/profile/edit"
                      className="btn btn-outline-primary btn-sm w-100 text-decoration-none"
                    >
                      <span>Hoàn thiện ngay</span>
                      <i className="bi bi-chevron-right ms-2"></i>
                    </Link>
                  </div>
                </Card.Footer>
              )}
            </Card>
          </Col>

          {/* Main Content Area */}
          <Col
            lg={sidebarCollapsed ? true : 9}
            xl={sidebarCollapsed ? true : 10}
            style={{ transition: 'all 0.3s' }}
          >
            {/* Conditionally render sections */}
            {showWelcomeSection && <WelcomeSection userName={userName} userType={userType} />}
            {showSearchBar && (
              <SearchBarSection
                userType={userType}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                handleKeyPress={handleKeyPress}
                handleSearchSubmit={handleSearchSubmit}
              />
            )}
            {showStatsSection && <StatsSection stats={stats} statsLoading={statsLoading} />}
            {showQuickActions && <QuickActionsSection userType={userType} />}

            {/* Custom children content */}
            <div className="content-wrapper">{children}</div>
          </Col>
        </Row>
      </Container>

      {/* Offcanvas Sidebar for mobile */}
      <div className={`offcanvas offcanvas-start ${sidebarOpen ? 'show' : ''}`} tabIndex={-1} id="offcanvasSidebar">
        <div className="offcanvas-header bg-light">
          <h5 className="offcanvas-title">{userTitle}</h5>
          <Button variant="link" onClick={() => setSidebarOpen(false)} className="text-decoration-none">
            <i className="bi bi-x-lg"></i>
          </Button>
        </div>
        <div className="offcanvas-body">
          <Nav className="flex-column">
            {updatedMenuItems.map((item, index) => (
              <Nav.Link
                key={index}
                as={Link as any}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`mb-2 ${
                  item.active ? 'bg-primary bg-opacity-10 text-primary fw-semibold' : ''
                }`}
              >
                <Stack direction="horizontal" gap={2}>
                  {item.icon}
                  <span>{item.name}</span>
                </Stack>
              </Nav.Link>
            ))}
          </Nav>
        </div>
      </div>

      {/* Custom CSS */}
      <style>{`
        .w-lg-280 {
          width: 280px !important;
        }

        .hover-effect:hover {
          transform: translateY(-2px);
          box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
          transition: all 0.2s ease-in-out;
        }

        .quick-action-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1) !important;
        }

        .welcome-card {
          border-radius: 15px;
          overflow: hidden;
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .btn-primary {
          background: var(--primary-color) !important;
          border: none;
        }

        .btn-primary:hover {
          background: linear-gradient(135deg, var(--color-primary-700) 0%, var(--color-primary-500) 100%) !important;
          transform: translateY(-1px);
          box-shadow: 0 4px 15px color-mix(in srgb, var(--color-primary-800) 30%, transparent);
        }

        .navbar-scrolled {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        }

        .content-wrapper {
          padding-top: 1rem;
        }

        @media (max-width: 992px) {
          .content-wrapper {
            padding-top: 0.5rem;
          }
        }

        body {
          padding-top: 0 !important;
        }

        .nav-link.active {
          background-color: rgba(255, 255, 255, 0.1) !important;
          font-weight: 600;
        }

        .offcanvas {
          z-index: 1045;
        }

        .offcanvas.show {
          visibility: visible;
          transform: translateX(0);
        }

        .card, .btn, .nav-link {
          transition: all 0.3s ease;
        }

        h1, h2, h3, h4, h5, h6 {
          font-weight: 600;
        }

        .card-body::-webkit-scrollbar {
          width: 6px;
        }
        .card-body::-webkit-scrollbar-track {
          background: var(--gray-100);
        }
        .card-body::-webkit-scrollbar-thumb {
          background: var(--gray-400);
          border-radius: 3px;
        }
        .card-body::-webkit-scrollbar-thumb:hover {
          background: var(--gray-500);
        }

        .offcanvas-backdrop {
          z-index: 1040;
        }

        /* Sidebar collapse styles */
        .sidebar-desktop.collapsed {
          width: 70px !important;
        }
        .sidebar-desktop.collapsed .card-header {
          justify-content: center;
        }
        .sidebar-desktop.collapsed .nav-link span {
          display: none;
        }
        .sidebar-desktop.collapsed .nav-link {
          justify-content: center;
        }
        .sidebar-desktop.collapsed .nav-link i {
          margin-right: 0 !important;
        }

        /* Fix dropdown bị cắt */
        .dropdown-menu {
          z-index: 1060 !important;
        }
        .card-body {
          overflow: visible !important;
        }
      `}</style>
    </>
  );
}