import React, { useEffect, useState } from 'react';
import { AppLayout } from '../Layout/AppLayout.tsx';
import { api } from '@/lib/api.ts';
import { Checkbox } from '@/components/ui/checkbox.tsx';
import { Button } from '@/components/ui/button.tsx';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.tsx';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs.tsx';
import { Tabs as SubTabs, TabsList as SubTabsList, TabsTrigger as SubTabsTrigger, TabsContent as SubTabsContent } from '@/components/ui/tabs.tsx';
import { Input } from '@/components/ui/input.tsx';
import { toast } from 'sonner';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table.tsx';
import { Textarea } from '@/components/ui/textarea.tsx';
import { format } from 'date-fns';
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
import {Label} from "@/components/ui/label.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import ContentTab from "@/components/campaign/select-message-type.tsx";
import { Play, Trash, MessageSquare, Image as ImageIcon, FileText, LayoutTemplate, BadgeDollarSign, User, MoreVertical, FileSpreadsheet, Loader2, Edit2, History, BarChart3, StopCircle, PlayCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge.tsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import CreateCampaignForm from './CreateCampaignForm';
import UpdateCampaignDialog from './UpdateCampaignDialog.tsx';
import { useNavigate, useLocation } from 'react-router-dom';
import { PageLoading, InlineLoading } from '@/components/ui/loading-spinner.tsx';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Dialog as AlertDialog, DialogContent as AlertDialogContent, DialogHeader as AlertDialogHeader, DialogTitle as AlertDialogTitle, DialogFooter as AlertDialogFooter } from '@/components/ui/dialog.tsx';

interface Client {
  id: string;
  wa_id: string;
  name: string;
}

// Note: Username and job stats are now fetched directly from the optimized /campaign/list API
// No more N+1 API calls - all data comes in a single response

