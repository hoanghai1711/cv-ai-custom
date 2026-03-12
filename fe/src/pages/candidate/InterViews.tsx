/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import Icon from '@mdi/react';
import {
    mdiCalendar,
    mdiClock,
    mdiMapMarker,
    mdiCheckCircle,
    mdiCloseCircle,
    mdiHelpCircle,
    mdiRefresh,
    mdiCalendarClock,
    mdiEye,
    mdiVideo,
    mdiOfficeBuilding,
    mdiCalendarCheck
} from '@mdi/js';
import { useToastContext } from '../../components/contexts/ToastContext';
import CandidateLayout from '../../layouts/CandidateLayout';
import {
    Container,
    Row,
    Col,
    Card,
    Button,
    Modal,
    Form,
    Badge,
    Spinner,
 
    Nav,
    Alert,

    Placeholder
} from 'react-bootstrap';

interface Interview {
    id: number;
    scheduled_at: string;
    interview_type: string;
    location: string | null;
    meeting_link: string | null;
    notes: string | null;
    duration_minutes: number;
    status: string;
    candidate_response: string;
    candidate_response_at: string | null;
    candidate_response_notes: string | null;
    result: string | null;
    rating: number | null;
    feedback: string | null;
    created_at: string;
    updated_at: string;

    // Các accessor từ Laravel
    is_upcoming?: boolean;
    is_past?: boolean;
    can_respond?: boolean;
    formatted_scheduled_at?: string;
    time_remaining?: string;
    interview_type_text?: string;
    candidate_response_text?: string;
    status_text?: string;
    status_color?: string;

    application: {
        id: number;
        status: string;
        applied_at: string;
        job_post: {
            id: number;
            title: string;
            company_name: string;
            location: string;
            department?: {
                id: number;
                name: string;
            };
            recruiter?: {
                id: string;
                name: string;
                email: string;
                company_name?: string;
            };
        };
    };
    interviewer?: {
        id: string;
        name: string;
        email: string;
    };
}

interface InterviewStats {
    total: number;
    upcoming: number;
    completed: number;
    pending_response: number;
    acceptance_rate: number;
}

