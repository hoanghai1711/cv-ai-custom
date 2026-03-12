import React from 'react';
import { Card, Row, Col, Form, Button } from 'react-bootstrap';

interface JobSearchBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  handleSearchSubmit: () => void;
  handleKeyPress: (e: React.KeyboardEvent) => void;
}

const JobSearchBar: React.FC<JobSearchBarProps> = ({
  searchQuery,
  setSearchQuery,
  handleSearchSubmit,
  handleKeyPress,
}) => {
  return (
    <Card className="mb-4 border-0 shadow-sm">
      <Card.Body className="p-4">
        <h2 className="h5 fw-bold mb-3">
          <i className="bi bi-search me-2"></i>
          Tìm kiếm việc làm
        </h2>
        <Row className="g-3">
          <Col md={4}>
            <Form.Group>
              <Form.Label className="fw-semibold">Tên công việc</Form.Label>
              <Form.Control
                type="text"
                placeholder="Nhập chức danh, kỹ năng..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label className="fw-semibold">Mức lương</Form.Label>
              <Form.Select defaultValue="">
                <option value="">Tất cả</option>
                <option value="0-10">Dưới 10 triệu</option>
                <option value="10-20">10 - 20 triệu</option>
                <option value="20-30">20 - 30 triệu</option>
                <option value="30-50">30 - 50 triệu</option>
                <option value="50+">Trên 50 triệu</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label className="fw-semibold">Kinh nghiệm</Form.Label>
              <Form.Select defaultValue="">
                <option value="">Tất cả</option>
                <option value="intern">Không yêu cầu</option>
                <option value="fresher">Dưới 1 năm</option>
                <option value="junior">1-2 năm</option>
                <option value="middle">3-5 năm</option>
                <option value="senior">Trên 5 năm</option>
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={2}>
            <Form.Group>
              <Form.Label className="fw-semibold">Địa điểm</Form.Label>
              <Form.Control
                type="text"
                placeholder="Thành phố, tỉnh..."
              />
            </Form.Group>
          </Col>
          <Col md={2} className="d-flex align-items-end">
            <Button
              variant="primary"
              onClick={handleSearchSubmit}
              className="w-100"
            >
              <i className="bi bi-search me-2"></i>
              Tìm kiếm
            </Button>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
};

export default JobSearchBar;