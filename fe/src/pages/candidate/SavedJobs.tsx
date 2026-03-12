// File: src/pages/candidate/SavedJobs.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from '@mdi/react';
import { 
  mdiStar, 
  mdiStarOutline, 
  mdiBriefcase, 
  mdiMapMarker, 
  mdiCurrencyUsd,
  mdiClock,
  mdiChevronRight,
  mdiTrashCan,
  mdiAlertCircle,
  mdiCheckCircle
} from '@mdi/js';
import api from '../../api/api';

interface SavedJob {
  id: number;
  job_post_id: number;
  candidate_id: number;
  created_at: string;
  job_post: {
    id: number;
    title: string;
    company_name: string;
    location: string;
    salary_min: number;
    salary_max: number;
    salary_unit: string;
    job_type: string;
    deadline: string;
    view_count: number;
    application_count: number;
    recruiter?: {
      company_name: string;
    };
  };
}

export default function SavedJobs() {
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    fetchSavedJobs();
  }, []);

  const fetchSavedJobs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/saved-jobs/my-saved-jobs');
      
      if (response.data.successful || response.data.success) {
        setSavedJobs(response.data.data || []);
      }
    } catch (error: any) {
      console.error('Error fetching saved jobs:', error);
      setErrorMessage('Không thể tải danh sách công việc đã lưu');
      setTimeout(() => setErrorMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveSavedJob = async (savedJobId: number) => {
    try {
      const response = await api.delete(`/saved-jobs/${savedJobId}`);
      
      if (response.data.successful || response.data.success) {
        setSavedJobs(prev => prev.filter(job => job.id !== savedJobId));
        setSuccessMessage('Đã xóa khỏi danh sách đã lưu');
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } catch (error: any) {
      console.error('Error removing saved job:', error);
      const errorMsg = error.response?.data?.message || 'Không thể xóa công việc đã lưu';
      setErrorMessage(errorMsg);
      setTimeout(() => setErrorMessage(''), 5000);
    }
  };

  const formatSalary = (min: number, max: number, unit: string) => {
    const formatNumber = (num: number) => {
      return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    };
    
    if (min && max) {
      return `${formatNumber(min)} - ${formatNumber(max)} ${unit}`;
    } else if (min) {
      return `Từ ${formatNumber(min)} ${unit}`;
    } else if (max) {
      return `Đến ${formatNumber(max)} ${unit}`;
    }
    return 'Thương lượng';
  };

  const calculateDaysLeft = (deadline: string): number => {
    if (!deadline) return 0;
    try {
      const today = new Date();
      const deadlineDate = new Date(deadline);
      const diffTime = deadlineDate.getTime() - today.getTime();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return 0;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('vi-VN');
    } catch {
      return dateString;
    }
  };

  return (
    <div className="page-container">
      <div className="saved-jobs-header">
        <h1>
          <Icon path={mdiStar} size={1.2} />
          Công việc đã lưu
        </h1>
        <p>Quản lý các công việc bạn đã lưu để xem sau</p>
      </div>

      {successMessage && (
        <div className="success-message">
          <Icon path={mdiCheckCircle} size={0.8} />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="error-message">
          <Icon path={mdiAlertCircle} size={0.8} />
          <span>{errorMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Đang tải danh sách đã lưu...</p>
        </div>
      ) : savedJobs.length > 0 ? (
        <div className="saved-jobs-list">
          {savedJobs.map((savedJob) => {
            const job = savedJob.job_post;
            const daysLeft = calculateDaysLeft(job.deadline);
            
            return (
              <div key={savedJob.id} className="saved-job-card">
                <div className="saved-job-header">
                  <div className="job-title-section">
                    <h3>{job.title}</h3>
                    <div className="company-info">
                      <Icon path={mdiBriefcase} size={0.7} />
                      <span>{job.recruiter?.company_name || job.company_name}</span>
                    </div>
                  </div>
                  <div className="saved-actions">
                    <button
                      className="btn btn-danger" // Using generic btn-danger
                      onClick={() => handleRemoveSavedJob(savedJob.id)}
                      title="Xóa khỏi danh sách đã lưu"
                    >
                      <Icon path={mdiTrashCan} size={0.8} />
                    </button>
                    <span className="saved-date">
                      Đã lưu {formatDate(savedJob.created_at)}
                    </span>
                  </div>
                </div>

                <div className="saved-job-details">
                  <div className="detail-item">
                    <Icon path={mdiMapMarker} size={0.7} />
                    <span>{job.location}</span>
                  </div>
                  <div className="detail-item">
                    <Icon path={mdiCurrencyUsd} size={0.7} />
                    <span>{formatSalary(job.salary_min, job.salary_max, job.salary_unit)}</span>
                  </div>
                  <div className="detail-item">
                    <Icon path={mdiClock} size={0.7} />
                    <span>
                      {daysLeft > 0 
                        ? `Còn ${daysLeft} ngày để ứng tuyển` 
                        : 'Đã hết hạn ứng tuyển'}
                    </span>
                  </div>
                </div>

                <div className="saved-job-footer">
                  <div className="job-stats">
                    <span className="stat">{job.view_count || 0} lượt xem</span>
                    <span className="stat">{job.application_count || 0} ứng viên</span>
                  </div>
                  <div className="job-actions">
                    <Link 
                      to={`/job/${job.id}`} 
                      className="btn btn-secondary" // Using generic btn-secondary
                    >
                      <span>Xem chi tiết</span>
                      <Icon path={mdiChevronRight} size={0.8} />
                    </Link>
                    <Link 
                      to={`/job/${job.id}`} 
                      className="btn btn-primary" // Using generic btn-primary
                    >
                      Ứng tuyển ngay
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty-saved-jobs">
          <div className="empty-icon">
            <Icon path={mdiStarOutline} size={3} />
          </div>
          <h3>Chưa có công việc nào được lưu</h3>
          <p>Khi bạn lưu công việc, nó sẽ xuất hiện ở đây</p>
          <Link to="/candidate/jobs" className="btn btn-primary">
            <Icon path={mdiBriefcase} size={0.8} />
            <span>Tìm việc ngay</span>
          </Link>
        </div>
      )}
    </div>
  );
}