import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import SectionCard from "@/components/SectionCard";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { monthlyInspections, severityBreakdown } from "@/data/sampleData";

const axis = {
  stroke: "var(--color-muted-foreground)",
  fontSize: 12,
  tickLine: false,
  axisLine: false,
};

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--color-border)",
  background: "var(--color-card)",
  fontSize: 12,
  color: "var(--color-foreground)",
};

const rangeData = {
  "Last 7 Days": [
    { month: "Mon", inspections: 2, defects: 3, reports: 1 },
    { month: "Tue", inspections: 4, defects: 5, reports: 2 },
    { month: "Wed", inspections: 3, defects: 4, reports: 2 },
    { month: "Thu", inspections: 5, defects: 7, reports: 3 },
    { month: "Fri", inspections: 4, defects: 6, reports: 3 },
    { month: "Sat", inspections: 3, defects: 4, reports: 2 },
    { month: "Sun", inspections: 3, defects: 2, reports: 2 },
  ],

  "Last 30 Days": [
    { month: "Week 1", inspections: 8, defects: 11, reports: 5 },
    { month: "Week 2", inspections: 12, defects: 16, reports: 8 },
    { month: "Week 3", inspections: 10, defects: 14, reports: 7 },
    { month: "Week 4", inspections: 14, defects: 19, reports: 10 },
  ],

  "Last 6 Months": monthlyInspections,

  "Last 12 Months": [
    { month: "Aug", inspections: 7, defects: 10, reports: 5 },
    { month: "Sep", inspections: 9, defects: 13, reports: 6 },
    { month: "Oct", inspections: 11, defects: 15, reports: 8 },
    { month: "Nov", inspections: 13, defects: 18, reports: 9 },
    { month: "Dec", inspections: 10, defects: 14, reports: 7 },
    { month: "Jan", inspections: 12, defects: 17, reports: 9 },
    { month: "Feb", inspections: 9, defects: 14, reports: 7 },
    { month: "Mar", inspections: 12, defects: 19, reports: 10 },
    { month: "Apr", inspections: 11, defects: 15, reports: 9 },
    { month: "May", inspections: 16, defects: 24, reports: 13 },
    { month: "Jun", inspections: 14, defects: 21, reports: 12 },
    { month: "Jul", inspections: 24, defects: 31, reports: 18 },
  ],
};

export default function InspectionAnalytics() {
  const [tab, setTab] = useState("inspections");
  const [range, setRange] = useState("Last 30 Days");

useEffect(() => {
  const handleRangeChange = (event) => {
    setRange(event.detail);
  };

  window.addEventListener("nimastruct-range-change", handleRangeChange);

  return () => {
    window.removeEventListener(
      "nimastruct-range-change",
      handleRangeChange
    );
  };
}, []);

  const chartData = rangeData[range] ?? monthlyInspections;

  return (
    <SectionCard
      title="Structural Inspection Analytics"
      description="Monthly inspection volume, findings and reporting output."
      action={
        <Select value={range} onValueChange={setRange}>
          <SelectTrigger
            className="h-9 w-[150px] rounded-xl"
            aria-label="Analytics date filter"
          >
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            {[
              "Last 7 Days",
              "Last 30 Days",
              "Last 6 Months",
              "Last 12 Months",
            ].map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="rounded-xl">
          <TabsTrigger value="inspections" className="rounded-lg">
            Inspections
          </TabsTrigger>

          <TabsTrigger value="defects" className="rounded-lg">
            Defects
          </TabsTrigger>

          <TabsTrigger value="severity" className="rounded-lg">
            Severity
          </TabsTrigger>

          <TabsTrigger value="reports" className="rounded-lg">
            Reports
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-5 h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {tab === "severity" ? (
            <BarChart
              data={severityBreakdown}
              margin={{ left: -18, right: 8, top: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
              />

              <XAxis dataKey="name" {...axis} />
              <YAxis {...axis} />

              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: "var(--color-muted)" }}
              />

              <Bar
                dataKey="value"
                radius={[8, 8, 0, 0]}
                maxBarSize={48}
              >
                {severityBreakdown.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          ) : tab === "reports" ? (
            <LineChart
              data={chartData}
              margin={{ left: -18, right: 8, top: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
              />

              <XAxis dataKey="month" {...axis} />
              <YAxis {...axis} />

              <Tooltip contentStyle={tooltipStyle} />

              <Line
                type="monotone"
                dataKey="reports"
                stroke="var(--color-brand)"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "var(--color-brand)" }}
              />
            </LineChart>
          ) : (
            <BarChart
              data={chartData}
              margin={{ left: -18, right: 8, top: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--color-border)"
              />

              <XAxis dataKey="month" {...axis} />
              <YAxis {...axis} />

              <Tooltip
                contentStyle={tooltipStyle}
                cursor={{ fill: "var(--color-muted)" }}
              />

              <Bar
                dataKey={tab === "defects" ? "defects" : "inspections"}
                radius={[8, 8, 0, 0]}
                maxBarSize={40}
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={entry.month}
                    fill={
                      index === chartData.length - 1
                        ? "var(--color-brand)"
                        : "var(--color-border)"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </SectionCard>
  );
}