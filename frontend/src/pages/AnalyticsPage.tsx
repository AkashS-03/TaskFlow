import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CalendarCheck2, CheckCircle2, TrendingUp } from 'lucide-react';
import { useDashboardProductivity } from '@/hooks/useDashboard';
import { CardSkeleton, ErrorState } from '@/components/ui/States';

const tooltipStyle = {
  backgroundColor: '#0F172A',
  borderColor: '#1E293B',
  borderRadius: '12px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export function AnalyticsPage() {
  const productivityQuery = useDashboardProductivity();
  const data = productivityQuery.data;

  if (productivityQuery.isLoading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-2xl bg-white dark:bg-navy-850" />
          <div className="h-80 animate-pulse rounded-2xl bg-white dark:bg-navy-850" />
        </div>
      </div>
    );
  }

  if (productivityQuery.isError || !data) {
    return (
      <ErrorState
        title="Unable to load analytics"
        onRetry={() => void productivityQuery.refetch()}
      />
    );
  }

  const summaryCards = [
    {
      label: 'Completion Rate',
      value: `${data.summary.completionRate}%`,
      sub: `${data.summary.completedTasks} of ${data.summary.totalTasks} tasks`,
      icon: Award,
      color: 'text-blue-500 bg-blue-500/10',
    },
    {
      label: 'Completed (7 Days)',
      value: data.summary.completedLast7Days,
      sub: 'Weekly velocity',
      icon: TrendingUp,
      color: 'text-emerald-500 bg-emerald-500/10',
    },
    {
      label: 'Completed (30 Days)',
      value: data.summary.completedLast30Days,
      sub: 'Monthly output',
      icon: CalendarCheck2,
      color: 'text-violet-500 bg-violet-500/10',
    },
    {
      label: 'Total Tracked',
      value: data.summary.totalTasks,
      sub: 'Across all categories',
      icon: CheckCircle2,
      color: 'text-cyan-500 bg-cyan-500/10',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Productivity Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Real-time metrics computed directly from your task history and completions.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800/80 dark:bg-navy-850"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`rounded-xl p-2 ${card.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Weekly + Monthly Productivity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Weekly Productivity
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Tasks created vs completed in the last 7 days
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weeklyProductivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="completed" name="Completed" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="created" name="Created" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Monthly Productivity (30 Days)
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Daily completions and task intake over the last 30 days
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyProductivity}>
                <defs>
                  <linearGradient id="monthCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={11}
                  interval={4}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#monthCompleted)"
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#3B82F6"
                  strokeWidth={1.5}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Distributions + Completion Trend */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Priority Distribution
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Breakdown of tasks by urgency level
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.priorityDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {data.priorityDistribution.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Status Distribution
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Current tasks across workflow columns
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.statusDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" name="Tasks" radius={[8, 8, 0, 0]}>
                  {data.statusDistribution.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Completion Trends (14 Days)
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Recent completion momentum
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.completionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis
                  dataKey="label"
                  stroke="#94A3B8"
                  fontSize={11}
                  interval={2}
                  tickLine={false}
                />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#8B5CF6"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#8B5CF6' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Breakdown */}
      {data.categoryBreakdown.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800/80 dark:bg-navy-850">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Tasks by Category
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Workload distribution across your custom categories
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryBreakdown} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis type="number" allowDecimals={false} stroke="#94A3B8" fontSize={12} />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#94A3B8"
                  fontSize={12}
                  width={110}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Tasks" fill="#3B82F6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

