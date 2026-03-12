import React from 'react';
import { Card, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';

interface QuickActionCardProps {
  userType: 'candidate' | 'recruitment' | 'admin';
}

const QuickActionCard: React.FC<QuickActionCardProps> = ({ userType }) => {
  const navigate = useNavigate();

  const candidateActions = [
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

  const recruitmentActions = [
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

  const adminActions = [
    {
      title: 'Duyệt tin',
      icon: <i className="bi bi-check2-circle fs-4"></i>,
      description: 'Duyệt tin tuyển dụng',
      path: '/admin/job-posts/pending',
    },
    {
      title: 'Quản lý user',
      icon: <i className="bi bi-people fs-4"></i>,
      description: 'Quản lý người dùng',
      path: '/admin/users',
    },
    {
      title: 'Cài đặt',
      icon: <i className="bi bi-gear fs-4"></i>,
      description: 'Cấu hình hệ thống',
      path: '/admin/settings',
    },
  ];

  let actions: any[] = [];
  if (userType === 'candidate') actions = candidateActions;
  else if (userType === 'recruitment') actions = recruitmentActions;
  else if (userType === 'admin') actions = adminActions;
  else return null;

  return (
    <Card className="mb-4 border-0 shadow-sm">
      <Card.Body>
        <h5 className="card-title fw-bold mb-4">
          <i className="bi bi-lightning me-2"></i>
          Thao tác nhanh
        </h5>
        <Row>
          {actions.map((action, index) => (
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
                      backgroundColor: '#e6f0ff',
                      color: '#2a5298',
                      width: '70px',
                      height: '70px',
                    }}
                  >
                    {action.icon}
                  </div>
                  <h6 className="fw-bold mb-2">{action.title}</h6>
                  <p className="text-muted small mb-0">{action.description}</p>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </Card.Body>
    </Card>
  );
};

export default QuickActionCard;