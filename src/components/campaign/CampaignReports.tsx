import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AppLayout } from '@/components/Layout/AppLayout.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Input } from '@/components/ui/input.tsx';
import { Label } from '@/components/ui/label.tsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.tsx';
import { Download, Filter, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

interface CampaignReport {
  id: string;
  name: string;
  description: string;
  type: string;
  created_at: string;
  created_by: string;
  total_recipients: number;
  success_count: number;
  failure_count: number;
  pending_count: number;
  success_rate: number;
  failure_rate: number;
  pending_rate: number;
  total_cost: number;
  last_triggered: string;
  template_name?: string;
}

interface CampaignReportsProps {
  campaignId?: string;
}

const CampaignReports: React.FC<CampaignReportsProps> = ({ campaignId }) => {
  const location = useLocation();
  const [reports, setReports] = useState<CampaignReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [campaignType, setCampaignType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  // Single campaign detailed report state
  const [singleSummary, setSingleSummary] = useState<any | null>(null);
  const [singleJobs, setSingleJobs] = useState<any[]>([]);

  const clampRate = (value: any) => {
    const n = Number(value);
    if (!isFinite(n)) return 0;
    if (n < 0) return 0;
    if (n > 100) return 100;
    return n;
  };

  // Set default date range (last 30 days)
  useEffect(() => {
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    setToDate(today.toISOString().split('T')[0]);
    setFromDate(thirtyDaysAgo.toISOString().split('T')[0]);
  }, []);

  // Fetch campaign reports (list view or single campaign view)
  const fetchReports = async () => {
    setLoading(true);
    try {
      if (campaignId) {
        // Single campaign detailed report
        const response = await api.get(`/campaign/${campaignId}/report`);
        const data = response.data || {};
        const summary = data.summary || null;
        const jobs = Array.isArray(data.jobs) ? data.jobs : [];
        setSingleSummary(summary);
        setSingleJobs(jobs);
        // Also map summary into the generic table shape so existing summary cards work
        if (summary) {
          const mapped: CampaignReport = {
            id: summary.id,
            name: summary.name,
            description: summary.description,
            type: summary.type,
            template_name: summary.template_name,
            created_at: summary.created_at,
            created_by: summary.created_by,
            total_recipients: summary.total_recipients,
            success_count: summary.success_count,
            failure_count: summary.failure_count,
            pending_count: summary.pending_count,
            success_rate: summary.success_rate,
            failure_rate: summary.failure_rate,
            pending_rate: summary.pending_rate,
            total_cost: summary.total_cost,
            last_triggered: summary.last_triggered,
          };
          setReports([mapped]);
        } else {
          setReports([]);
        }
      } else {
        // List/aggregate view
        const toDMY = (v: string) => {
          if (!v) return '';
          const [y, m, d] = v.split('-');
          if (!y || !m || !d) return v;
          return `${d}-${m}-${y}`;
        };

        const params = new URLSearchParams();
        if (fromDate) params.append('from_date', toDMY(fromDate));
        if (toDate) params.append('to_date', toDMY(toDate));
        if (campaignType !== 'all') params.append('type', campaignType);
        if (searchQuery) params.append('search', searchQuery);
        params.append('page', '1');
        params.append('limit', '25');

        const response = await api.get(`/campaign/reports/running?${params.toString()}`);
        setSingleSummary(null);
        setSingleJobs([]);
        setReports(response.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch campaign reports:', error);
      toast.error('Failed to fetch campaign reports');
      setSingleSummary(null);
      setSingleJobs([]);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch usernames for created_by fields
  const fetchUsernames = async (userIds: string[]) => {
    const uniqueIds = [...new Set(userIds)];
    const usernameMap: Record<string, string> = {};
    
    await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const response = await api.get(`/user/${id}`);
          usernameMap[id] = response.data.username || id;
        } catch {
          usernameMap[id] = id;
        }
      })
    );
    
    setUsernames(usernameMap);
  };

  // Update usernames when reports change
  useEffect(() => {
    if (reports.length > 0) {
      const userIds = reports.map(r => r.created_by).filter(Boolean);
      if (userIds.length > 0) {
        fetchUsernames(userIds);
      }
    }
  }, [reports]);

  // Initial fetch
  useEffect(() => {
    // If detailed view, fetch regardless of dates
    if (campaignId) {
      fetchReports();
      return;
    }
    if (fromDate && toDate) fetchReports();
  }, [fromDate, toDate, campaignId]);

  // Auto-export when arriving with auto_export=1 in query
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const auto = params.get('auto_export');
    if (!auto || auto !== '1') return;
    // Wait a tick for data fetch, then export
    const timer = setTimeout(() => {
      if (campaignId && singleSummary) {
        exportToExcel();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [location.search, campaignId, singleSummary]);

  // Export to Excel
  const exportToExcel = () => {
    if (!campaignId && reports.length === 0) {
      toast.error('No data to export');
      return;
    }
    const workbook = XLSX.utils.book_new();

    if (campaignId && singleSummary) {
      // Sheet 1: Summary
      const summarySheet = XLSX.utils.json_to_sheet([
        {
          'Campaign Name': singleSummary.name,
          'Description': singleSummary.description || '-',
          'Type': singleSummary.type,
          'Template Name': singleSummary.template_name || '-',
          'Created Date': new Date(singleSummary.created_at).toLocaleDateString(),
          'Created By': singleSummary.created_by_name || usernames[singleSummary.created_by] || singleSummary.created_by,
          'Total Recipients': singleSummary.total_recipients,
          'Success Count': singleSummary.success_count,
          'Failure Count': singleSummary.failure_count,
          'Pending Count': singleSummary.pending_count,
          'Success Rate (%)': `${clampRate(singleSummary.success_rate).toFixed(2)}%`,
          'Failure Rate (%)': `${clampRate(singleSummary.failure_rate).toFixed(2)}%`,
          'Pending Rate (%)': `${clampRate(singleSummary.pending_rate).toFixed(2)}%`,
          'Total Cost (₹)': Number(singleSummary.total_cost).toFixed(2),
          'Last Triggered': singleSummary.last_triggered ? new Date(singleSummary.last_triggered).toLocaleString() : '-',
        },
      ]);
      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

      // Sheet 2: Jobs
      const jobsSheet = XLSX.utils.json_to_sheet(
        singleJobs.map((j) => ({
          'Job ID': j.job_id,
          'Triggered At': j.triggered_at ? new Date(j.triggered_at).toLocaleString() : '-',
          'Triggered By': j.triggered_by_name || j.triggered_by_id,
          'Success Count': j.success_count,
          'Failure Count': j.failure_count,
          'Pending Count': j.pending_count,
        }))
      );
      XLSX.utils.book_append_sheet(workbook, jobsSheet, 'Jobs');

      const filename = `campaign_report_${singleSummary.id}.xlsx`;
      XLSX.writeFile(workbook, filename);
      toast.success('Report exported successfully');
      return;
    }

    // Aggregate view export
    const worksheetData = reports.map(report => ({
      'Campaign Name': report.name,
      'Description': report.description || '-',
      'Type': report.type,
      'Template Name': report.template_name || '-',
      'Created Date': new Date(report.created_at).toLocaleDateString(),
      'Created By': usernames[report.created_by] || report.created_by,
      'Total Recipients': report.total_recipients,
      'Success Count': report.success_count,
      'Failure Count': report.failure_count,
      'Pending Count': report.pending_count,
      'Success Rate (%)': `${clampRate(report.success_rate).toFixed(2)}%`,
      'Failure Rate (%)': `${clampRate(report.failure_rate).toFixed(2)}%`,
      'Pending Rate (%)': `${clampRate(report.pending_rate).toFixed(2)}%`,
      'Total Cost (₹)': report.total_cost.toFixed(2),
      'Last Triggered': report.last_triggered ? new Date(report.last_triggered).toLocaleString() : '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Campaign Reports');

    const fromDateStr = fromDate ? fromDate.replace(/-/g, '') : 'all';
    const toDateStr = toDate ? toDate.replace(/-/g, '') : 'all';
    const filename = `campaign_reports_${fromDateStr}_to_${toDateStr}.xlsx`;
    XLSX.writeFile(workbook, filename);
    toast.success('Report exported successfully');
  };

  // Filter reports based on search query
  const filteredReports = reports.filter(report =>
    report.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (report.template_name && report.template_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalRecipients = reports.reduce((sum, r) => sum + r.total_recipients, 0);
  const totalSuccess = reports.reduce((sum, r) => sum + r.success_count, 0);
  const totalFailure = reports.reduce((sum, r) => sum + r.failure_count, 0);
  const totalPending = reports.reduce((sum, r) => sum + r.pending_count, 0);
  const totalCost = reports.reduce((sum, r) => sum + r.total_cost, 0);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#00b2b8]">Campaign Reports</h1>
            <p className="text-gray-600 mt-1">Generate and download campaign performance reports</p>
          </div>
          <Button
            onClick={exportToExcel}
            disabled={reports.length === 0}
            className="bg-[#00b2b8] hover:bg-[#00949a] text-white"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Excel
          </Button>
        </div>

        {/* Filters (hidden for single-campaign detailed view) */}
        {!campaignId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="fromDate">From Date</Label>
                <Input
                  id="fromDate"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="toDate">To Date</Label>
                <Input
                  id="toDate"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="campaignType">Campaign Type</Label>
                <Select value={campaignType} onValueChange={setCampaignType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="image">Image</SelectItem>
                    <SelectItem value="document">Document</SelectItem>
                    <SelectItem value="template">Template</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="search">Search</Label>
                <Input
                  id="search"
                  placeholder="Search campaigns..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button onClick={fetchReports} disabled={loading}>
                {loading ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Refresh
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                  setCampaignType('all');
                  setSearchQuery('');
                }}
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>
        )}

        {/* Summary Cards */}
        {!campaignId ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-[#00b2b8]">{reports.length}</div>
                <div className="text-sm text-gray-600">Total Campaigns</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-green-600">{totalRecipients.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Total Recipients</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-blue-600">{totalSuccess.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Successful</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-red-600">{totalFailure.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Failed</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-2xl font-bold text-orange-600">₹{totalCost.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Total Cost</div>
              </CardContent>
            </Card>
          </div>
        ) : (
          singleSummary && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-[#00b2b8]">{singleSummary.name}</div>
                  <div className="text-sm text-gray-600">Template: {singleSummary.template_name || '-'}</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-green-600">{singleSummary.total_recipients?.toLocaleString?.() ?? singleSummary.total_recipients}</div>
                  <div className="text-sm text-gray-600">Recipients</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-blue-600">{singleSummary.success_count?.toLocaleString?.() ?? singleSummary.success_count}</div>
                  <div className="text-sm text-gray-600">Successful</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-red-600">{singleSummary.failure_count?.toLocaleString?.() ?? singleSummary.failure_count}</div>
                  <div className="text-sm text-gray-600">Failed</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-orange-600">₹{Number(singleSummary.total_cost).toLocaleString()}</div>
                  <div className="text-sm text-gray-600">Total Cost</div>
                </CardContent>
              </Card>
            </div>
          )
        )}

        {/* Reports Table */}
        {!campaignId ? (
          <Card>
            <CardHeader>
              <CardTitle>Campaign Performance</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                  Loading reports...
                </div>
              ) : filteredReports.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No campaign reports found for the selected criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Campaign Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Template</TableHead>
                        <TableHead>Recipients</TableHead>
                        <TableHead>Success Rate</TableHead>
                        <TableHead>Failure Rate</TableHead>
                        <TableHead>Pending Rate</TableHead>
                        <TableHead>Total Cost</TableHead>
                        <TableHead>Created By</TableHead>
                        <TableHead>Created Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReports.map((report) => (
                        <TableRow key={report.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{report.name}</div>
                              {report.description && (
                                <div className="text-sm text-gray-500 truncate max-w-xs">
                                  {report.description}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{report.type}</Badge>
                          </TableCell>
                          <TableCell>
                            {report.template_name || '-'}
                          </TableCell>
                          <TableCell className="text-center">
                            {report.total_recipients.toLocaleString()}
                          </TableCell>
                          <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="text-green-600 font-medium">
                              {clampRate(report.success_rate).toFixed(1)}%
                            </div>
                              <div className="text-sm text-gray-500">
                                ({report.success_count})
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="text-red-600 font-medium">
                              {clampRate(report.failure_rate).toFixed(1)}%
                            </div>
                              <div className="text-sm text-gray-500">
                                ({report.failure_count})
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="text-orange-600 font-medium">
                              {clampRate(report.pending_rate).toFixed(1)}%
                            </div>
                              <div className="text-sm text-gray-500">
                                ({report.pending_count})
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            ₹{report.total_cost.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {usernames[report.created_by] || report.created_by}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(report.created_at).toLocaleDateString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          // Single campaign jobs breakdown
          <Card>
            <CardHeader>
              <CardTitle>Jobs</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                  Loading jobs...
                </div>
              ) : singleJobs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No jobs found for this campaign.</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Job ID</TableHead>
                        <TableHead>Triggered At</TableHead>
                        <TableHead>Triggered By</TableHead>
                        <TableHead>Success</TableHead>
                        <TableHead>Failure</TableHead>
                        <TableHead>Pending</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {singleJobs.map((j) => (
                        <TableRow key={j.job_id}>
                          <TableCell>{j.job_id}</TableCell>
                          <TableCell>{j.triggered_at ? new Date(j.triggered_at).toLocaleString() : '-'}</TableCell>
                          <TableCell>{j.triggered_by_name || j.triggered_by_id}</TableCell>
                          <TableCell>{j.success_count}</TableCell>
                          <TableCell>{j.failure_count}</TableCell>
                          <TableCell>{j.pending_count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
};

export default CampaignReports;
