import React, { useState, useEffect } from 'react';
import { AppLayout } from '../Layout/AppLayout.tsx';
import { campaignApi, PaginatedCampaignLogsResponse, CampaignLog } from '@/lib/api.ts';
import { Button } from '@/components/ui/button.tsx';
import { Input } from '@/components/ui/input.tsx';
import { Badge } from '@/components/ui/badge.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.tsx';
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
import { toast } from 'sonner';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  ArrowLeft, 
  RefreshCw,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  AlertCircle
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

const statusConfig = {
  success: { color: 'green', icon: CheckCircle, label: 'Success' },
  failure: { color: 'red', icon: XCircle, label: 'Failure' },
  pending: { color: 'orange', icon: Clock, label: 'Pending' },
} as const;

interface CampaignLogsProps {
  campaignId?: string;
}

const CampaignLogs: React.FC<CampaignLogsProps> = ({ campaignId }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [logs, setLogs] = useState<CampaignLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(0);
  const [totalLogs, setTotalLogs] = useState(0);
  const [campaignName, setCampaignName] = useState<string>('');
  const [selectedLog, setSelectedLog] = useState<CampaignLog | null>(null);
  const [showLogDetails, setShowLogDetails] = useState(false);
  const limit = 100;

  // Get campaign ID from URL params if not provided
  const effectiveCampaignId = campaignId || new URLSearchParams(location.search).get('campaign_id');

  // Fetch campaign details
  const fetchCampaignDetails = async () => {
    if (!effectiveCampaignId) return;
    
    try {
      const campaign = await campaignApi.getCampaign(effectiveCampaignId);
      setCampaignName(campaign.name);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch campaign details');
    }
  };

  // Fetch logs with pagination
  const fetchLogs = async (page: number = currentPage) => {
    if (!effectiveCampaignId) return;
    
    setLoading(true);
    try {
      const params: any = {
        skip: page * limit,
        limit: limit,
      };
      
      if (statusFilter && statusFilter !== 'all') {
        params.status = statusFilter;
      }

      const response: PaginatedCampaignLogsResponse = await campaignApi.getCampaignLogs(
        effectiveCampaignId,
        params
      );
      
      // Apply client-side search if needed
      let filteredLogs = response.items;
      if (searchQuery) {
        filteredLogs = response.items.filter(log =>
          log.wa_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          log.job_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (log.error_message && log.error_message.toLowerCase().includes(searchQuery.toLowerCase()))
        );
      }
      
      setLogs(filteredLogs);
      setTotalLogs(response.total);
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch campaign logs');
      setLogs([]);
      setTotalLogs(0);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    if (effectiveCampaignId) {
      fetchCampaignDetails();
      fetchLogs();
    }
  }, [effectiveCampaignId]);

  // Refetch when filters change
  useEffect(() => {
    if (effectiveCampaignId) {
      setCurrentPage(0);
      fetchLogs(0);
    }
  }, [statusFilter]);

  // Handle search
  const handleSearch = () => {
    fetchLogs(currentPage);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    fetchLogs(page);
  };

  // Handle log details
  const handleLogClick = (log: CampaignLog) => {
    setSelectedLog(log);
    setShowLogDetails(true);
  };

  // Calculate pagination
  const totalPages = Math.ceil(totalLogs / limit);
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

  if (!effectiveCampaignId) {
    return (
      <AppLayout>
        <div className="flex flex-col p-6">
          <div className="text-center py-12 text-gray-500">
            No campaign ID provided
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex flex-col p-3 sm:p-4 md:p-6">
        {/* Header Section */}
        <div className="mb-2 sm:mb-4">
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              onClick={() => navigate('/clients')}
              className="mr-2"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold" style={{ color: '#00b2b8' }}>
                Campaign Logs
              </h1>
              <div className="text-gray-600 mt-1">
                {campaignName && `Logs for "${campaignName}"`}
              </div>
            </div>
          </div>
        </div>

        {/* Filter/Search Bar */}
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center mb-4 bg-white p-3 sm:p-4 rounded-lg border">
          <div className="flex gap-2 flex-1">
            <Input
              placeholder="Search by WhatsApp ID, Job ID, or error message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1"
            />
            <Button onClick={handleSearch} disabled={loading}>
              <Search className="w-4 h-4" />
            </Button>
          </div>
          
          <div className="flex gap-2 items-center">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="success">Success</SelectItem>
                <SelectItem value="failure">Failure</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
            
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => fetchLogs()} 
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Summary Info */}
        <div className="mb-4 bg-white p-4 rounded-lg border">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing {logs.length} of {totalLogs} logs
            </div>
            <div className="flex gap-4">
              {Object.entries(statusConfig).map(([status, config]) => (
                <div key={status} className="flex items-center gap-1">
                  <config.icon className={`w-4 h-4 text-${config.color}-600`} />
                  <span className="text-sm">{config.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white rounded-lg border overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 animate-spin mr-2" />
              Loading logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {searchQuery || statusFilter !== 'all' 
                ? 'No logs found matching your filters.' 
                : 'No logs found for this campaign.'}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow style={{ background: '#e0f7fa' }}>
                      <TableHead className="text-xs sm:text-sm">Job ID</TableHead>
                      <TableHead className="text-xs sm:text-sm">WhatsApp ID</TableHead>
                      <TableHead className="text-xs sm:text-sm">Status</TableHead>
                      <TableHead className="text-xs sm:text-sm">Error Message</TableHead>
                      <TableHead className="text-xs sm:text-sm">Created At</TableHead>
                      <TableHead className="text-xs sm:text-sm">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => {
                      const config = statusConfig[log.status as keyof typeof statusConfig];
                      const StatusIcon = config.icon;
                      
                      return (
                        <TableRow key={log.id} className="hover:bg-gray-50">
                          <TableCell className="text-xs sm:text-sm font-mono">
                            {log.job_id}
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-gray-400" />
                              {log.wa_id}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm">
                            <Badge 
                              variant="outline" 
                              className={`text-xs border-${config.color}-600 text-${config.color}-600`}
                            >
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm">
                            <div className="max-w-xs truncate">
                              {log.error_message ? (
                                <div className="flex items-center gap-1 text-red-600">
                                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                                  <span className="truncate">{log.error_message}</span>
                                </div>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm">
                            {toISTString(log.created_at)}
                          </TableCell>
                          <TableCell className="text-xs sm:text-sm">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleLogClick(log)}
                            >
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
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

        {/* Log Details Modal */}
        {selectedLog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">Log Details</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowLogDetails(false)}
                >
                  ×
                </Button>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Log ID</label>
                    <p className="font-mono text-sm">{selectedLog.id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Job ID</label>
                    <p className="font-mono text-sm">{selectedLog.job_id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">WhatsApp ID</label>
                    <p className="font-mono text-sm">{selectedLog.wa_id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    <div className="mt-1">
                      <Badge 
                        variant="outline" 
                        className={`text-xs border-${statusConfig[selectedLog.status as keyof typeof statusConfig].color}-600 text-${statusConfig[selectedLog.status as keyof typeof statusConfig].color}-600`}
                      >
                        {statusConfig[selectedLog.status as keyof typeof statusConfig].label}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Created At</label>
                    <p className="text-sm">{toISTString(selectedLog.created_at)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Updated At</label>
                    <p className="text-sm">{toISTString(selectedLog.updated_at || selectedLog.created_at)}</p>
                  </div>
                </div>
                
                {selectedLog.error_message && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Error Message</label>
                    <div className="mt-1 p-3 bg-red-50 border border-red-200 rounded-md">
                      <p className="text-sm text-red-700">{selectedLog.error_message}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default CampaignLogs;
