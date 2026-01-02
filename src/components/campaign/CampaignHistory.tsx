import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table.tsx';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AppLayout } from '../Layout/AppLayout';
import { ArrowLeft, RefreshCw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Users, CheckCircle2, XCircle, Clock, History, Search } from 'lucide-react';

function toISTString(dateString: string) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const istDate = new Date(date.getTime() + istOffsetMs);
  const yyyy = istDate.getFullYear();
  const mm = String(istDate.getMonth() + 1).padStart(2, '0');
  const dd = String(istDate.getDate()).padStart(2, '0');
  const hh = String(istDate.getHours()).padStart(2, '0');
  const min = String(istDate.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

const CampaignHistory = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const campaignId = params.get('campaign_id') || '';
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);
  const [campaign, setCampaign] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusPage, setStatusPage] = useState<{[jobId: string]: number}>({});
  const STATUSES_PER_PAGE = 50;

  const fetchJobs = () => {
    if (!campaignId) return;
    setLoading(true);
    api.get(`/job/campaign/${campaignId}`)
      .then(res => {
        const jobsData = res.data || [];
        const jobsWithStatuses = jobsData.map((job: any) => ({
          ...job,
          statuses: job.statuses || []
        }));
        setJobs(jobsWithStatuses);
      })
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchJobs();
  }, [campaignId]);

  useEffect(() => {
    if (!campaignId) return;
    // Use the optimized /campaign/list API to get campaign details
    api.get(`/campaign/list?skip=0&limit=500`).then(res => {
      const found = (res.data.items || []).find((c: any) => c.id === campaignId);
      setCampaign(found || null);
    }).catch(() => {
      setCampaign(null);
    });
  }, [campaignId]);

  // Calculate totals
  const totalSuccess = jobs.reduce((acc, job) => acc + (job.stats?.success || job.statuses?.filter((s: any) => s.status === 'success').length || 0), 0);
  const totalFail = jobs.reduce((acc, job) => acc + (job.stats?.failure || job.statuses?.filter((s: any) => s.status === 'fail' || s.status === 'failure').length || 0), 0);
  const totalPending = jobs.reduce((acc, job) => acc + (job.stats?.pending || job.statuses?.filter((s: any) => s.status === 'pending').length || 0), 0);

  return (
    <AppLayout>
      <div className="p-4 md:p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={() => navigate('/clients')} className="h-10 px-4 rounded-lg font-medium hover:bg-gray-100">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00b2b8] to-[#008b8f] flex items-center justify-center shadow-lg">
                <History className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Campaign History</h1>
                <p className="text-xs text-gray-500">View job runs and message statuses</p>
              </div>
            </div>
          </div>
          <Button onClick={fetchJobs} disabled={loading} size="sm" className="bg-gradient-to-r from-[#00b2b8] to-[#00949a] text-white hover:from-[#00949a] hover:to-[#007a7f] h-10 px-5 rounded-lg font-semibold shadow-md">
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
        </div>

        {/* Campaign Info */}
        {campaign && (
          <div className="bg-white rounded-xl border shadow-sm p-5 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00b2b8]/10 to-[#00b2b8]/5 flex items-center justify-center border border-[#00b2b8]/20">
                <Users className="w-6 h-6 text-[#00b2b8]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">{campaign.name}</h2>
                {campaign.description && <p className="text-sm text-gray-500 mt-0.5">{campaign.description}</p>}
              </div>
            </div>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border shadow-sm p-4 text-center hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-full bg-[#00b2b8]/10 flex items-center justify-center mx-auto mb-2">
              <History className="w-5 h-5 text-[#00b2b8]" />
            </div>
            <div className="text-xs text-gray-500 uppercase font-semibold">Total Runs</div>
            <div className="text-2xl font-bold text-[#00b2b8] mt-1">{jobs.length}</div>
          </div>
          <div className="bg-white rounded-xl border shadow-sm p-4 text-center hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="text-xs text-gray-500 uppercase font-semibold">Success</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{totalSuccess}</div>
          </div>
          <div className="bg-white rounded-xl border shadow-sm p-4 text-center hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center mx-auto mb-2">
              <XCircle className="w-5 h-5 text-rose-600" />
            </div>
            <div className="text-xs text-gray-500 uppercase font-semibold">Failed</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">{totalFail}</div>
          </div>
          <div className="bg-white rounded-xl border shadow-sm p-4 text-center hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-2">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div className="text-xs text-gray-500 uppercase font-semibold">Pending</div>
            <div className="text-2xl font-bold text-amber-600 mt-1">{totalPending}</div>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="bg-white rounded-xl border shadow-sm p-12 text-center text-gray-500">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-[#00b2b8]" />
            <p className="font-medium">Loading jobs...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-white rounded-xl border shadow-sm p-12 text-center text-gray-500">
            <History className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No jobs found for this campaign.</p>
            <p className="text-sm mt-1">Run the campaign to see history here.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-[#e0f7fa] to-[#e8f8f9] border-b border-gray-200">
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200 w-[50px] text-center">S.No</TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200 w-[50px]"></TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200">Job ID</TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200">Created At</TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200">Status</TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200 text-center">Success</TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200 text-center">Failed</TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4 border-r border-gray-200 text-center">Total</TableHead>
                  <TableHead className="text-sm font-semibold py-3.5 px-4">Finished At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job, index) => {
                  const successCount = job.stats?.success || job.statuses?.filter((s: any) => s.status === 'success').length || 0;
                  const failCount = job.stats?.failure || job.statuses?.filter((s: any) => s.status === 'fail' || s.status === 'failure').length || 0;
                  const totalCount = job.stats?.total || job.statuses?.length || 0;
                  const isExpanded = expandedJobId === job.id;

                  let jobStatus = 'pending';
                  if (totalCount > 0) {
                    if (successCount === totalCount) jobStatus = 'success';
                    else if (failCount > 0) jobStatus = 'partial';
                  }

                  const statusBadge = jobStatus === 'success'
                    ? 'bg-emerald-100 text-emerald-700'
                    : jobStatus === 'partial'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-gray-100 text-gray-600';

                  return (
                    <React.Fragment key={job.id}>
                      <TableRow
                        className={`cursor-pointer border-b border-gray-100 transition-all duration-200 ${isExpanded ? 'bg-[#00b2b8]/5 border-l-2 border-l-[#00b2b8]' : 'hover:bg-gray-50'}`}
                        onClick={() => setExpandedJobId(isExpanded ? null : job.id)}
                      >
                        <TableCell className="py-3.5 px-4 border-r border-gray-100 text-center">
                          <span className="text-sm font-medium text-gray-500">{index + 1}</span>
                        </TableCell>
                        <TableCell className="py-3.5 px-4 border-r border-gray-100">
                          <button className={`p-1.5 rounded-full transition-all duration-200 ${isExpanded ? 'bg-[#00b2b8] text-white' : 'hover:bg-gray-100 text-gray-500'}`}>
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </TableCell>
                        <TableCell className="text-sm py-3.5 px-4 border-r border-gray-100 font-mono text-gray-700">
                          {job.id.slice(0, 8)}...
                        </TableCell>
                        <TableCell className="text-sm py-3.5 px-4 border-r border-gray-100 text-gray-700">
                          {toISTString(job.created_at)}
                        </TableCell>
                        <TableCell className="text-sm py-3.5 px-4 border-r border-gray-100">
                          <Badge className={`text-xs font-semibold ${statusBadge}`}>{jobStatus.toUpperCase()}</Badge>
                        </TableCell>
                        <TableCell className="text-sm py-3.5 px-4 border-r border-gray-100 text-center">
                          <span className="text-emerald-600 font-bold">{successCount}</span>
                        </TableCell>
                        <TableCell className="text-sm py-3.5 px-4 border-r border-gray-100 text-center">
                          <span className="text-rose-600 font-bold">{failCount}</span>
                        </TableCell>
                        <TableCell className="text-sm py-3.5 px-4 border-r border-gray-100 text-center font-semibold text-gray-700">
                          {totalCount}
                        </TableCell>
                        <TableCell className="text-sm py-3.5 px-4 text-gray-700">
                          {job.last_triggered_time ? toISTString(job.last_triggered_time) : '-'}
                        </TableCell>
                      </TableRow>
                      {isExpanded && (() => {
                        const currentPage = statusPage[job.id] || 0;
                        const allStatuses = job.statuses || [];

                        // Filter statuses by search query
                        const filteredStatuses = searchQuery.trim()
                          ? allStatuses.filter((s: any) => {
                              const phone = (s.phone_number || s.customer_id || s.target_id || '').toLowerCase();
                              const error = (s.error_message || '').toLowerCase();
                              const query = searchQuery.toLowerCase();
                              return phone.includes(query) || error.includes(query) || s.status?.toLowerCase().includes(query);
                            })
                          : allStatuses;

                        const totalPages = Math.ceil(filteredStatuses.length / STATUSES_PER_PAGE);
                        const startIdx = currentPage * STATUSES_PER_PAGE;
                        const paginatedStatuses = filteredStatuses.slice(startIdx, startIdx + STATUSES_PER_PAGE);

                        return (
                          <TableRow>
                            <TableCell colSpan={9} className="bg-gradient-to-r from-[#00b2b8]/5 to-transparent p-5">
                              <div className="flex items-center justify-between mb-4">
                                <div className="text-sm font-bold text-gray-800 flex items-center gap-2">
                                  <Users className="w-4 h-4 text-[#00b2b8]" />
                                  Message Statuses ({filteredStatuses.length}{searchQuery ? ` of ${allStatuses.length}` : ''})
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <Input
                                      placeholder="Search by phone, status..."
                                      value={searchQuery}
                                      onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setStatusPage(prev => ({ ...prev, [job.id]: 0 }));
                                      }}
                                      className="pl-9 h-9 w-64 text-sm"
                                    />
                                  </div>
                                </div>
                              </div>
                              {filteredStatuses.length > 0 ? (
                                <>
                                  <div className="max-h-[400px] overflow-y-auto border rounded-lg bg-white shadow-sm">
                                    <Table>
                                      <TableHeader>
                                        <TableRow className="bg-gray-50 border-b sticky top-0">
                                          <TableHead className="text-xs font-semibold py-2.5 px-4 w-12 text-center">S.No</TableHead>
                                          <TableHead className="text-xs font-semibold py-2.5 px-4">Phone / ID</TableHead>
                                          <TableHead className="text-xs font-semibold py-2.5 px-4 w-24">Status</TableHead>
                                          <TableHead className="text-xs font-semibold py-2.5 px-4">Error</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {paginatedStatuses.map((s: any, idx: number) => (
                                          <TableRow key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                                            <TableCell className="text-xs py-2.5 px-4 text-center text-gray-500 font-medium">
                                              {startIdx + idx + 1}
                                            </TableCell>
                                            <TableCell className="text-sm py-2.5 px-4 font-mono text-gray-700">
                                              {s.phone_number || s.customer_id || s.target_id || '-'}
                                            </TableCell>
                                            <TableCell className="text-xs py-2.5 px-4">
                                              <Badge className={`text-xs font-semibold ${s.status === 'success' ? 'bg-emerald-100 text-emerald-700' : s.status === 'fail' || s.status === 'failure' ? 'bg-rose-100 text-rose-700' : 'bg-gray-100 text-gray-600'}`}>
                                                {s.status}
                                              </Badge>
                                            </TableCell>
                                            <TableCell className="text-xs py-2.5 px-4 text-gray-500 max-w-[400px] truncate">
                                              {s.error_message || '-'}
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                  {/* Pagination */}
                                  {totalPages > 1 && (
                                    <div className="flex items-center justify-between mt-4 px-2">
                                      <p className="text-sm text-gray-500">
                                        Showing {startIdx + 1} - {Math.min(startIdx + STATUSES_PER_PAGE, filteredStatuses.length)} of {filteredStatuses.length}
                                      </p>
                                      <div className="flex items-center gap-2">
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => setStatusPage(prev => ({ ...prev, [job.id]: Math.max(0, currentPage - 1) }))}
                                          disabled={currentPage === 0}
                                          className="h-8"
                                        >
                                          <ChevronLeft className="w-4 h-4" />
                                        </Button>
                                        <span className="text-sm text-gray-700 font-medium">
                                          Page {currentPage + 1} of {totalPages}
                                        </span>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => setStatusPage(prev => ({ ...prev, [job.id]: Math.min(totalPages - 1, currentPage + 1) }))}
                                          disabled={currentPage >= totalPages - 1}
                                          className="h-8"
                                        >
                                          <ChevronRight className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="text-sm text-gray-500 bg-white rounded-lg border p-4 text-center">
                                  {searchQuery ? 'No results found for your search' : 'No status data available'}
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })()}
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default CampaignHistory;