export default function Campaigns() {
  const [clients, setClients] = useState<Client[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [campaignStep, setCampaignStep] = useState<'info' | 'clients' | 'content'>('info');

  // Pagination state
  const [campaignPage, setCampaignPage] = useState(1);
  const [campaignTotal, setCampaignTotal] = useState(0);
  const [campaignTotalPages, setCampaignTotalPages] = useState(0);
  const campaignLimit = 10;

  const [campaignName, setCampaignName] = useState('');
  const [campaignDescription, setCampaignDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');

  const [messageType, setMessageType] = useState('');
  const [textBody, setTextBody] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [templateParams, setTemplateParams] = useState('');
  const [contentPayload, setContentPayload] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [runningCampaignId, setRunningCampaignId] = useState<string | null>(null);
  const [deletingCampaignId, setDeletingCampaignId] = useState<string | null>(null);

  const [jobsDialogOpen, setJobsDialogOpen] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  // Note: costByType and lastJobInfo are now returned directly from the optimized API
  // No need for separate state - data is included in each campaign object

  // --- State for Appointments ---
  const [appointments, setAppointments] = useState<any[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);
  const [selectedAppointments, setSelectedAppointments] = useState<Set<string>>(new Set());
  const [appointmentsSearch, setAppointmentsSearch] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('clients');

  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem('token') || '';

  const [actionLoading, setActionLoading] = useState<{ [id: string]: 'run' | 'delete' | 'stop' | 'resume' | null }>({});
  const [runConfirmOpen, setRunConfirmOpen] = useState(false);
  const [runConfirmCampaign, setRunConfirmCampaign] = useState<any>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editCampaign, setEditCampaign] = useState<any | null>(null);
  const [pageLoading, setPageLoading] = useState(true);

  // Fetch campaigns using optimized API - single call returns all needed data
  const fetchCampaigns = async (page = 1, search = '') => {
    setPageLoading(true);
    try {
      const skip = (page - 1) * campaignLimit;
      const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';
      // Use optimized /list endpoint - returns all data in one call
      const res = await api.get(`/campaign/list?skip=${skip}&limit=${campaignLimit}${searchParam}`);
      const items = Array.isArray(res.data?.items) ? res.data.items : [];
      setCampaigns(items);
      setCampaignTotal(res.data.total || 0);
      setCampaignTotalPages(Math.ceil((res.data.total || 0) / campaignLimit));
    } catch {
      toast.error('Failed to load campaigns');
      setCampaigns([]);
      setCampaignTotal(0);
      setCampaignTotalPages(0);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns(campaignPage, searchQuery);
  }, [campaignPage, searchQuery]);

  // Note: All data (usernames, costs, stats) now comes from the optimized /campaign/list API
  // No need for separate useEffects to fetch these - reduces API calls from 5+ to just 1

  // --- Fetch appointments when Appointments tab is selected ---
  useEffect(() => {
    if (campaignStep !== 'clients' || activeSubTab !== 'appointments') return;
    setAppointmentsLoading(true);
    setAppointmentsError(null);
    // TODO: Replace with dynamic center_id if needed
    const center_id = '90e79e59-6202-4feb-a64f-b647801469e4';
    // Use today's date as default, or adjust as needed
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const start_date = `${yyyy}-${mm}-${dd}`;
    const end_date = start_date;
    api.get(`/clients/appointments?center_id=${center_id}&start_date=${start_date}&end_date=${end_date}`)
      .then(res => {
        setAppointments(res.data || []);
      })
      .catch(() => {
        setAppointmentsError('Failed to load appointments');
      })
      .finally(() => setAppointmentsLoading(false));
  }, [campaignStep, activeSubTab]);

  const toggleClient = (id: string) => {
    setSelectedClients(prev => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  const handleSubmitCampaign = async () => {
    if (!campaignName || selectedClients.size === 0 || !contentPayload) {
      toast.error('Please fill all required fields');
      return;
    }
    setCreating(true);
    try {
      const res = await api.post('/campaign/', {
        name: campaignName,
        description: campaignDescription,
        customer_ids: Array.from(selectedClients),
        content: contentPayload.content,
        type: contentPayload.type,
      });
      toast.success('Campaign created!');
      setDialogOpen(false);
      setCampaignStep('info');
      setCampaignName('');
      setCampaignDescription('');
      setSelectedClients(new Set());
      setContentPayload(null);
    } catch (err: any) {
      toast.error('Failed to create campaign');
    } finally {
      setCreating(false);
    }
  };

  const filteredClients = (Array.isArray(clients) ? clients : []).filter(client =>
    client.name && client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.wa_id && client.wa_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filter campaigns based on searchQuery (by name or type) and date range
  const filteredCampaigns = (campaigns || []).filter(c => {
    const matchesQuery = (c.name && c.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.type && c.type.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesQuery) return false;
    // Date filtering
    if (fromDate) {
      const campaignDate = c.created_at ? new Date(c.created_at) : null;
      if (!campaignDate || campaignDate < new Date(fromDate)) return false;
    }
    if (toDate) {
      const campaignDate = c.created_at ? new Date(c.created_at) : null;
      if (!campaignDate || campaignDate > new Date(toDate + 'T23:59:59')) return false;
    }
    return true;
  });

  const sortedCampaigns = [...filteredCampaigns].sort((a, b) => {
    const dateA = new Date(a.created_at || a.updated_at || 0).getTime();
    const dateB = new Date(b.created_at || b.updated_at || 0).getTime();
    return dateB - dateA;
  });

  // Get status based on campaign data from optimized API
  const getStatusMeta = (campaign: any) => {
    const pending = campaign?.pending_pct ?? 0;
    const failure = campaign?.failure_pct ?? 0;
    const success = campaign?.success_pct ?? 0;
    if (pending > 0) {
      return { label: 'Running', className: 'bg-[#fff5e6] text-[#c46a00]' };
    }
    if (failure > 0) {
      return { label: 'Failure', className: 'bg-[#ffecee] text-[#c53030]' };
    }
    if (success > 0) {
      return { label: 'Completed', className: 'bg-[#e5f8f1] text-[#1f7a5d]' };
    }
    return { label: 'Scheduled', className: 'bg-gray-100 text-gray-600' };
  };

  // Reset page when search query or date filters change
  useEffect(() => {
    setCampaignPage(1);
  }, [searchQuery, fromDate, toDate]);

  const handleRun = async (id: string) => {
    setActionLoading(prev => ({ ...prev, [id]: 'run' }));
    try {
      await api.post(`/campaign/run/${id}`);
      toast.success('Campaign run scheduled');
    } catch {
      toast.error('Failed to run campaign');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
      setRunConfirmOpen(false);
      setRunConfirmCampaign(null);
    }
  };

  const handleDelete = async (id: string) => {
    setActionLoading(prev => ({ ...prev, [id]: 'delete' }));
    try {
      await api.delete(`/campaign/${id}`);
      toast.success('Campaign deleted');
      setCampaigns(prev => prev.filter(camp => camp.id !== id));
    } catch {
      toast.error('Failed to delete campaign');
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  const handleStop = async (id: string) => {
    setActionLoading(prev => ({ ...prev, [id]: 'stop' }));
    try {
      await api.post(`/campaign/${id}/stop`);
      toast.success('Campaign stopped');
      // Refresh campaigns to update status
      await fetchCampaigns(campaignPage, searchQuery);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.detail || err?.message || 'Failed to stop campaign';
      toast.error(errorMsg);
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };

  const handleResume = async (id: string, retryFailed: boolean = false) => {
    setActionLoading(prev => ({ ...prev, [id]: 'resume' }));
    try {
      const url = retryFailed ? `/campaign/${id}/resume?retry_failed=true` : `/campaign/${id}/resume`;
      await api.post(url);
      toast.success(retryFailed ? 'Campaign resumed with retry failed' : 'Campaign resumed');
      // Refresh campaigns to update status
      await fetchCampaigns(campaignPage, searchQuery);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.detail || err?.message || 'Failed to resume campaign';
      toast.error(errorMsg);
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: null }));
    }
  };



  const handleRowClick = async (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setJobsDialogOpen(true);
    setLoadingJobs(true);
    setJobs([]);
    setExpandedJobId(null);
    try {
      const res = await api.get(`/job/campaign/${campaignId}`);
      setJobs(res.data);
    } catch (err) {
      toast.error('Failed to load jobs');
    } finally {
      setLoadingJobs(false);
    }
  };

  // Add style objects for theme color
  const logoColor = '#00b2b8';
  const logoColorHover = '#00949a';

  // Open Campaign History dialog if campaign_id is in query param
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const campaignId = params.get('campaign_id');
    if (campaignId && (campaigns || []).some(c => c.id === campaignId)) {
      setSelectedCampaignId(campaignId);
      setJobsDialogOpen(true);
    }
  }, [location.search, campaigns]);

  return (
    <AppLayout>
      {/* Page loading overlay */}
      <PageLoading isLoading={pageLoading} text="Loading campaigns..." />

      <div className="flex flex-col p-3 sm:p-4 md:p-6">
          {/* Header Section */}
          <div className="mb-2 sm:mb-4">
            <div className="flex items-center gap-3">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold" style={{ color: '#00b2b8' }}>Campaigns</h1>
            </div>
            <div className="text-gray-600 mt-1 mb-4"></div>
          </div>

          {/* Filter/Search Bar */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center mb-4 bg-white p-3 sm:p-4 rounded-lg border">
            <Input
              className="w-full sm:w-64 flex-1"
              placeholder="Search campaigns..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
           
            <div className="hidden sm:block flex-1" />
            <div className="flex gap-2 sm:gap-3">
              <Button 
                onClick={() => navigate('/campaign/reports')} 
                variant="outline" 
                className="flex-1 sm:flex-initial text-sm"
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Reports</span>
                <span className="sm:hidden">Reports</span>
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

          {/* Table Section */}
          {filteredCampaigns.length > 0 ? (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block overflow-x-auto border rounded-lg">
                <Table className="border-collapse">
                  <TableHeader>
                    <TableRow className="bg-[#e0f7fa] border-b border-gray-200">
                      <TableHead className="text-sm font-semibold py-3 px-4 border-r border-gray-200">Name</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-4 border-r border-gray-200 w-[180px]">Description</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-3 border-r border-gray-200 text-center w-[80px]">Recipients</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-3 border-r border-gray-200 w-[90px]">Status</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-3 border-r border-gray-200 text-center w-[100px]">Success</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-3 border-r border-gray-200 text-center w-[100px]">Failed</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-3 border-r border-gray-200 text-center w-[100px]">Pending</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-3 border-r border-gray-200 w-[130px]">Last Run</TableHead>
                      <TableHead className="text-sm font-semibold py-3 px-3 w-[160px] text-center">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedCampaigns.map(c => {
                      const statusMeta = getStatusMeta(c);
                      const successCount = c.success_count || 0;
                      const failureCount = c.failure_count || 0;
                      const pendingCount = c.pending_count || 0;
                      const successPct = c.success_pct || 0;
                      const failurePct = c.failure_pct || 0;
                      const pendingPct = c.pending_pct || 0;
                      return (
                        <TableRow key={c.id} className="cursor-pointer hover:bg-gray-50 border-b border-gray-100" onClick={() => handleRowClick(c.id)}>
                          <TableCell className="text-sm font-medium py-3 px-4 border-r border-gray-100">{c.name}</TableCell>
                          <TableCell className="text-sm py-3 px-4 border-r border-gray-100">
                            <div className="max-w-[160px] truncate text-gray-600">{c.description || '-'}</div>
                          </TableCell>
                          <TableCell className="text-sm text-center py-3 px-3 border-r border-gray-100 font-medium">{c.recipients_count || 0}</TableCell>
                          <TableCell className="text-sm py-3 px-3 border-r border-gray-100">
                            <Badge variant="secondary" className={`text-xs border-0 ${statusMeta.className}`}>
                              {statusMeta.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-center py-3 px-3 border-r border-gray-100">
                            <span className="text-emerald-600 font-bold">{successCount}</span>
                            <span className="text-gray-400 text-xs ml-1">({successPct}%)</span>
                          </TableCell>
                          <TableCell className="text-sm text-center py-3 px-3 border-r border-gray-100">
                            <span className="text-rose-600 font-bold">{failureCount}</span>
                            <span className="text-gray-400 text-xs ml-1">({failurePct}%)</span>
                          </TableCell>
                          <TableCell className="text-sm text-center py-3 px-3 border-r border-gray-100">
                            <span className="text-amber-600 font-bold">{pendingCount}</span>
                            <span className="text-gray-400 text-xs ml-1">({pendingPct}%)</span>
                          </TableCell>
                          <TableCell className="text-sm py-3 px-3 border-r border-gray-100 text-gray-600">{c.last_triggered_time ? toISTString(c.last_triggered_time) : '-'}</TableCell>
                          <TableCell className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-1">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => { setEditCampaign(c); setEditDialogOpen(true); }}
                                      className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors"
                                    >
                                      <Edit2 className="w-4 h-4" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>Edit</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => handleDelete(c.id)}
                                      disabled={actionLoading[c.id] === 'delete'}
                                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 transition-colors disabled:opacity-50"
                                    >
                                      {actionLoading[c.id] === 'delete' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash className="w-4 h-4" />}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>Delete</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => navigate(`/campaign/history?campaign_id=${c.id}`)}
                                      className="p-1.5 rounded-lg hover:bg-[#00b2b8]/10 text-[#00b2b8] transition-colors"
                                    >
                                      <History className="w-4 h-4" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>History</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => navigate(`/campaign/reports?campaign_id=${c.id}`)}
                                      className="p-1.5 rounded-lg hover:bg-purple-50 text-purple-600 transition-colors"
                                    >
                                      <BarChart3 className="w-4 h-4" />
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>Reports</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => { setRunConfirmCampaign(c); setRunConfirmOpen(true); }}
                                      disabled={actionLoading[c.id] === 'run'}
                                      className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600 transition-colors disabled:opacity-50"
                                    >
                                      {actionLoading[c.id] === 'run' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent>Run</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                                    <MoreVertical className="w-4 h-4" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleStop(c.id)} disabled={actionLoading[c.id] === 'stop'}>
                                    <StopCircle className="w-4 h-4 mr-2" />{actionLoading[c.id] === 'stop' ? 'Stopping...' : 'Stop Campaign'}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleResume(c.id, false)} disabled={actionLoading[c.id] === 'resume'}>
                                    <PlayCircle className="w-4 h-4 mr-2" />{actionLoading[c.id] === 'resume' ? 'Resuming...' : 'Resume Campaign'}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleResume(c.id, true)} disabled={actionLoading[c.id] === 'resume'}>
                                    <PlayCircle className="w-4 h-4 mr-2" />Resume + Retry Failed
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile/Tablet Card View */}
              <div className="lg:hidden space-y-3">
                {sortedCampaigns.map(c => {
                  const statusMeta = getStatusMeta(c);
                  const successCount = c.success_count || 0;
                  const failureCount = c.failure_count || 0;
                  const pendingCount = c.pending_count || 0;
                  const successPct = c.success_pct || 0;
                  const failurePct = c.failure_pct || 0;
                  const pendingPct = c.pending_pct || 0;
                  return (
                    <div
                      key={c.id}
                      className="border rounded-lg p-3 bg-white shadow-sm cursor-pointer hover:bg-gray-50"
                      onClick={() => handleRowClick(c.id)}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm text-[#00b2b8] truncate">{c.name}</h3>
                          {c.description && (
                            <p className="text-xs text-gray-600 mt-1 line-clamp-1">{c.description}</p>
                          )}
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <button className="p-1 rounded hover:bg-gray-100 flex-shrink-0">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setEditCampaign(c); setEditDialogOpen(true); }}>Edit</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setRunConfirmCampaign(c); setRunConfirmOpen(true); }} disabled={actionLoading[c.id] === 'run'}>
                              {actionLoading[c.id] === 'run' ? 'Running...' : 'Run'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleDelete(c.id)} disabled={actionLoading[c.id] === 'delete'} className="text-red-600">
                              {actionLoading[c.id] === 'delete' ? 'Deleting...' : 'Delete'}
                            </DropdownMenuItem>
                            {(c.status === 'running' || (c.pending_pct > 0 && c.status !== 'stopped')) && (
                              <DropdownMenuItem onClick={() => handleStop(c.id)} disabled={actionLoading[c.id] === 'stop'}>
                                <StopCircle className="w-4 h-4 mr-2" />{actionLoading[c.id] === 'stop' ? 'Stopping...' : 'Stop Campaign'}
                              </DropdownMenuItem>
                            )}
                            {c.status === 'stopped' && (
                              <>
                                <DropdownMenuItem onClick={() => handleResume(c.id, false)} disabled={actionLoading[c.id] === 'resume'}>
                                  <PlayCircle className="w-4 h-4 mr-2" />{actionLoading[c.id] === 'resume' ? 'Resuming...' : 'Resume Campaign'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleResume(c.id, true)} disabled={actionLoading[c.id] === 'resume'}>
                                  <PlayCircle className="w-4 h-4 mr-2" />Resume + Retry Failed
                                </DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuItem onClick={() => navigate(`/campaign/history?campaign_id=${c.id}`)}>Campaign History</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/campaign/reports?campaign_id=${c.id}`)}>
                              <FileSpreadsheet className="w-4 h-4 mr-2" />Reports
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-gray-500">Recipients:</span>
                          <span className="ml-1 font-medium">{c.recipients_count || 0}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Status:</span>
                          <Badge variant="secondary" className={`ml-1 text-[10px] border-0 ${statusMeta.className}`}>{statusMeta.label}</Badge>
                        </div>
                        <div className="col-span-2">
                          <span className="text-gray-500">Last Run:</span>
                          <span className="ml-1">{c.last_triggered_time ? toISTString(c.last_triggered_time) : '-'}</span>
                        </div>
                      </div>

                      <div className="mt-2 pt-2 border-t flex justify-between text-xs">
                        <span><span className="text-emerald-600 font-semibold">{successCount}</span> <span className="text-gray-400">({successPct}%)</span> Success</span>
                        <span><span className="text-rose-600 font-semibold">{failureCount}</span> <span className="text-gray-400">({failurePct}%)</span> Failed</span>
                        <span><span className="text-amber-600 font-semibold">{pendingCount}</span> <span className="text-gray-400">({pendingPct}%)</span> Pending</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {campaignTotalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 rounded-b-lg">
                  <div className="text-sm text-gray-700">
                    Showing <span className="font-medium">{(campaignPage - 1) * campaignLimit + 1}</span> to{' '}
                    <span className="font-medium">{Math.min(campaignPage * campaignLimit, campaignTotal)}</span> of{' '}
                    <span className="font-medium">{campaignTotal}</span> campaigns
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCampaignPage(prev => Math.max(1, prev - 1))}
                      disabled={campaignPage === 1}
                      className="h-8 px-3"
                    >
                      Previous
                    </Button>
                    
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, campaignTotalPages) }, (_, i) => {
                        let pageNum;
                        if (campaignTotalPages <= 5) {
                          pageNum = i + 1;
                        } else if (campaignPage <= 3) {
                          pageNum = i + 1;
                        } else if (campaignPage >= campaignTotalPages - 2) {
                          pageNum = campaignTotalPages - 4 + i;
                        } else {
                          pageNum = campaignPage - 2 + i;
                        }
                        
                        return (
                          <Button
                            key={pageNum}
                            variant={campaignPage === pageNum ? "default" : "outline"}
                            size="sm"
                            className={`h-8 w-8 p-0 ${campaignPage === pageNum ? 'bg-[#00b2bb] text-white' : ''}`}
                            onClick={() => setCampaignPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                      
                      {campaignTotalPages > 5 && campaignPage < campaignTotalPages - 2 && (
                        <span className="px-2 text-gray-500">...</span>
                      )}
                      
                      {campaignTotalPages > 5 && campaignPage < campaignTotalPages - 1 && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={() => setCampaignPage(campaignTotalPages)}
                        >
                          {campaignTotalPages}
                        </Button>
                      )}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCampaignPage(prev => Math.min(campaignTotalPages, prev + 1))}
                      disabled={campaignPage >= campaignTotalPages}
                      className="h-8 px-3"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}

            </>
          ) : (
            <div className="border rounded-lg bg-white py-8 sm:py-12 text-center text-gray-500 text-sm sm:text-base md:text-lg">
              No campaigns found
            </div>
          )}

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="w-[95vw] max-w-[1100px] max-h-[90vh] overflow-y-auto">
              <CreateCampaignForm
                onClose={() => setDialogOpen(false)}
                onCreated={() => {
                  setDialogOpen(false);
                  // Refresh campaigns list and job stats
                  fetchCampaigns(campaignPage, searchQuery).then(() => {
                    // Small delay to ensure backend has processed the campaign
                    setTimeout(() => {
                      fetchCampaigns(campaignPage, searchQuery);
                    }, 2000);
                  });
                }}
              />
            </DialogContent>
          </Dialog>

          {/* Edit Campaign Dialog */}
          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
            <DialogContent className="w-[95vw] max-w-[1000px] max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-[#00b2b8]">Edit Campaign</DialogTitle>
              </DialogHeader>
              {editCampaign && (
                <UpdateCampaignDialog
                  campaign={editCampaign}
                  clients={clients}
                  onClose={() => setEditDialogOpen(false)}
                  onUpdated={(updated) => {
                    setEditDialogOpen(false);
                    setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                  }}
                />
              )}
            </DialogContent>
          </Dialog>

          {/* Jobs Dialog */}
          <Dialog open={jobsDialogOpen} onOpenChange={setJobsDialogOpen}>
            <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-lg sm:text-xl">Campaign History</DialogTitle>
              </DialogHeader>
              {/* Campaign summary */}
              {jobs.length > 0 && (
                <div className="mb-4 p-3 sm:p-4 bg-gray-50 rounded border flex flex-wrap gap-3 sm:gap-6 text-sm sm:text-base">
                  <div><span className="font-semibold">Total Runs:</span> {jobs.length}</div>
                  <div><span className="font-semibold">Total Success:</span> {jobs.reduce((acc, job) => acc + (Array.isArray(job.statuses) ? job.statuses.filter(s => s.status === 'success').length : 0), 0)}</div>
                  <div><span className="font-semibold">Total Fail:</span> {jobs.reduce((acc, job) => acc + (Array.isArray(job.statuses) ? job.statuses.filter(s => s.status === 'fail').length : 0), 0)}</div>
                </div>
              )}
              {loadingJobs ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#00b2b8] animate-spin mb-3" />
                  <span className="text-gray-500 text-sm sm:text-base">Loading campaign history...</span>
                </div>
              ) : jobs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm sm:text-base">No jobs found for this campaign.</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs sm:text-sm">Job ID</TableHead>
                        <TableHead className="text-xs sm:text-sm">Created At</TableHead>
                        <TableHead className="text-xs sm:text-sm">Status Count</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {jobs.map(job => (
                        <React.Fragment key={job.id}>
                          <TableRow
                            className={expandedJobId === job.id ? 'bg-blue-50 cursor-pointer' : 'cursor-pointer'}
                            onClick={() => setExpandedJobId(expandedJobId === job.id ? null : job.id)}
                          >
                            <TableCell className="text-xs sm:text-sm truncate max-w-[100px] sm:max-w-none">{job.id}</TableCell>
                            <TableCell className="text-xs sm:text-sm">{new Date(job.created_at).toLocaleDateString()}</TableCell>
                            <TableCell className="text-xs sm:text-sm">{job.statuses.length}</TableCell>
                          </TableRow>
                          {expandedJobId === job.id && (
                            <TableRow>
                              <TableCell colSpan={3} className="bg-gray-50 p-0">
                                <div className="p-3 sm:p-4">
                                  <div className="font-semibold mb-2 text-sm sm:text-base">Statuses</div>
                                  <div className="overflow-x-auto">
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead className="text-xs sm:text-sm">Customer ID</TableHead>
                                          <TableHead className="text-xs sm:text-sm">Status</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {job.statuses.map((s: any, idx: number) => {
                                          const customerIdentifier = s.customer_id || s.target_id || s.phone_number || '-';
                                          return (
                                            <TableRow key={`${customerIdentifier}-${idx}`}>
                                              <TableCell className="text-xs sm:text-sm truncate max-w-[100px] sm:max-w-none">
                                                {customerIdentifier}
                                              </TableCell>
                                              <TableCell className="text-xs sm:text-sm">{s.status}</TableCell>
                                            </TableRow>
                                          );
                                        })}
                                      </TableBody>
                                    </Table>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Run Confirmation Alert Dialog */}
          <AlertDialog open={runConfirmOpen} onOpenChange={setRunConfirmOpen}>
            <AlertDialogContent className="max-w-md">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-[#00b2b8]">Run Campaign: {runConfirmCampaign?.name}</AlertDialogTitle>
              </AlertDialogHeader>
              {runConfirmCampaign && (
                <div className="space-y-3">
                  <p className="text-gray-600">
                    This will start sending messages to all recipients in this campaign.
                  </p>
                  <div className="bg-[#e6fafd] rounded-lg p-4">
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Recipients:</span>
                        <span className="font-semibold">{runConfirmCampaign.recipients_count || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Cost per message:</span>
                        <span className="font-semibold">₹{runConfirmCampaign.unit_cost || 0}</span>
                      </div>
                      <div className="border-t pt-2 flex justify-between">
                        <span className="text-gray-600 font-medium">Total Cost:</span>
                        <span className="font-bold text-[#00b2b8]">₹{runConfirmCampaign.total_cost || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <AlertDialogFooter className="mt-4">
                <Button variant="outline" onClick={() => setRunConfirmOpen(false)} className="border-[#00b2b8] text-[#00b2b8]">
                  Cancel
                </Button>
                <Button
                  onClick={() => handleRun(runConfirmCampaign.id)}
                  disabled={actionLoading[runConfirmCampaign?.id] === 'run'}
                  className="bg-[#00b2b8] hover:bg-[#00949a] text-white"
                >
                  {actionLoading[runConfirmCampaign?.id] === 'run' ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Running...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Play className="w-4 h-4" />
                      Yes, Run Campaign
                    </span>
                  )}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        {/* Style active tab triggers */}
        <style>{`
          .shadcn-tabs-trigger[data-state="active"],
          .shadcn-tabs-trigger[aria-selected="true"] {
            color: ${logoColor} !important;
            border-bottom: 2px solid ${logoColor} !important;
          }
          .shadcn-tabs-list {
            border-bottom: 1px solid #e0f7fa;
          }
          .shadcn-tabs-trigger {
            transition: color 0.2s, border-bottom 0.2s;
          }
          .shadcn-tabs-trigger:hover {
            color: ${logoColorHover} !important;
          }
          .shadcn-input:focus {
            border-color: ${logoColor} !important;
            box-shadow: 0 0 0 1px ${logoColor} !important;
          }
        `}</style>
      </div>
    </AppLayout>
  );
}