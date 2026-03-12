import React from 'react';
import type { BaseLayoutProps } from './BaseLayout';
import BaseLayout from './BaseLayout';

const candidateConfig = {
  logoIcon: <i className="bi bi-person-circle fs-4"></i>,
  logoText: 'CareerConnect',
  userTitle: 'Ứng viên',
  defaultMainNav: [
    { name: 'Trang chủ', path: '/candidate/dashboard', icon: <i className="bi bi-house me-1"></i> },
    { name: 'Tìm việc làm', path: '/candidate/jobs', icon: <i className="bi bi-briefcase me-1"></i> },
    { name: 'Về chúng tôi', path: '/about', icon: <i className="bi bi-people me-1"></i> },
    { name: 'Liên hệ', path: '/contact', icon: <i className="bi bi-envelope me-1"></i> },
  ],
  defaultSidebar: [
    { name: 'Trang chủ', icon: <i className="bi bi-house me-2"></i>, path: '/candidate/dashboard' },
    { name: 'Tìm việc làm', icon: <i className="bi bi-briefcase me-2"></i>, path: '/candidate/jobs' },
    { name: 'Hồ sơ cá nhân', icon: <i className="bi bi-person-circle me-2"></i>, path: '/candidate/profile' },
    { name: 'CV của tôi', icon: <i className="bi bi-file-text me-2"></i>, path: '/candidate/resume' },
    { name: 'Việc làm đã ứng tuyển', icon: <i className="bi bi-briefcase me-2"></i>, path: '/candidate/applications' },
    { name: 'Lịch phỏng vấn', icon: <i className="bi bi-calendar-check me-2"></i>, path: '/candidate/interviews' },
    { name: 'Công việc đã lưu', icon: <i className="bi bi-star me-2"></i>, path: '/candidate/saved-jobs' },
    { name: 'Khóa học', icon: <i className="bi bi-book me-2"></i>, path: '/candidate/courses' },
    { name: 'Thống kê ứng tuyển', icon: <i className="bi bi-graph-up me-2"></i>, path: '/candidate/stats' },
    { name: 'Cài đặt', icon: <i className="bi bi-gear me-2"></i>, path: '/candidate/settings' },
  ],
};

// Loại bỏ cả userType khỏi props yêu cầu
const CandidateLayout: React.FC<Omit<BaseLayoutProps, keyof typeof candidateConfig | 'userType'>> = (props) => {
  return (
    <BaseLayout
      {...candidateConfig}
      {...props}
      userType="candidate"
    />
  );
};

export default CandidateLayout;