import React, { useState, useEffect } from 'react';
import { AppLayout } from '../Layout/AppLayout.tsx';
import { api, campaignApi, PaginatedCampaignResponse, Campaign, CampaignJob, CampaignJobStats } from '@/lib/api.ts';
import { Button } from '@/components/ui/button.tsx';
import { Input } from '@/components/ui/input.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table.tsx';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from '@/components/ui/pagination.tsx';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { 
  Play, Pause, StopCircle, PlayCircle, 
  Trash, 
  MoreVertical, 
  FileSpreadsheet, 
  RefreshCw,
  Search,
  Filter
} from 'lucide-react';

// Manual IST conversion helper
function toISTString(dateString: string) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  // Add 5 hours 30 minutes (IST offset)
  const istOffsetMs = (5 * 60 + 30) * 60 * 1000;
  const istDate = new Date(date.getTime() + istOffsetMs);
  const yyyy = istDate.getFullYear();
  const mm = String(istDate.getMonth() + 1).padStart(2, '0');
  const dd = String(istDate.getDate()).padStart(2, '0');
  const hh = String(istDate.getHours()).padStart(2, '0');
  const min = String(istDate.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

interface CampaignsListProps {
  limit?: number;
}

const parseTimestamp = (value?: string | null) => {
  if (!value) return 0;
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

const getLatestJob = (campaign: Campaign): CampaignJob | null => {
  const jobs = campaign.jobs ?? [];
  if (!jobs.length) return null;
  return jobs.reduce<CampaignJob>((latest, job) => {
    const latestTs = Math.max(parseTimestamp(latest?.last_triggered_time), parseTimestamp(latest?.created_at));
    const jobTs = Math.max(parseTimestamp(job.last_triggered_time), parseTimestamp(job.created_at));
    return jobTs >= latestTs ? job : latest;
  }, jobs[0]);
};

const buildStats = (job: CampaignJob | null): CampaignJobStats => {
  if (!job) {
    return { total: 0, success: 0, failure: 0, pending: 0 };
  }
  if (job.stats) {
    const pending = job.stats.pending ?? Math.max(job.stats.total - job.stats.success - job.stats.failure, 0);
    return { ...job.stats, pending };
  }
  const statuses = job.statuses ?? [];
  const success = statuses.filter((s) => s.status === 'success').length;
  const failure = statuses.filter((s) => s.status === 'failure').length;
  const pending = statuses.filter((s) => s.status === 'pending').length;
  return {
    total: statuses.length,
    success,
    failure,
    pending,
  };
};

const getStatusMeta = (campaign: Campaign) => {
  const job = getLatestJob(campaign);
  const stats = buildStats(job);
  const { success, failure, pending } = stats;
  let label = 'Scheduled';
  let badgeClass = 'bg-gray-100 text-gray-600 border border-gray-200';

  if (pending > 0) {
    label = 'Running';
    badgeClass = 'bg-[#fff5e6] text-[#c46a00] border border-[#ffd9a0]';
  } else if (failure > 0 && success === 0) {
    label = 'Failure';
    badgeClass = 'bg-[#ffecee] text-[#c53030] border border-[#ffc1c7]';
  } else if (success > 0 && failure === 0) {
    label = 'Completed';
    badgeClass = 'bg-[#e5f8f1] text-[#1f7a5d] border border-[#b6f0d9]';
  } else if (success > 0 && failure > 0) {
    label = 'Partial';
    badgeClass = 'bg-slate-100 text-slate-600 border border-slate-200';
  }

  const lastRun = job?.last_triggered_time || job?.created_at || campaign.updated_at || campaign.created_at;

  return { job, stats, label, badgeClass, lastRun };
};

const CampaignsList: React.FC<CampaignsListProps> = ({ limit = 10 }) => {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalCampaigns, setTotalCampaigns] = useState(0);
  const [actionLoading, setActionLoading] = useState<{ [id: string]: 'run' | 'delete' | 'stop' | 'resume' | null }>({});
  const [usernames, setUsernames] = useState<Record<string, string>>({});
  const [costByType, setCostByType] = useState<Record<string, number>>({});

  // Fetch campaigns with pagination
  const fetchCampaigns = async (page: number = currentPage, search: string = searchQuery) => {
    setLoading(true);
    try {
      const response: PaginatedCampaignResponse = await campaignApi.getCampaigns({
        skip: page * limit,
        limit: limit,
        search: search || undefined,
      });
      setCampaigns(response.items);
      setTotalCampaigns(response.total);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch campaigns');
      setCampaigns([]);
      setTotalCampaigns(0);
    } finally {
      setLoading(false);
    }
  };

  // Fetch usernames for created_by fields
  const fetchUsernames = async (userIds: string[]) => {
    const uniqueIds = [...new Set(userIds.filter(Boolean))];
    if (!uniqueIds.length) return;
    const usernameMap: Record<string, string> = {};

    await Promise.all(
      uniqueIds.map(async (id) => {
        try {
          const response = await api.get(`/user/${id}`);
          const data = response.data;
          const fullName = [data?.first_name, data?.last_name].filter(Boolean).join(' ');
          usernameMap[id] = data?.username || fullName || id;
        } catch {
          usernameMap[id] = id;
        }
      })
    );

    setUsernames((prev) => ({ ...prev, ...usernameMap }));
  };

  // Fetch cost types
  const fetchCostTypes = async () => {
    try {
      const response = await fetch('https://whatsapp.olivaclinic.com/cost/');
      const costTypes = await response.json();
      const costMap: Record<string, number> = {};
      costTypes.forEach((ct: any) => {
        costMap[ct.type] = ct.price;
      });
      setCostByType(costMap);
    } catch {
      setCostByType({});
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchCampaigns();
    fetchCostTypes();
  }, []);

  // Update usernames when campaigns change
  useEffect(() => {
    if (campaigns.length > 0) {
      const userIds = campaigns.map(c => c.created_by).filter(Boolean);
      if (userIds.length > 0) {
        fetchUsernames(userIds);
      }
    }
  }, [campaigns]);

  // Handle search
  const handleSearch = () => {
    setCurrentPage(0);
    fetchCampaigns(0, searchQuery);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchCampaigns(page);
  };

  // Handle run campaign
  const handleRun = async (id: string) => {
    setActionLoading(prev => ({ ...prev, [id]: 'run' }));
    try {
      await campaignApi.runCampaign(id);
      toast.success('Campaign run scheduled');
      // Refresh campaigns
      fetchCampaigns();
    } catch (error: any) {
      toast.error(error.message || 'Failed to run campaign');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  // Handle delete campaign
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    
    setActionLoading(prev => ({ ...prev, [id]: 'delete' }));
    try {
      await campaignApi.deleteCampaign(id);
      toast.success('Campaign deleted');
      // Refresh campaigns
      fetchCampaigns();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete campaign');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };


  // Handle stop campaign
  const handleStop = async (id: string) => {
    setActionLoading(prev => ({ ...prev, [id]: 'stop' }));
    try {
      await api.post();
      toast.success('Campaign stopped');
      fetchCampaigns();
    } catch (error: any) {
      toast.error(error.message || 'Failed to stop campaign');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  // Handle resume campaign
  const handleResume = async (id: string, retryFailed: boolean = false) => {
    setActionLoading(prev => ({ ...prev, [id]: 'resume' }));
    try {
      await api.post();
      toast.success('Campaign resumed');
      fetchCampaigns();
    } catch (error: any) {
      toast.error(error.message || 'Failed to resume campaign');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  // Calculate pagination
  const totalPages = Math.ceil(totalCampaigns / limit);
  const hasNextPage = currentPage < totalPages - 1;
  const hasPrevPage = currentPage > 0;

  // Generate pagination items
  const getPaginationItems = () => {
    const items = [];
    const maxVisible = 5;
    
    if (totalPages <= maxVisible) {
      for (let i = 0; i < totalPages; i++) {
        items.push(i);
      }
    } else {
      const start = Math.max(0, currentPage - 2);
      const end = Math.min(totalPages, start + maxVisible);
      
      if (start > 0) {
        items.push(0);
        if (start > 1) items.push('ellipsis');
      }
      
      for (let i = start; i < end; i++) {
        items.push(i);
      }
      
      if (end < totalPages) {
        if (end < totalPages - 1) items.push('ellipsis');
        items.push(totalPages - 1);
      }
    }
    
    return items;
  };

  return (
    <AppLayout>
      <div className="flex flex-col p-3 sm:p-4 md:p-6">
        {/* Header Section */}
        <div className="mb-2 sm:mb-4">
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold" style={{ color: '#00b2b8' }}>
              Campaigns
            </h1>
          </div>
          <div className="text-gray-600 mt-1 mb-4">
            Manage and monitor your WhatsApp campaigns
          </div>
        </div>

        {/* Filter/Search Bar */}
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center mb-4 bg-white p-3 sm:p-4 rounded-lg border">
          <div className="flex gap-2 flex-1">
            <Input
              placeholder="Search campaigns..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} disabled={loading}>
              <Search className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex gap-2 sm:gap-3">
            <Button 
              onClick={() => navigate('/campaign/reports')} 
              variant="outline" 
              className="flex-1 sm:flex-initial text-sm"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Reports</span>
            </Button>
            <Button 
              onClick={() => navigate('/create/campaign')} 
              className="bg-[#00b2b8] text-white hover:bg-[#00949a] flex-1 sm:flex-initial text-sm"
            >
              <span className="hidden sm:inline">+ Create Campaign</span>
              <span className="sm:hidden">+ Create</span>
            </Button>
          </div>
        </div>

        {/* Summary Info */}
        <div className="mb-4 bg-white p-4 rounded-lg border">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing {campaigns.length} of {totalCampaigns} campaigns
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => fetchCampaigns()} 
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-lg border overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 animate-spin mr-2" />
              Loading campaigns...
            </div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {searchQuery ? 'No campaigns found matching your search.' : 'No campaigns found.'}
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow style={{ background: '#e0f7fa' }}>
                      <TableHead className="text-xs">Name</TableHead>
                      <TableHead className="text-xs">Description</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs text-center">Recipients</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs text-center">Success</TableHead>
                      <TableHead className="text-xs text-center">Failed</TableHead>
                      <TableHead className="text-xs text-center">Pending</TableHead>
                      <TableHead className="text-xs">Last Run</TableHead>
                      <TableHead className="text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {campaigns.map((campaign) => {
                      const statusMeta = getStatusMeta(campaign);
                      const { stats } = statusMeta;
                      const lastRunDisplay = statusMeta.lastRun ? toISTString(statusMeta.lastRun) : '-';
                      const total = stats.total || 1;
                      const successPct = stats.total > 0 ? Math.round((stats.success / total) * 100) : 0;
                      const failurePct = stats.total > 0 ? Math.round((stats.failure / total) * 100) : 0;
                      const pendingPct = stats.total > 0 ? Math.round((stats.pending / total) * 100) : 0;

                      return (
                        <TableRow key={campaign.id} className="hover:bg-gray-50">
                          <TableCell className="text-xs font-medium">
                            {campaign.name}
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="max-w-[200px] truncate">
                              {campaign.description || '-'}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <Badge variant="outline" className="text-[10px]">{campaign.type}</Badge>
                          </TableCell>
                          <TableCell className="text-xs text-center">
                            {campaign.recipients_count || 0}
                          </TableCell>
                          <TableCell className="text-xs">
                            <Badge className={`text-[10px] font-semibold ${statusMeta.badgeClass}`}>
                              {statusMeta.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-center">
                            <span className="text-emerald-600 font-semibold">{stats.success}</span>
                            <span className="text-gray-400 text-[10px] ml-0.5">({successPct}%)</span>
                          </TableCell>
                          <TableCell className="text-xs text-center">
                            <span className="text-rose-600 font-semibold">{stats.failure}</span>
                            <span className="text-gray-400 text-[10px] ml-0.5">({failurePct}%)</span>
                          </TableCell>
                          <TableCell className="text-xs text-center">
                            <span className="text-amber-600 font-semibold">{stats.pending}</span>
                            <span className="text-gray-400 text-[10px] ml-0.5">({pendingPct}%)</span>
                          </TableCell>
                          <TableCell className="text-xs">
                            {lastRunDisplay}
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="p-2 rounded hover:bg-gray-100">
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleRun(campaign.id)} disabled={actionLoading[campaign.id] === 'run'}>
                                  {actionLoading[campaign.id] === 'run' ? 'Running...' : 'Run'}
                                </DropdownMenuItem>

                                <DropdownMenuItem onClick={() => handleStop(campaign.id)} disabled={actionLoading[campaign.id] === 'stop'} className="text-orange-600">
                                  <StopCircle className="w-4 h-4 mr-2" />
                                  {actionLoading[campaign.id] === 'stop' ? 'Stopping...' : 'Stop Campaign'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleResume(campaign.id, false)} disabled={actionLoading[campaign.id] === 'resume'} className="text-green-600">
                                  <PlayCircle className="w-4 h-4 mr-2" />
                                  {actionLoading[campaign.id] === 'resume' ? 'Resuming...' : 'Resume Campaign'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleResume(campaign.id, true)} disabled={actionLoading[campaign.id] === 'resume'} className="text-blue-600">
                                  <PlayCircle className="w-4 h-4 mr-2" />
                                  Resume + Retry Failed
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDelete(campaign.id)} disabled={actionLoading[campaign.id] === 'delete'} className="text-red-600">
                                  {actionLoading[campaign.id] === 'delete' ? 'Deleting...' : 'Delete'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => navigate(`/campaign/history?campaign_id=${campaign.id}`)}>
                                  Campaign History
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => navigate(`/campaign/reports?campaign_id=${campaign.id}`)}>
                                  <FileSpreadsheet className="w-4 h-4 mr-2" />
                                  Reports
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden p-4 space-y-3">
                {campaigns.map((campaign) => (
                  <div key={campaign.id} className="border rounded-lg p-4 bg-white shadow-sm">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base text-[#00b2b8] truncate">
                          {campaign.name}
                        </h3>
                        {campaign.description && (
                          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                            {campaign.description}
                          </p>
                        )}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <button className="p-1 rounded hover:bg-gray-100 flex-shrink-0">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleRun(campaign.id)} disabled={actionLoading[campaign.id] === 'run'}>
                            {actionLoading[campaign.id] === 'run' ? 'Running...' : 'Run'}
                          </DropdownMenuItem>

                                <DropdownMenuItem onClick={() => handleStop(campaign.id)} disabled={actionLoading[campaign.id] === 'stop'} className="text-orange-600">
                                  <StopCircle className="w-4 h-4 mr-2" />
                                  {actionLoading[campaign.id] === 'stop' ? 'Stopping...' : 'Stop Campaign'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleResume(campaign.id, false)} disabled={actionLoading[campaign.id] === 'resume'} className="text-green-600">
                                  <PlayCircle className="w-4 h-4 mr-2" />
                                  {actionLoading[campaign.id] === 'resume' ? 'Resuming...' : 'Resume Campaign'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleResume(campaign.id, true)} disabled={actionLoading[campaign.id] === 'resume'} className="text-blue-600">
                                  <PlayCircle className="w-4 h-4 mr-2" />
                                  Resume + Retry Failed
                                </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(campaign.id)} disabled={actionLoading[campaign.id] === 'delete'} className="text-red-600">
                            {actionLoading[campaign.id] === 'delete' ? 'Deleting...' : 'Delete'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/campaign/history?campaign_id=${campaign.id}`)}>
                            Campaign History
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => navigate(`/campaign/reports?campaign_id=${campaign.id}`)}>
                            <FileSpreadsheet className="w-4 h-4 mr-2" />
                            Reports
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    
                    {(() => {
                      const statusMeta = getStatusMeta(campaign);
                      const { stats } = statusMeta;
                      const total = stats.total || 1;
                      const successPct = stats.total > 0 ? Math.round((stats.success / total) * 100) : 0;
                      const failurePct = stats.total > 0 ? Math.round((stats.failure / total) * 100) : 0;
                      const pendingPct = stats.total > 0 ? Math.round((stats.pending / total) * 100) : 0;
                      return (
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-gray-500">Type:</span>
                            <span className="ml-1">
                              <Badge variant="outline" className="text-xs">{campaign.type}</Badge>
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Recipients:</span>
                            <span className="ml-1 font-medium">
                              {campaign.recipients_count || 0}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Status:</span>
                            <span className="ml-1">
                              <Badge className={`text-[10px] ${statusMeta.badgeClass}`}>{statusMeta.label}</Badge>
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500">Last Run:</span>
                            <span className="ml-1 text-xs">
                              {statusMeta.lastRun ? toISTString(statusMeta.lastRun) : '-'}
                            </span>
                          </div>
                          <div className="col-span-2">
                            <div className="flex gap-3 text-xs mt-1">
                              <span><span className="text-emerald-600 font-semibold">{stats.success}</span> <span className="text-gray-400">({successPct}%)</span> Success</span>
                              <span><span className="text-rose-600 font-semibold">{stats.failure}</span> <span className="text-gray-400">({failurePct}%)</span> Failed</span>
                              <span><span className="text-amber-600 font-semibold">{stats.pending}</span> <span className="text-gray-400">({pendingPct}%)</span> Pending</span>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="border-t p-4">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious 
                          onClick={() => hasPrevPage && handlePageChange(currentPage - 1)}
                          className={!hasPrevPage ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                        />
                      </PaginationItem>
                      
                      {getPaginationItems().map((item, index) => (
                        <PaginationItem key={index}>
                          {item === 'ellipsis' ? (
                            <PaginationEllipsis />
                          ) : (
                            <PaginationLink
                              onClick={() => handlePageChange(item as number)}
                              isActive={currentPage === item}
                              className="cursor-pointer"
                            >
                              {(item as number) + 1}
                            </PaginationLink>
                          )}
                        </PaginationItem>
                      ))}
                      
                      <PaginationItem>
                        <PaginationNext 
                          onClick={() => hasNextPage && handlePageChange(currentPage + 1)}
                          className={!hasNextPage ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default CampaignsList;
