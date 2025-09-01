import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

const mockData = [
  { month: 'Jan', forecast: 2400, actual: 2100 },
  { month: 'Feb', forecast: 2800, actual: 2200 },
  { month: 'Mar', forecast: 3200, actual: 2600 },
  { month: 'Apr', forecast: 2000, actual: 2400 },
  { month: 'May', forecast: 3600, actual: 3000 },
  { month: 'Jun', forecast: 4000, actual: 3200 },
];

export function ForecastChart() {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={mockData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar 
            dataKey="forecast" 
            fill="hsl(var(--primary))" 
            fillOpacity={0.3}
            name="Forecast" 
          />
          <Bar 
            dataKey="actual" 
            fill="hsl(var(--accent))" 
            name="Actual" 
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
