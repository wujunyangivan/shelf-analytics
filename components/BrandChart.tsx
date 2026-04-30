'use client';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { CHART_COLORS } from '@/lib/utils';

type BrandData = { brand: string; facings: number; percentage: number };

export default function BrandChart({ data }: { data: BrandData[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          dataKey="facings"
          nameKey="brand"
        >
          {data.map((_, i) => (
            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value: number, name: string, props) => [
            `${value} facings (${props.payload.percentage}%)`,
            name,
          ]}
        />
        <Legend formatter={(value) => <span className="text-sm text-gray-700">{value}</span>} />
      </PieChart>
    </ResponsiveContainer>
  );
}
