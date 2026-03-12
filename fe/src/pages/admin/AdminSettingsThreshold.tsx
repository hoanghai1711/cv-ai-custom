import React from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import { Container } from 'react-bootstrap';

const AdminSettingsThreshold: React.FC = () => {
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
        <h3>Cài đặt ngưỡng AI</h3>
        <p>Ở đây admin có thể điều chỉnh ngưỡng tự động từ chối hoặc cảnh báo toàn cục.</p>
      </Container>
    </AdminLayout>
  );
};

export default AdminSettingsThreshold;