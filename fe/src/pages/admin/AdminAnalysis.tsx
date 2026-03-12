import React from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import { Container } from 'react-bootstrap';

const AdminAnalysis: React.FC = () => {
  const getUserName = () => 'Admin';
  const handleLogout = () => { localStorage.removeItem('access_token'); window.location.href = '/login'; };

  return (
    <AdminLayout
    
      userName={getUserName()}
      handleLogout={handleLogout}
      showWelcomeSection={false}
      showSearchBar={false}
      showStatsSection={false}
      showQuickActions={false}
    >
      <Container className="py-5">
        <h3>Toàn bộ phân tích AI</h3>
        <p>Admin có thể truy cập các công cụ liên quan đến AI bên dưới:</p>
        <ul>
          <li><a href="/recruitment/ai/reanalyze">Phân tích lại CV (danh sách ứng tuyển)</a></li>
          <li><a href="/recruitment/ai/download">Tải báo cáo AI</a></li>
          <li><a href="/admin/settings/threshold">Cài đặt ngưỡng AI toàn cục</a></li>
        </ul>
      </Container>
    </AdminLayout>
  );
};

export default AdminAnalysis;