import React from 'react';
import type { BaseLayoutProps } from './BaseLayout';
import BaseLayout from './BaseLayout';

const recruitmentConfig = {
  logoIcon: <i className="bi bi-building fs-4"></i>,
  logoText: 'CareerConnect Recruitment',
  userTitle: 'Nhà tuyển dụng',
  defaultMainNav: [
    { name: 'Trang chủ', path: '/recruitment/dashboard', icon: <i className="bi bi-house me-1"></i> },
    { name: 'Quản lý tin tuyển dụng', path: '/recruitment/jobs', icon: <i className="bi bi-briefcase me-1"></i> },
    { name: 'Quản lý phòng ban', path: '/recruitment/departments', icon: <i className="bi bi-building me-1"></i> },
    { name: 'Lịch phỏng vấn', path: '/recruitment/interviews', icon: <i className="bi bi-calendar-check me-1"></i> },
    { name: 'Về chúng tôi', path: '/about', icon: <i className="bi bi-people me-1"></i> },
  ],
  defaultSidebar: [
    { name: 'Trang chủ', icon: <i className="bi bi-house me-2"></i>, path: '/recruitment/dashboard' },
    { name: 'Tổng quan', icon: <i className="bi bi-graph-up-arrow me-2"></i>, path: '/recruitment/overview' },
    { name: 'Quản lý tin tuyển dụng', icon: <i className="bi bi-briefcase me-2"></i>, path: '/recruitment/jobs' },
    { name: 'Quản lý phòng ban', icon: <i className="bi bi-building me-2"></i>, path: '/recruitment/departments' },
    { name: 'Ứng viên ứng tuyển', icon: <i className="bi bi-people me-2"></i>, path: '/recruitment/applications' },
    { name: 'Lịch phỏng vấn', icon: <i className="bi bi-calendar-check me-2"></i>, path: '/recruitment/interviews' },
    { name: 'Thống kê', icon: <i className="bi bi-graph-up me-2"></i>, path: '/recruitment/stats' },
    { name: 'Tài khoản', icon: <i className="bi bi-person-circle me-2"></i>, path: '/recruitment/account' },
    { name: 'Cài đặt', icon: <i className="bi bi-gear me-2"></i>, path: '/recruitment/settings' },
  ],
};

// Loại bỏ cả userType khỏi props yêu cầu
const RecruitmentLayout: React.FC<Omit<BaseLayoutProps, keyof typeof recruitmentConfig | 'userType'>> = (props) => {
  return (
    <BaseLayout
      {...recruitmentConfig}
      {...props}
      userType="recruitment"
    />
  );
};

export default RecruitmentLayout;