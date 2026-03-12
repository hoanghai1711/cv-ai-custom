import React, { useState } from 'react';
import RecruitmentLayout from '../../layouts/RecruitmentLayout';
import api from '../../api/api';
import { Container, Button, Spinner, Alert } from 'react-bootstrap';
import Icon from '@mdi/react';
import { mdiCloudDownload } from '@mdi/js';

const RecruitmentAIDownload: React.FC = () => {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getUserName = () => {
    try { const u = localStorage.getItem('user'); return u ? JSON.parse(u).name : 'Nhà tuyển dụng'; } catch { return 'Nhà tuyển dụng'; }
  };
  const handleLogout = () => { localStorage.removeItem('access_token'); window.location.href = '/login'; };

  const handleDownload = async () => {
    setError(null);
    setDownloading(true);
    try {
      const resp = await api.get('/recruiter/applications', { params: { per_page: 1000 } });
      if ((resp.data.success ?? resp.data.successful) && resp.data.data?.applications) {
        const data = resp.data.data.applications;
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ai_report.json';
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        setError('Không thể tải dữ liệu');
      }
    } catch (err) {
      console.error(err);
      setError('Lỗi khi tải dữ liệu');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <RecruitmentLayout
  
      userName={getUserName()}
      handleLogout={handleLogout}
      showWelcomeSection={false}
      showSearchBar={false}
      showStatsSection={false}
      showQuickActions={false}
    >
      <Container className="py-5 text-center">
        <h3>Tải báo cáo AI</h3>
        <p>Xuất toàn bộ thông tin phân tích AI cho các ứng tuyển.</p>
        {error && <Alert variant="danger">{error}</Alert>}
        <Button variant="primary" onClick={handleDownload} disabled={downloading}>
          {downloading ? (
            <>
              <Spinner animation="border" size="sm" className="me-2" />
              Đang tải...
            </>
          ) : (
            <>
              <Icon path={mdiCloudDownload} size={0.8} className="me-2" />
              Tải xuống JSON
            </>
          )}
        </Button>
      </Container>
    </RecruitmentLayout>
  );
};

export default RecruitmentAIDownload;