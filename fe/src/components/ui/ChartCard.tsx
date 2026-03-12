import React from 'react';
import { Card } from 'react-bootstrap';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface ChartCardProps {
  title: string;
  data: Array<{ month: string; applications: number }>;
}

const ChartCard: React.FC<ChartCardProps> = ({ title, data }) => {
  return (
    <Card className="mb-4 border-0 shadow-sm">
      <Card.Body>
        <h5 className="card-title fw-bold mb-4">
          <i className="bi bi-bar-chart-line me-2"></i>
          {title}
        </h5>
        {data.length === 0 ? (
          <p className="text-muted text-center py-5">Chưa có dữ liệu</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="applications" fill="#2a5298" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card.Body>
    </Card>
  );
};

export default ChartCard;