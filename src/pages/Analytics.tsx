import React, { useState, useEffect } from 'react';
import { AppLayout } from '../components/Layout/AppLayout';
import { Card } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import {
  ChartContainer,
  ChartTooltip,
  ChartLegend,
} from '../components/ui/chart';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend as RechartsLegend,
} from 'recharts';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { analyticsApi, DashboardData, LeadAnalytics, CampaignAnalytics, FlowAnalytics, MessageAnalytics, AgentAnalytics, FunnelAnalytics } from '../lib/api';

// Professional color palette
const palette = {
  blue: '#2563eb', // primary
  teal: '#14b8a6', // secondary
  orange: '#f59e42',
  purple: '#a78bfa',
  yellow: '#fde047',
  green: '#22c55e',
  gray: '#e5e7eb',
  darkGray: '#64748b',
  lightBlue: '#dbeafe',
  lightTeal: '#ccfbf1',
  lightOrange: '#ffedd5',
  lightPurple: '#ede9fe',
  lightYellow: '#fef9c3',
  lightGreen: '#dcfce7',
};

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = Array.from({ length: 24 }, (_, i) => i);

export default function Analytics() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [leadsData, setLeadsData] = useState<LeadAnalytics | null>(null);
  const [campaignsData, setCampaignsData] = useState<CampaignAnalytics | null>(null);
  const [flowsData, setFlowsData] = useState<FlowAnalytics | null>(null);
  const [messagesData, setMessagesData] = useState<MessageAnalytics | null>(null);
  const [agentsData, setAgentsData] = useState<AgentAnalytics | null>(null);
  const [funnelData, setFunnelData] = useState<FunnelAnalytics | null>(null);

  // Agent table state
  const [sortKey, setSortKey] = useState('chats_handled');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateFrom, dateTo]);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    setError(null);

    const dateParams: any = {};
    if (dateFrom) dateParams.date_from = dateFrom;
    if (dateTo) dateParams.date_to = dateTo;

    try {
      const [dashboard, leads, campaigns, flows, messages, agents, funnel] = await Promise.all([
        analyticsApi.getDashboard(dateParams),
        analyticsApi.getLeads(dateParams),
        analyticsApi.getCampaigns(dateParams),
        analyticsApi.getFlows(dateParams),
        analyticsApi.getMessages(dateParams),
        analyticsApi.getAgents(dateParams),
        analyticsApi.getFunnel({ ...dateParams, flow_type: 'treatment' })
      ]);

      setDashboardData(dashboard);
      setLeadsData(leads);
      setCampaignsData(campaigns);
      setFlowsData(flows);
      setMessagesData(messages);
      setAgentsData(agents);
      setFunnelData(funnel);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch analytics data');
    } finally {
      setLoading(false);
    }
  };

  // Sort and filter agents
  const sortedAgents = agentsData?.agent_performance
    ?.filter(a => a.agent_name.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => {
      const aValue = a[sortKey as keyof typeof a] as number;
      const bValue = b[sortKey as keyof typeof b] as number;
      if (sortDir === 'asc') return aValue > bValue ? 1 : -1;
      return aValue < bValue ? 1 : -1;
    }) || [];

  // Prepare chart data from API responses
  const dailyMessagesData = messagesData?.daily_messages?.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' }),
    incoming: item.incoming,
    outgoing: item.outgoing,
    total: item.incoming + item.outgoing
  })) || [];

  const leadsSourceData = leadsData?.source_breakdown ? [
    { name: 'Facebook', value: leadsData.source_breakdown.Facebook, color: palette.blue },
    { name: 'WhatsApp', value: leadsData.source_breakdown.WhatsApp, color: palette.teal },
    { name: 'Business Listing', value: leadsData.source_breakdown['Business Listing'], color: palette.orange },
  ] : [];

  const peakHoursData = messagesData?.peak_hours?.map(item => ({
    hour: item.hour,
    messages: item.count
  })) || [];

  const cityData = leadsData?.city_breakdown?.slice(0, 10).map((city, i) => ({
    city: city.city,
    leads: city.count,
    color: [palette.blue, palette.teal, palette.purple, palette.orange, palette.green][i % 5]
  })) || [];

  const funnelStepsData = funnelData?.steps?.map((step, i) => ({
    step: step.step_name,
    count: step.count,
    conversionRate: step.conversion_rate * 100,
    dropoffRate: step.dropoff_rate * 100,
    color: [palette.blue, palette.teal, palette.purple, palette.orange, palette.green][i % 5]
  })) || [];

  if (loading) {
    return (
      <AppLayout>
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading analytics data...</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="text-red-600 mb-4">❌</div>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={fetchAnalyticsData}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex-1 flex flex-col h-screen bg-gray-50">
        <div className="p-6 bg-white border-b border-gray-200">
          {/* Date Filter */}
          <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
            <div className="flex flex-col md:flex-row gap-2">
              <input
                type="date"
                placeholder="From date"
                className="border rounded px-3 py-2 text-sm"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
              />
              <input
                type="date"
                placeholder="To date"
                className="border rounded px-3 py-2 text-sm"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
              />
              <button
                onClick={() => { setDateFrom(''); setDateTo(''); }}
                className="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300 text-sm"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Dashboard Overview Cards */}
          {dashboardData && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <Card className="p-4 bg-gradient-to-br from-blue-50 to-white border-blue-100">
                <div className="text-sm text-blue-600 mb-1">Customers</div>
                <div className="text-2xl font-bold text-blue-900">{dashboardData.customers?.total || 0}</div>
                <div className="text-xs text-blue-700">
                  Today: +{dashboardData.customers?.today || 0} | Week: +{dashboardData.customers?.week || 0}
                </div>
              </Card>
              <Card className="p-4 bg-gradient-to-br from-green-50 to-white border-green-100">
                <div className="text-sm text-green-600 mb-1">Leads</div>
                <div className="text-2xl font-bold text-green-900">{dashboardData.leads?.total || 0}</div>
                <div className="text-xs text-green-700">
                  Today: +{dashboardData.leads?.today || 0} | Week: +{dashboardData.leads?.week || 0}
                </div>
              </Card>
              <Card className="p-4 bg-gradient-to-br from-purple-50 to-white border-purple-100">
                <div className="text-sm text-purple-600 mb-1">Campaigns</div>
                <div className="text-2xl font-bold text-purple-900">{dashboardData.campaigns?.total || 0}</div>
                <div className="text-xs text-purple-700">
                  Today: +{dashboardData.campaigns?.today || 0} | Week: +{dashboardData.campaigns?.week || 0}
                </div>
              </Card>
              <Card className="p-4 bg-gradient-to-br from-orange-50 to-white border-orange-100">
                <div className="text-sm text-orange-600 mb-1">Orders</div>
                <div className="text-2xl font-bold text-orange-900">{dashboardData.orders?.total || 0}</div>
                <div className="text-xs text-orange-700">
                  Today: +{dashboardData.orders?.today || 0} | Week: +{dashboardData.orders?.week || 0}
                </div>
              </Card>
              <Card className="p-4 bg-gradient-to-br from-teal-50 to-white border-teal-100">
                <div className="text-sm text-teal-600 mb-1">Messages</div>
                <div className="text-2xl font-bold text-teal-900">{dashboardData.messages?.total || 0}</div>
                <div className="text-xs text-teal-700">
                  Today: +{dashboardData.messages?.today || 0} | Week: +{dashboardData.messages?.week || 0}
                </div>
              </Card>
            </div>
          )}

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="mb-6">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="leads">Leads</TabsTrigger>
              <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
              <TabsTrigger value="flows">Flows</TabsTrigger>
              <TabsTrigger value="agents">Agents</TabsTrigger>
              <TabsTrigger value="funnel">Funnel</TabsTrigger>
            </TabsList>
            <TabsContent value="overview">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Messages Trend */}
                <Card className="p-4 bg-gradient-to-br from-blue-50 to-white border-blue-100">
                  <div className="font-semibold mb-2 text-blue-900">Messages Trend</div>
                  <ChartContainer config={{ total: { color: palette.blue, label: 'Messages' } }}>
                    <LineChart data={dailyMessagesData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke={palette.gray} strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                      <ChartTooltip />
                      <ChartLegend />
                      <Line type="monotone" dataKey="total" stroke={palette.blue} strokeWidth={3} dot={{ r: 5, fill: palette.blue, stroke: '#fff', strokeWidth: 2 }} />
                    </LineChart>
                  </ChartContainer>
                </Card>

                {/* Peak Hours */}
                <Card className="p-4 bg-gradient-to-br from-teal-50 to-white border-teal-100">
                  <div className="font-semibold mb-2 text-teal-900">Peak Hours</div>
                  <ChartContainer config={{ messages: { color: palette.teal, label: 'Messages' } }}>
                    <BarChart data={peakHoursData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke={palette.gray} strokeDasharray="3 3" />
                      <XAxis dataKey="hour" tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                      <ChartTooltip />
                      <ChartLegend />
                      <Bar dataKey="messages" fill={palette.teal} />
                    </BarChart>
                  </ChartContainer>
                </Card>

                {/* Leads by Source */}
                <Card className="p-4 bg-gradient-to-br from-orange-50 to-white border-orange-100">
                  <div className="font-semibold mb-2 text-orange-900">Leads by Source</div>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={leadsSourceData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {leadsSourceData.map((entry, idx) => (
                          <Cell key={`cell-${idx}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip
                        contentStyle={{ borderRadius: 8, background: '#fff', border: `1px solid ${palette.gray}` }}
                        formatter={(value, name) => [value, name]}
                      />
                      <RechartsLegend iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </Card>

                {/* Top Cities */}
                <Card className="p-4 bg-gradient-to-br from-purple-50 to-white border-purple-100">
                  <div className="font-semibold mb-2 text-purple-900">Top Cities</div>
                  <ChartContainer config={{ leads: { color: palette.purple, label: 'Leads' } }}>
                    <BarChart data={cityData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid stroke={palette.gray} strokeDasharray="3 3" />
                      <XAxis dataKey="city" tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                      <ChartTooltip />
                      <ChartLegend />
                      <Bar dataKey="leads" fill={palette.purple} />
                    </BarChart>
                  </ChartContainer>
                </Card>
              </div>
            </TabsContent>
            <TabsContent value="leads">
              <h1 className="text-2xl font-bold mb-6">Lead Analytics</h1>
              {leadsData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-4 bg-gradient-to-br from-green-50 to-white border-green-100">
                    <div className="font-semibold mb-2 text-green-900">Total Leads: {leadsData.total_leads || 0}</div>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-2xl font-bold text-green-600">{leadsData.source_breakdown?.Facebook || 0}</div>
                        <div className="text-xs text-green-700">Facebook</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">{leadsData.source_breakdown?.WhatsApp || 0}</div>
                        <div className="text-xs text-green-700">WhatsApp</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">{leadsData.source_breakdown?.['Business Listing'] || 0}</div>
                        <div className="text-xs text-green-700">Business Listing</div>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4 bg-gradient-to-br from-blue-50 to-white border-blue-100">
                    <div className="font-semibold mb-2 text-blue-900">Daily Trend</div>
                    <ChartContainer config={{ count: { color: palette.blue, label: 'Leads' } }}>
                      <LineChart data={leadsData.daily_trend} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke={palette.gray} strokeDasharray="3 3" />
                        <XAxis dataKey="date" tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <ChartTooltip />
                        <ChartLegend />
                        <Line type="monotone" dataKey="count" stroke={palette.blue} strokeWidth={3} dot={{ r: 5, fill: palette.blue, stroke: '#fff', strokeWidth: 2 }} />
                      </LineChart>
                    </ChartContainer>
                  </Card>

                  <Card className="p-4 md:col-span-2 bg-gradient-to-br from-purple-50 to-white border-purple-100">
                    <div className="font-semibold mb-2 text-purple-900">Top Cities</div>
                    <ChartContainer config={{ count: { color: palette.purple, label: 'Leads' } }}>
                      <BarChart data={cityData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke={palette.gray} strokeDasharray="3 3" />
                        <XAxis dataKey="city" tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <ChartTooltip />
                        <ChartLegend />
                        <Bar dataKey="leads" fill={palette.purple} />
                      </BarChart>
                    </ChartContainer>
                  </Card>
                </div>
              )}
            </TabsContent>
            <TabsContent value="campaigns">
              <h1 className="text-2xl font-bold mb-6">Campaign Analytics</h1>
              {campaignsData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-4 bg-gradient-to-br from-purple-50 to-white border-purple-100">
                    <div className="font-semibold mb-2 text-purple-900">Campaign Overview</div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-2xl font-bold text-purple-600">{campaignsData.total_campaigns || 0}</div>
                        <div className="text-xs text-purple-700">Total Campaigns</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">{campaignsData.active_campaigns || 0}</div>
                        <div className="text-xs text-green-700">Active</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-blue-600">{(campaignsData.success_rate || 0).toFixed(1)}%</div>
                        <div className="text-xs text-blue-700">Success Rate</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-orange-600">${(campaignsData.total_cost || 0).toFixed(2)}</div>
                        <div className="text-xs text-orange-700">Total Cost</div>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4 bg-gradient-to-br from-blue-50 to-white border-blue-100">
                    <div className="font-semibold mb-2 text-blue-900">Campaign Performance</div>
                    <ChartContainer config={{ recipients: { color: palette.blue, label: 'Recipients' }, success_rate: { color: palette.green, label: 'Success Rate %' } }}>
                      <BarChart data={campaignsData.campaign_performance} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke={palette.gray} strokeDasharray="3 3" />
                        <XAxis dataKey="campaign_name" tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <ChartTooltip />
                        <ChartLegend />
                        <Bar dataKey="recipients" fill={palette.blue} />
                        <Bar dataKey="success_rate" fill={palette.green} />
                      </BarChart>
                    </ChartContainer>
                  </Card>
                </div>
              )}
            </TabsContent>
            <TabsContent value="flows">
              <h1 className="text-2xl font-bold mb-6">Flow Analytics</h1>
              {flowsData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-4 bg-gradient-to-br from-blue-50 to-white border-blue-100">
                    <div className="font-semibold mb-2 text-blue-900">Treatment Flow</div>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-2xl font-bold text-blue-600">{flowsData.treatment_flow?.total || 0}</div>
                        <div className="text-xs text-blue-700">Total</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">{(flowsData.treatment_flow?.completion_rate || 0).toFixed(1)}%</div>
                        <div className="text-xs text-green-700">Completion Rate</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">Completed:</span>
                        <span className="font-semibold">{flowsData.treatment_flow?.completed || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Followups:</span>
                        <span className="font-semibold">{flowsData.treatment_flow?.followups || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Pending:</span>
                        <span className="font-semibold">{flowsData.treatment_flow?.pending || 0}</span>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4 bg-gradient-to-br from-teal-50 to-white border-teal-100">
                    <div className="font-semibold mb-2 text-teal-900">Lead Appointment Flow</div>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-2xl font-bold text-teal-600">{flowsData.lead_appointment_flow?.total || 0}</div>
                        <div className="text-xs text-teal-700">Total</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">{(flowsData.lead_appointment_flow?.completion_rate || 0).toFixed(1)}%</div>
                        <div className="text-xs text-green-700">Completion Rate</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">Completed:</span>
                        <span className="font-semibold">{flowsData.lead_appointment_flow?.completed || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Followups:</span>
                        <span className="font-semibold">{flowsData.lead_appointment_flow?.followups || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">Pending:</span>
                        <span className="font-semibold">{flowsData.lead_appointment_flow?.pending || 0}</span>
                      </div>
                    </div>
                  </Card>
                </div>
              )}
            </TabsContent>
            <TabsContent value="agents">
              <h1 className="text-2xl font-bold mb-6">Agent Performance</h1>
              <div className="mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <input
                  type="text"
                  placeholder="Filter by agent name..."
                  className="border rounded px-3 py-2 text-sm w-full md:w-64"
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
                />
              </div>
              <div className="overflow-x-auto mb-8">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => {
                          if (sortKey === 'agent_name') setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                          else { setSortKey('agent_name'); setSortDir('desc'); }
                        }}
                      >
                        Agent Name
                        {sortKey === 'agent_name' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                      </TableHead>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => {
                          if (sortKey === 'chats_handled') setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                          else { setSortKey('chats_handled'); setSortDir('desc'); }
                        }}
                      >
                        Chats Handled
                        {sortKey === 'chats_handled' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                      </TableHead>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => {
                          if (sortKey === 'average_response_time') setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                          else { setSortKey('average_response_time'); setSortDir('desc'); }
                        }}
                      >
                        Avg Response Time (s)
                        {sortKey === 'average_response_time' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                      </TableHead>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => {
                          if (sortKey === 'resolution_time') setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                          else { setSortKey('resolution_time'); setSortDir('desc'); }
                        }}
                      >
                        Resolution Time (s)
                        {sortKey === 'resolution_time' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                      </TableHead>
                      <TableHead
                        className="cursor-pointer select-none"
                        onClick={() => {
                          if (sortKey === 'customer_satisfaction') setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
                          else { setSortKey('customer_satisfaction'); setSortDir('desc'); }
                        }}
                      >
                        CSAT Score
                        {sortKey === 'customer_satisfaction' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedAgents.map(agent => (
                      <TableRow key={agent.agent_name}>
                        <TableCell>{agent.agent_name}</TableCell>
                        <TableCell>{agent.chats_handled}</TableCell>
                        <TableCell>{agent.average_response_time}s</TableCell>
                        <TableCell>{agent.resolution_time}s</TableCell>
                        <TableCell>{agent.customer_satisfaction.toFixed(1)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            <TabsContent value="funnel">
              <h1 className="text-2xl font-bold mb-6">Conversion Funnel</h1>
              {funnelData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-4 bg-gradient-to-br from-orange-50 to-white border-orange-100">
                    <div className="font-semibold mb-2 text-orange-900">Funnel Overview</div>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-2xl font-bold text-orange-600">{funnelData.total_leads || 0}</div>
                        <div className="text-xs text-orange-700">Total Leads</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-600">{(funnelData.overall_conversion_rate || 0).toFixed(1)}%</div>
                        <div className="text-xs text-green-700">Overall Conversion</div>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4 md:col-span-2 bg-gradient-to-br from-blue-50 to-white border-blue-100">
                    <div className="font-semibold mb-2 text-blue-900">Funnel Steps</div>
                    <ChartContainer config={{ count: { color: palette.blue, label: 'Count' }, conversionRate: { color: palette.green, label: 'Conversion Rate %' } }}>
                      <BarChart data={funnelStepsData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke={palette.gray} strokeDasharray="3 3" />
                        <XAxis dataKey="step" tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fill: palette.darkGray, fontWeight: 500 }} axisLine={{ stroke: palette.gray }} tickLine={false} />
                        <ChartTooltip />
                        <ChartLegend />
                        <Bar dataKey="count" fill={palette.blue} />
                        <Bar dataKey="conversionRate" fill={palette.green} />
                      </BarChart>
                    </ChartContainer>
                  </Card>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}