import React, { useState, useEffect, useCallback } from 'react';
import CandidateLayout from '../../layouts/CandidateLayout';
import api from '../../api/api';
import { useToastContext } from '../../components/contexts/ToastContext';
import { Container, Card, Table, Spinner, Button, Alert, Badge } from 'react-bootstrap';
import Icon from '@mdi/react';
import { mdiEye } from '@mdi/js';
import { Link } from 'react-router-dom';

interface SkillBreakdown {
  matched: string[];
  missing: string[];
  extra: string[];
}

interface AiAnalysis {
  overall_score: number;
  recommendation?: string;
  skills: SkillBreakdown;
  experience_match?: number;
  education_match?: number;
  strengths?: string[];
  weaknesses?: string[];
  analysis?: string;
  explanation?: string;
  match_score?: number;
  summary?: string;
}

interface Application {
  id: number;
  job_post?: { id: number; title: string; company_name: string };
  applied_at: string;
  status: string;
  ai_analysis?: AiAnalysis;
}

const getMatchScoreBadge = (score: number): string => {
  if (score >= 80) return 'success';
  if (score >= 50) return 'warning';
  return 'danger';
};

const CandidateAnalysis: React.FC = () => {
  const toast = useToastContext();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await api.get('/applications/my-applications');
      if (resp.data.successful && resp.data.data) {
        const apps: Application[] = resp.data.data.data || [];
        // keep only ones with ai_analysis
        setApplications(apps.filter(a => a.ai_analysis));
      } else {
        setError(resp.data.message || 'Không thể tải dữ liệu phân tích AI');
        toast.error(resp.data.message || 'Không thể tải dữ liệu phân tích AI');
      }
    } catch (err: unknown) {
      console.error('Fetch error', err);
      setError('Lỗi kết nối');
      toast.error('Lỗi kết nối');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getUserName = () => {
    try {
      const user = localStorage.getItem('user');
      if (user) {
        return JSON.parse(user).name || 'Ứng viên';
      }
    } catch (e) {
      console.warn('Failed to parse user data', e);
    }
    return 'Ứng viên';
  };
  const handleLogout = () => { localStorage.removeItem('access_token'); window.location.href = '/login'; };

  return (
    <CandidateLayout
    
      userName={getUserName()}
      handleLogout={handleLogout}
      showWelcomeSection={false}
      showSearchBar={false}
      showStatsSection={false}
      showQuickActions={false}
    >
      <Container className="py-5">
        <h3>Điểm phân tích AI cho các ứng tuyển</h3>
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" />
          </div>
        ) : error ? (
          <Alert variant="danger">{error}</Alert>
        ) : applications.length === 0 ? (
          <p>Chưa có phân tích AI nào để hiển thị.</p>
        ) : (
          <Card className="border-0 shadow-sm">
            <Card.Body>
              <Table hover>
                <thead>
                  <tr>
                    <th>Vị trí</th>
                    <th>Công ty</th>
                    <th>Ngày ứng tuyển</th>
                    <th>Điểm AI</th>
                    <th>Chi tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map(app => (
                    <tr key={app.id}>
                      <td>{app.job_post?.title || ''}</td>
                      <td>{app.job_post?.company_name || ''}</td>
                      <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                      <td>
                        {(app.ai_analysis?.overall_score ?? app.ai_analysis?.match_score) || 0}%
                        <Badge bg={getMatchScoreBadge((app.ai_analysis?.overall_score ?? app.ai_analysis?.match_score) || 0)} className="ms-2">
                          {(app.ai_analysis?.overall_score ?? app.ai_analysis?.match_score) || 0}%
                        </Badge>
                      </td>
                      <td>
                        <Link to={`/candidate/applications/${app.id}`}>
                          <Button size="sm" variant="outline-primary">
                            <Icon path={mdiEye} size={0.7} className="me-1" />Xem
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        )}
      </Container>
    </CandidateLayout>
  );
};

export default CandidateAnalysis;