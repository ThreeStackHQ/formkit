'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface DataPoint {
  date: string;
  count: number;
}

interface SubmissionChartProps {
  data: DataPoint[];
}

export function SubmissionChart({ data }: SubmissionChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
        No submission data for this period.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
        <XAxis
          dataKey="date"
          tick={{ fill: '#6b7280', fontSize: 12 }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fill: '#6b7280', fontSize: 12 }}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#111827',
            border: '1px solid #374151',
            borderRadius: '8px',
            color: '#f3f4f6',
            fontSize: 13,
          }}
          labelStyle={{ color: '#9ca3af', marginBottom: 4 }}
          cursor={{ stroke: '#14b8a6', strokeWidth: 1, strokeDasharray: '4 4' }}
        />
        <Line
          type="monotone"
          dataKey="count"
          stroke="#14b8a6"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: '#14b8a6', stroke: '#0d9488', strokeWidth: 2 }}
          name="Submissions"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