export default function CandidateInterviews() {
    const navigate = useNavigate();
    const toast = useToastContext();

    const [interviews, setInterviews] = useState<Interview[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<InterviewStats>({
        total: 0,
        upcoming: 0,
        completed: 0,
        pending_response: 0,
        acceptance_rate: 0
    });
    const [activeTab, setActiveTab] = useState('upcoming'); // upcoming, pending, completed, all
    const [showRespondModal, setShowRespondModal] = useState(false);
    const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
    const [responseNotes, setResponseNotes] = useState('');
    const [responding, setResponding] = useState(false);

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const fetchInterviews = async () => {
        setLoading(true);
        try {
            const params: any = {};
            if (activeTab === 'upcoming') params.status = 'upcoming';
            else if (activeTab === 'pending') params.response = 'pending';
            else if (activeTab === 'completed') params.status = 'completed';

            const response = await api.get('/interviews', { params });

            if (response.data.success) {
                setInterviews(response.data.data?.data || response.data.data || []);
            }
        } catch (error: any) {
            console.error('Error fetching interviews:', error);
            if (error.response?.status === 401) {
                localStorage.removeItem('access_token');
                localStorage.removeItem('user');
                toast.error('Phiên đăng nhập đã hết hạn');
                navigate('/login');
                return;
            }
            toast.error('Không thể tải danh sách phỏng vấn');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/interviews/stats');
            if (response.data.success) {
                setStats(response.data.data);
            }
        } catch (error: any) {
            console.error('Error fetching interview stats:', error);
        }
    };

    useEffect(() => {
        fetchInterviews();
        fetchStats();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab]);

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getTimeRemaining = (scheduledAt: string) => {
        const now = new Date();
        const scheduled = new Date(scheduledAt);
        const diff = scheduled.getTime() - now.getTime();

        if (diff <= 0) return 'Đã qua';

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

        if (days > 0) return `${days} ngày ${hours} giờ`;
        if (hours > 0) return `${hours} giờ ${minutes} phút`;
        return `${minutes} phút`;
    };

    const getInterviewTypeText = (type: string) => {
        return type === 'online' ? 'Trực tuyến' : 'Trực tiếp';
    };

    const getResponseText = (response: string) => {
        const responses: Record<string, string> = {
            pending: 'Chờ phản hồi',
            accepted: 'Đã chấp nhận',
            rejected: 'Đã từ chối',
            tentative: 'Cân nhắc'
        };
        return responses[response] || 'Không xác định';
    };

    const getResponseColor = (response: string) => {
        const colors: Record<string, string> = {
            pending: 'warning',
            accepted: 'success',
            rejected: 'danger',
            tentative: 'info'
        };
        return colors[response] || 'secondary';
    };

    const getStatusText = (status: string) => {
        const statuses: Record<string, string> = {
            scheduled: 'Đã lên lịch',
            completed: 'Đã hoàn thành',
            cancelled: 'Đã hủy',
            rescheduled: 'Đã dời lịch'
        };
        return statuses[status] || 'Không xác định';
    };

    const getStatusColor = (status: string) => {
        const colors: Record<string, string> = {
            scheduled: 'primary',
            completed: 'success',
            cancelled: 'danger',
            rescheduled: 'warning'
        };
        return colors[status] || 'secondary';
    };

    const canRespond = (interview: Interview) => {
        return interview.candidate_response === 'pending'
            && new Date(interview.scheduled_at) > new Date()
            && ['scheduled', 'rescheduled'].includes(interview.status);
    };

    const handleRespond = (interview: Interview) => {
        setSelectedInterview(interview);
        setResponseNotes('');
        setShowRespondModal(true);
    };

    const submitResponse = async (response: string) => {
        if (!selectedInterview) return;

        setResponding(true);
        try {
            const payload = {
                response,
                notes: responseNotes
            };

            const responseApi = await api.put(`/interviews/${selectedInterview.id}/respond`, payload);

            if (responseApi.data.success) {
                toast.success('Đã gửi phản hồi thành công');
                setShowRespondModal(false);
                fetchInterviews();
                fetchStats();
            } else {
                toast.error(responseApi.data.message || 'Gửi phản hồi thất bại');
            }
        } catch (error: any) {
            console.error('Error responding to interview:', error);
            toast.error(error.response?.data?.message || 'Gửi phản hồi thất bại');
        } finally {
            setResponding(false);
        }
    };

    const joinInterview = (interview: Interview) => {
        if (interview.interview_type === 'online' && interview.meeting_link) {
            window.open(interview.meeting_link, '_blank');
        }
    };

    const viewInterviewDetails = (interview: Interview) => {
        navigate(`/candidate/interviews/${interview.id}`);
    };

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        toast.success('Đăng xuất thành công');
        navigate('/login');
    };

    return (
        <CandidateLayout
           
            userName={user.name || 'Ứng viên'}
            handleLogout={handleLogout}
            showWelcomeSection={false}
            showSearchBar={false}
            showStatsSection={false}
            showQuickActions={false}
        >
            <Container fluid className="py-4">
                {/* Header */}
                <Row className="mb-4 align-items-center">
                    <Col>
                        <div className="d-flex align-items-center">
                            <Icon path={mdiCalendar} size={1.2} className="text-primary me-3" />
                            <h2 className="mb-0">Lịch phỏng vấn của tôi</h2>
                        </div>
                    </Col>
                    <Col xs="auto">
                        <Button
                            variant="outline-secondary"
                            onClick={() => {
                                fetchInterviews();
                                fetchStats();
                            }}
                            disabled={loading}
                        >
                            <Icon
                                path={mdiRefresh}
                                size={0.8}
                                className={loading ? 'spin' : ''}
                            />
                            <span className="ms-2">Làm mới</span>
                        </Button>
                    </Col>
                </Row>

                {/* Stats Cards */}
                <Row className="mb-4 g-3">
                    <Col xs={6} md={3}>
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <div className="d-flex align-items-center">
                                    <div className="bg-primary rounded p-3 me-3">
                                        <Icon path={mdiCalendarClock} size={1} className="text-white" />
                                    </div>
                                    <div>
                                        <h3 className="mb-0">{stats.total}</h3>
                                        <p className="text-muted mb-0">Tổng số phỏng vấn</p>
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col xs={6} md={3}>
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <div className="d-flex align-items-center">
                                    <div className="bg-warning rounded p-3 me-3">
                                        <Icon path={mdiClock} size={1} className="text-white" />
                                    </div>
                                    <div>
                                        <h3 className="mb-0">{stats.upcoming}</h3>
                                        <p className="text-muted mb-0">Sắp diễn ra</p>
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col xs={6} md={3}>
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <div className="d-flex align-items-center">
                                    <div className="bg-success rounded p-3 me-3">
                                        <Icon path={mdiCheckCircle} size={1} className="text-white" />
                                    </div>
                                    <div>
                                        <h3 className="mb-0">{stats.completed}</h3>
                                        <p className="text-muted mb-0">Đã hoàn thành</p>
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col xs={6} md={3}>
                        <Card className="border-0 shadow-sm">
                            <Card.Body>
                                <div className="d-flex align-items-center">
                                    <div className="bg-danger rounded p-3 me-3">
                                        <Icon path={mdiHelpCircle} size={1} className="text-white" />
                                    </div>
                                    <div>
                                        <h3 className="mb-0">{stats.pending_response}</h3>
                                        <p className="text-muted mb-0">Chờ phản hồi</p>
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>

                {/* Tabs */}
                <Nav variant="tabs" activeKey={activeTab} className="mb-4">
                    <Nav.Item>
                        <Nav.Link
                            eventKey="upcoming"
                            onClick={() => setActiveTab('upcoming')}
                            className="d-flex align-items-center"
                        >
                            <Icon path={mdiCalendarClock} size={0.8} className="me-2" />
                            Sắp diễn ra ({stats.upcoming})
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                        <Nav.Link
                            eventKey="pending"
                            onClick={() => setActiveTab('pending')}
                            className="d-flex align-items-center"
                        >
                            <Icon path={mdiHelpCircle} size={0.8} className="me-2" />
                            Chờ phản hồi ({stats.pending_response})
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                        <Nav.Link
                            eventKey="completed"
                            onClick={() => setActiveTab('completed')}
                            className="d-flex align-items-center"
                        >
                            <Icon path={mdiCalendarCheck} size={0.8} className="me-2" />
                            Đã hoàn thành ({stats.completed})
                        </Nav.Link>
                    </Nav.Item>
                    <Nav.Item>
                        <Nav.Link
                            eventKey="all"
                            onClick={() => setActiveTab('all')}
                            className="d-flex align-items-center"
                        >
                            <Icon path={mdiCalendar} size={0.8} className="me-2" />
                            Tất cả ({stats.total})
                        </Nav.Link>
                    </Nav.Item>
                </Nav>

                {/* Interviews List */}
                {loading ? (
                    <Row>
                        <Col>
                            {[1, 2, 3].map(i => (
                                <Card key={i} className="mb-3 shadow-sm">
                                    <Card.Body>
                                        <Placeholder as={Card.Title} animation="glow">
                                            <Placeholder xs={6} />
                                        </Placeholder>
                                        <Placeholder as={Card.Text} animation="glow">
                                            <Placeholder xs={8} /> <Placeholder xs={4} />
                                            <Placeholder xs={5} /> <Placeholder xs={7} />
                                        </Placeholder>
                                    </Card.Body>
                                </Card>
                            ))}
                        </Col>
                    </Row>
                ) : interviews.length === 0 ? (
                    <Row>
                        <Col>
                            <Card className="text-center border-0 shadow-sm">
                                <Card.Body className="py-5">
                                    <div className="mb-4">
                                        <Icon path={mdiCalendar} size={4} className="text-muted" />
                                    </div>
                                    <h3 className="mb-2">Chưa có lịch phỏng vấn</h3>
                                    <p className="text-muted mb-4">
                                        Bạn chưa có lịch phỏng vấn nào{' '}
                                        {activeTab !== 'all'
                                            ? `ở mục ${
                                                  activeTab === 'upcoming'
                                                      ? 'Sắp diễn ra'
                                                      : activeTab === 'pending'
                                                      ? 'Chờ phản hồi'
                                                      : 'Đã hoàn thành'
                                              }`
                                            : ''}
                                    </p>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                ) : (
                    <Row>
                        <Col>
                            <div className="d-flex flex-column gap-3">
                                {interviews.map(interview => (
                                    <Card key={interview.id} className="shadow-sm hover-shadow">
                                        <Card.Body>
                                            <Row className="align-items-start">
                                                <Col md={8}>
                                                    <h5 className="mb-2">{interview.application.job_post.title}</h5>
                                                    <div className="d-flex align-items-center mb-3">
                                                        <Icon path={mdiOfficeBuilding} size={0.7} className="me-2 text-muted" />
                                                        <span className="text-muted">
                                                            {interview.application.job_post.company_name}
                                                        </span>
                                                    </div>
                                                    
                                                    <div className="d-flex flex-wrap gap-3 mb-3">
                                                        <div className="d-flex align-items-center">
                                                            <Icon path={mdiCalendar} size={0.7} className="me-2 text-muted" />
                                                            <small className="text-muted">
                                                                {formatDate(interview.scheduled_at)}
                                                            </small>
                                                        </div>
                                                        <div className="d-flex align-items-center">
                                                            <Icon path={mdiClock} size={0.7} className="me-2 text-muted" />
                                                            <small className="text-muted">
                                                                {interview.duration_minutes} phút
                                                            </small>
                                                        </div>
                                                        <div className="d-flex align-items-center">
                                                            <Icon
                                                                path={
                                                                    interview.interview_type === 'online'
                                                                        ? mdiVideo
                                                                        : mdiMapMarker
                                                                }
                                                                size={0.7}
                                                                className="me-2 text-muted"
                                                            />
                                                            <small className="text-muted">
                                                                {getInterviewTypeText(interview.interview_type)}
                                                                {interview.interview_type === 'offline' && interview.location && (
                                                                    <span className="ms-1">- {interview.location}</span>
                                                                )}
                                                            </small>
                                                        </div>
                                                    </div>

                                                    {interview.interviewer && (
                                                        <div className="mb-2">
                                                            <small>
                                                                <strong>Người phỏng vấn:</strong>{' '}
                                                                {interview.interviewer.name}
                                                            </small>
                                                        </div>
                                                    )}

                                                    {interview.notes && (
                                                        <div className="mb-2">
                                                            <small>
                                                                <strong>Ghi chú:</strong> {interview.notes}
                                                            </small>
                                                        </div>
                                                    )}

                                                    {interview.feedback && (
                                                        <div className="mb-2">
                                                            <small>
                                                                <strong>Phản hồi:</strong> {interview.feedback}
                                                            </small>
                                                        </div>
                                                    )}
                                                </Col>

                                                <Col md={4}>
                                                    <div className="d-flex flex-column gap-2">
                                                        <div className="d-flex flex-wrap gap-2 mb-2">
                                                            <Badge bg={getResponseColor(interview.candidate_response)}>
                                                                {getResponseText(interview.candidate_response)}
                                                            </Badge>
                                                            <Badge bg={getStatusColor(interview.status)}>
                                                                {getStatusText(interview.status)}
                                                            </Badge>
                                                        </div>
                                                        
                                                        {interview.status === 'scheduled' && new Date(interview.scheduled_at) > new Date() && (
                                                            <div className="d-flex align-items-center bg-warning bg-opacity-10 p-2 rounded">
                                                                <Icon path={mdiClock} size={0.7} className="me-2 text-warning" />
                                                                <small className="text-warning">
                                                                    {getTimeRemaining(interview.scheduled_at)}
                                                                </small>
                                                            </div>
                                                        )}

                                                        <div className="d-flex flex-wrap gap-2 mt-2">
                                                            <Button
                                                                variant="outline-secondary"
                                                                size="sm"
                                                                onClick={() => viewInterviewDetails(interview)}
                                                                className="d-flex align-items-center"
                                                            >
                                                                <Icon path={mdiEye} size={0.7} className="me-1" />
                                                                Chi tiết
                                                            </Button>

                                                            {canRespond(interview) && (
                                                                <Button
                                                                    variant="primary"
                                                                    size="sm"
                                                                    onClick={() => handleRespond(interview)}
                                                                    className="d-flex align-items-center"
                                                                >
                                                                    <Icon path={mdiCheckCircle} size={0.7} className="me-1" />
                                                                    Phản hồi lời mời
                                                                </Button>
                                                            )}

                                                            {interview.candidate_response === 'accepted' &&
                                                                interview.interview_type === 'online' &&
                                                                interview.meeting_link && (
                                                                    <Button
                                                                        variant="info"
                                                                        size="sm"
                                                                        onClick={() => joinInterview(interview)}
                                                                        className="d-flex align-items-center"
                                                                    >
                                                                        <Icon path={mdiVideo} size={0.7} className="me-1" />
                                                                        Tham gia phỏng vấn
                                                                    </Button>
                                                                )}
                                                        </div>
                                                    </div>
                                                </Col>
                                            </Row>
                                        </Card.Body>
                                    </Card>
                                ))}
                            </div>
                        </Col>
                    </Row>
                )}
            </Container>

            {/* Respond Modal */}
            <Modal show={showRespondModal} onHide={() => setShowRespondModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="d-flex align-items-center">
                        <Icon path={mdiCheckCircle} size={0.9} className="me-2 text-primary" />
                        Phản hồi lời mời phỏng vấn
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedInterview && (
                        <>
                            <Alert variant="light" className="mb-3">
                                <h6 className="mb-1">{selectedInterview.application.job_post.title}</h6>
                                <p className="mb-1 text-muted">{selectedInterview.application.job_post.company_name}</p>
                                <p className="mb-1">
                                    <strong>Thời gian:</strong> {formatDate(selectedInterview.scheduled_at)}
                                </p>
                                <p className="mb-0">
                                    <strong>Hình thức:</strong>{' '}
                                    {getInterviewTypeText(selectedInterview.interview_type)}
                                </p>
                            </Alert>

                            <Form.Group className="mb-3">
                                <Form.Label>Ghi chú (không bắt buộc)</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    value={responseNotes}
                                    onChange={(e) => setResponseNotes(e.target.value)}
                                    placeholder="Nhập ghi chú của bạn (nếu có)..."
                                />
                            </Form.Group>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowRespondModal(false)} disabled={responding}>
                        Hủy
                    </Button>
                    <Button
                        variant="danger"
                        onClick={() => submitResponse('rejected')}
                        disabled={responding}
                        className="d-flex align-items-center"
                    >
                        {responding ? (
                            <Spinner animation="border" size="sm" className="me-2" />
                        ) : (
                            <Icon path={mdiCloseCircle} size={0.8} className="me-2" />
                        )}
                        Từ chối
                    </Button>
                    <Button
                        variant="success"
                        onClick={() => submitResponse('accepted')}
                        disabled={responding}
                        className="d-flex align-items-center"
                    >
                        {responding ? (
                            <Spinner animation="border" size="sm" className="me-2" />
                        ) : (
                            <Icon path={mdiCheckCircle} size={0.8} className="me-2" />
                        )}
                        Chấp nhận
                    </Button>
                </Modal.Footer>
            </Modal>

            <style>
                {`
                .spin {
                    animation: spin 1s linear infinite;
                }
                
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                
                .hover-shadow {
                    transition: box-shadow 0.2s ease;
                }
                
                .hover-shadow:hover {
                    box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
                }
                
                .nav-tabs .nav-link {
                    border-radius: 8px 8px 0 0;
                    padding: 12px 20px;
                    font-weight: 500;
                }
                
                .nav-tabs .nav-link.active {
                    background-color: #1e3c72;
                    border-color: #1e3c72;
                    color: white;
                }
                
                .nav-tabs .nav-link:not(.active) {
                    background-color: #f1f5f9;
                    border-color: #dee2e6;
                    color: #475569;
                }
                
                .nav-tabs .nav-link:hover:not(.active) {
                    background-color: #e2e8f0;
                    border-color: #cbd5e1;
                }
                `}
            </style>
        </CandidateLayout>
    );
}