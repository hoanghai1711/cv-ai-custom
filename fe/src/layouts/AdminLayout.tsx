import React from 'react';
import type { BaseLayoutProps } from './BaseLayout';
import BaseLayout from './BaseLayout';

const adminConfig = {
  logoIcon: <i className="bi bi-shield-lock fs-4"></i>,
  logoText: 'CareerConnect Admin',
  userTitle: 'Quản trị viên',
  defaultMainNav: [
    { name: 'Trang chủ', path: '/admin/dashboard', icon: <i className="bi bi-house me-1"></i> },
    { name: 'Tin chờ duyệt', path: '/admin/job-posts/pending', icon: <i className="bi bi-hourglass-split me-1"></i> },
    { name: 'Thống kê', path: '/admin/stats', icon: <i className="bi bi-graph-up-arrow me-1"></i> },
  ],
  defaultSidebar: [
    { name: 'Trang chủ', icon: <i className="bi bi-house me-2"></i>, path: '/admin/dashboard' },
    { name: 'Tin chờ duyệt', icon: <i className="bi bi-hourglass-split me-2"></i>, path: '/admin/job-posts/pending' },
    { name: 'Quản lý người dùng', icon: <i className="bi bi-people me-2"></i>, path: '/admin/users' },
    { name: 'Thống kê', icon: <i className="bi bi-graph-up me-2"></i>, path: '/admin/stats' },
    { name: 'Cài đặt', icon: <i className="bi bi-gear me-2"></i>, path: '/admin/settings' },
  ],
};

// Loại bỏ cả userType khỏi props yêu cầu
const AdminLayout: React.FC<Omit<BaseLayoutProps, keyof typeof adminConfig | 'userType'>> = (props) => {
  return (
    <BaseLayout
      {...adminConfig}
      {...props}
      userType="admin"
    />
  );
};

export default AdminLayout;