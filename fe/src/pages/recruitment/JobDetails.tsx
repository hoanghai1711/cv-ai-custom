import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';

import { useToastContext } from '../../components/contexts/ToastContext';
import { 
  mdiArrowLeft, 
  mdiPencil, 
  mdiDelete, 
  mdiBriefcase, 
  mdiMapMarker, 
  mdiCash, 
  mdiCalendar,
  mdiAccountGroup,
  mdiEye,
  mdiFileDocument,
  mdiClose,
  mdiAlert
} from '@mdi/js';

interface JobDetail {
  id: number;
  title: string;
  description: string;
  requirements: string;
  salary_min: number;
  salary_max: number;
  salary_unit: string;
  location: string;
  job_type: string;
  experience_level: string;
  department: { name: string };
  deadline: string;
  created_at: string;
  published_at: string;
  view_count: number;
  application_count: number;
  status: string;
  recruiter: {
    name: string;
    email: string;
    company_name?: string;
  };
}

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToastContext();
  
  const [job, setJob] = useState<JobDetail | null>(null);

  const statusLabel = (status: string) => {
    switch (status) {
      case 'published': return 'Đang tuyển';
      case 'pending': return 'Chờ duyệt';
      case 'draft': return 'Nháp';
      case 'rejected': return 'Bị từ chối';
      case 'expired': return 'Hết hạn';
      default: return status;
    }
  };
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (id) {
      fetchJob(id);
    }
  }, [id]);

  const fetchJob = async (jobId: string) => {
    setLoading(true);
    try {
      const res = await api.get(`/job-posts/${jobId}`);
      setJob(res.data.data);
    } catch (err: unknown) {
      console.error('Error fetching job:', err);
      const apiError = err as ApiError;
      setError(apiError.response?.data?.message || 'Không tìm thấy tin tuyển dụng');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/job-posts/${id}`);
      toast.success('Xóa tin tuyển dụng thành công');
      navigate('/recruitment/jobs');
    } catch (err: unknown) {
      console.error('Error deleting job:', err);
      const apiError = err as ApiError;
      toast.error(apiError.response?.data?.message || 'Có lỗi xảy ra khi xóa');
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const cancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN');
  };

  const formatCurrency = (amount: number, unit: string) => {
    if (unit === 'VND') {
      return amount.toLocaleString('vi-VN') + ' VNĐ';
    } else {
      return '$' + amount.toLocaleString('en-US');
    }
  };

  const getJobTypeText = (type: string) => {
    switch (type) {
      case 'fulltime': return 'Toàn thời gian';
      case 'parttime': return 'Bán thời gian';
      case 'contract': return 'Hợp đồng';
      case 'internship': return 'Thực tập';
      default: return type;
    }
  };

  const getExperienceText = (level: string) => {
    switch (level) {
      case 'intern': return 'Intern/Thực tập sinh';
      case 'fresher': return 'Fresher/Mới tốt nghiệp';
      case 'junior': return 'Junior (1-3 năm)';
      case 'middle': return 'Middle (3-5 năm)';
      case 'senior': return 'Senior (5+ năm)';
      default: return 'Không yêu cầu';
    }
  };

  if (loading) {
    return (
      <div className="departments-container">
        <div className="loading-state">
          <p>Đang tải thông tin...</p>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="departments-container">
        <div className="error-state">
          <p>{error || 'Không tìm thấy tin tuyển dụng'}</p>
          <Link to="/recruitment/jobs" className="btn-add">
            <Icon path={mdiArrowLeft} size={0.8} />
            <span>Quay lại danh sách</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="departments-container">
      <div className="page-header">
        <div className="header-left">
          <Link to="/recruitment/jobs" className="back-link">
            <Icon path={mdiArrowLeft} size={0.9} />
          </Link>
          <h1>Chi tiết tin tuyển dụng</h1>
        </div>
        <div className="header-right">
          <Link to={`/recruitment/jobs/${id}/edit`} className="btn-action edit-btn">
            <Icon path={mdiPencil} size={0.7} />
            <span>Sửa tin</span>
          </Link>
          <button className="btn-action delete-btn" onClick={handleDelete}>
            <Icon path={mdiDelete} size={0.7} />
            <span>Xóa tin</span>
          </button>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Tiêu đề và thông tin cơ bản */}
        <div className="job-header" style={{ borderBottom: '2px solid #0f766e', paddingBottom: '20px', marginBottom: '30px' }}>
          <h2 style={{ color: '#1f2937', marginBottom: '15px' }}>{job.title}</h2>
          <div className="job-meta" style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
            <div className="meta-item">
              <Icon path={mdiBriefcase} size={0.8} style={{ marginRight: '5px', color: '#6b7280' }} />
              <span>{job.department.name}</span>
            </div>
            <div className="meta-item">
              <Icon path={mdiMapMarker} size={0.8} style={{ marginRight: '5px', color: '#6b7280' }} />
              <span>{job.location || 'Không xác định'}</span>
            </div>
            <div className="meta-item">
              <Icon path={mdiCash} size={0.8} style={{ marginRight: '5px', color: '#6b7280' }} />
              <span>
                {job.salary_min && job.salary_max 
                  ? `${formatCurrency(job.salary_min, job.salary_unit)} - ${formatCurrency(job.salary_max, job.salary_unit)}`
                  : 'Thỏa thuận'}
              </span>
            </div>
            <div className="meta-item">
              <Icon path={mdiCalendar} size={0.8} style={{ marginRight: '5px', color: '#6b7280' }} />
              <span>Hạn nộp: {formatDate(job.deadline)}</span>
            </div>
          </div>
        </div>

        {/* Thông tin chi tiết */}
        <div className="job-details-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
          {/* Cột trái */}
          <div>
            <div className="detail-section">
              <h3 style={{ color: '#0f766e', marginBottom: '15px' }}>
                <Icon path={mdiBriefcase} size={0.8} style={{ marginRight: '8px' }} />
                Thông tin chung
              </h3>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Loại công việc:</span>
                  <span className="info-value">{getJobTypeText(job.job_type)}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Cấp độ kinh nghiệm:</span>
                  <span className="info-value">{getExperienceText(job.experience_level)}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Ngày đăng:</span>
                  <span className="info-value">{formatDate(job.created_at)}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Trạng thái:</span>
                  <span className={`info-value status-${job.status}`}>
                    {statusLabel(job.status)}
                  </span>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h3 style={{ color: '#0f766e', marginBottom: '15px' }}>
                <Icon path={mdiAccountGroup} size={0.8} style={{ marginRight: '8px' }} />
                Thông tin nhà tuyển dụng
              </h3>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Công ty:</span>
                  <span className="info-value">{job.recruiter.company_name || 'Chưa cập nhật'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Người liên hệ:</span>
                  <span className="info-value">{job.recruiter.name}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Email:</span>
                  <span className="info-value">{job.recruiter.email}</span>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <h3 style={{ color: '#0f766e', marginBottom: '15px' }}>
                <Icon path={mdiEye} size={0.8} style={{ marginRight: '8px' }} />
                Thống kê
              </h3>
              <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="stat-item" style={{ textAlign: 'center', padding: '15px', background: '#f3f4f6', borderRadius: '8px' }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f766e' }}>{job.view_count}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>Lượt xem</div>
                </div>
                <div className="stat-item" style={{ textAlign: 'center', padding: '15px', background: '#f3f4f6', borderRadius: '8px' }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f766e' }}>{job.application_count}</div>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>Ứng tuyển</div>
                </div>
              </div>
            </div>
          </div>

          {/* Cột phải */}
          <div>
            <div className="detail-section">
              <h3 style={{ color: '#0f766e', marginBottom: '15px' }}>
                <Icon path={mdiFileDocument} size={0.8} style={{ marginRight: '8px' }} />
                Mô tả công việc
              </h3>
              <div className="content-box" style={{ 
                padding: '20px', 
                background: '#f9fafb', 
                borderRadius: '8px',
                whiteSpace: 'pre-wrap',
                lineHeight: '1.6'
              }}>
                {job.description}
              </div>
            </div>

            <div className="detail-section">
              <h3 style={{ color: '#0f766e', marginBottom: '15px' }}>
                <Icon path={mdiFileDocument} size={0.8} style={{ marginRight: '8px' }} />
                Yêu cầu công việc
              </h3>
              <div className="content-box" style={{ 
                padding: '20px', 
                background: '#f9fafb', 
                borderRadius: '8px',
                whiteSpace: 'pre-wrap',
                lineHeight: '1.6'
              }}>
                {job.requirements}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirm Modal */}
      {showDeleteConfirm && job && (
        <div className="form-panel-overlay" onClick={cancelDelete}>
          <div className="form-panel-container delete-panel" onClick={(e) => e.stopPropagation()}>
            <div className="form-panel-header delete-header">
              <h2>
                <Icon path={mdiAlert} size={1} />
                Xác nhận xóa tin tuyển dụng
              </h2>
              <button className="form-panel-close" onClick={cancelDelete}>
                <Icon path={mdiClose} size={1} />
              </button>
            </div>
            <div className="form-panel-content">
              <p>Bạn có chắc chắn muốn xóa tin tuyển dụng này?</p>
              <p className="job-name"><strong>Vị trí: {job.title}</strong></p>
              <p className="warning-text">Thao tác này sẽ xóa vĩnh viễn và không thể hoàn tác.</p>
            </div>
            <div className="form-panel-actions delete-actions">
              <button 
                className="btn btn-secondary"
                onClick={cancelDelete}
                disabled={deleting}
              >
                Hủy
              </button>
              <button 
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .back-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: #f3f4f6;
          color: #374151;
          margin-right: 15px;
          text-decoration: none;
          transition: all 0.2s;
        }
        
        .back-link:hover {
          background: #e5e7eb;
        }
        
        .job-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          margin-top: 10px;
        }
        
        .meta-item {
          display: flex;
          align-items: center;
          color: #6b7280;
          font-size: 14px;
        }
        
        .detail-section {
          margin-bottom: 30px;
        }
        
        .info-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }
        
        .info-item {
          display: flex;
          justify-content: space-between;
          padding-bottom: 8px;
          border-bottom: 1px solid #e5e7eb;
        }
        
        .info-label {
          color: #6b7280;
          font-size: 14px;
        }
        
        .info-value {
          color: #374151;
          font-weight: 500;
          font-size: 14px;
        }
        
        .status-published {
          color: #065f46;
          background: #d1fae5;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
        
        .status-draft {
          color: #92400e;
          background: #fef3c7;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
        
        .status-expired {
          color: #6b7280;
          background: #f3f4f6;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
        
        .loading-state,
        .error-state {
          text-align: center;
          padding: 60px 20px;
        }
        
        .error-state p {
          color: #ef4444;
          margin-bottom: 20px;
        }
        
        @media (max-width: 768px) {
          .job-details-grid {
            grid-template-columns: 1fr;
          }
          
          .job-meta {
            flex-direction: column;
            gap: 10px;
          }
        }
      `}</style>
    </div>
  );
}