import { useEffect, useState } from 'react';
import { AppLayout } from "@/components/Layout/AppLayout.tsx";
import { api, organizationApi, campaignApi } from "@/lib/api.ts";
import { Users, CheckCircle, Eye, AlertTriangle, Building2, BarChart3, Calendar, RotateCcw } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { useAuth } from "@/contexts/AuthContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

// Types for dashboard data
interface DashboardData {
    today_metrics: {
        new_conversations: number;
        new_customers: number;
    };
    total_customers: number;
    appointments_today: {
        count: number;
        percentage: number;
    };
    template_status: {
        approved: number;
        pending: number;
        failed: number;
    };
    failed_messages: {
        unapproved_template_used: number;
        user_opted_out: number;
        invalid_phone_number: number;
    };
    campaign_summary: {
        sent: number;
        delivered: number;
        delivered_percentage: number;
        read: number;
        read_percentage: number;
        replied: number;
        replied_percentage: number;
    };
    campaign_list: Campaign[];
}

interface Campaign {
    id: string;
    name: string;
    type: string;
    description: string | null;
    status: string;
    sent: number;
    delivered: number;
    read: number;
    replied: number;
    ctr: number;
    roi: number;
    created_at: string | null;
}

export default function Dashboard() {
    const { user } = useAuth();
    const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role_obj?.name === 'SUPER_ADMIN';
    
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedOrganizationId, setSelectedOrganizationId] = useState<string>('all');
    const [selectedCampaignId, setSelectedCampaignId] = useState<string>('all');
    const [selectedTimePeriod, setSelectedTimePeriod] = useState<string>('last_30_days');
    const [organizations, setOrganizations] = useState<any[]>([]);
    const [campaigns, setCampaigns] = useState<any[]>([]);

    // Fetch organizations if Super Admin
    useEffect(() => {
        if (isSuperAdmin) {
            organizationApi.getOrganizations({ limit: 100 })
                .then((res) => setOrganizations(res.items))
                .catch((err) => console.error('Failed to fetch organizations', err));
        }
    }, [isSuperAdmin]);

    // Fetch campaigns
    useEffect(() => {
        campaignApi.getCampaigns({ limit: 100 })
            .then((res) => setCampaigns(res.items || []))
            .catch((err) => console.error('Failed to fetch campaigns', err));
    }, []);

    // Calculate date range from time period
    const getDateRange = (period: string): { date_from?: string; date_to?: string } => {
        const today = new Date();
        const formatDate = (date: Date) => date.toISOString().split('T')[0];
        
        switch (period) {
            case 'last_7_days':
                const sevenDaysAgo = new Date(today);
                sevenDaysAgo.setDate(today.getDate() - 7);
                return { date_from: formatDate(sevenDaysAgo), date_to: formatDate(today) };
            case 'last_30_days':
                const thirtyDaysAgo = new Date(today);
                thirtyDaysAgo.setDate(today.getDate() - 30);
                return { date_from: formatDate(thirtyDaysAgo), date_to: formatDate(today) };
            case 'last_90_days':
                const ninetyDaysAgo = new Date(today);
                ninetyDaysAgo.setDate(today.getDate() - 90);
                return { date_from: formatDate(ninetyDaysAgo), date_to: formatDate(today) };
            case 'this_month':
                const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
                return { date_from: formatDate(firstDayOfMonth), date_to: formatDate(today) };
            case 'this_year':
                const firstDayOfYear = new Date(today.getFullYear(), 0, 1);
                return { date_from: formatDate(firstDayOfYear), date_to: formatDate(today) };
            case 'all_time':
            default:
                return {};
        }
    };

    // Fetch dashboard data
    useEffect(() => {
        setLoading(true);
        const params = new URLSearchParams();
        
        if (isSuperAdmin && selectedOrganizationId !== 'all') {
            params.append('organization_id', selectedOrganizationId);
        }
        
        if (selectedCampaignId !== 'all') {
            params.append('campaign_id', selectedCampaignId);
        }
        
        const dateRange = getDateRange(selectedTimePeriod);
        if (dateRange.date_from) {
            params.append('date_from', dateRange.date_from);
        }
        if (dateRange.date_to) {
            params.append('date_to', dateRange.date_to);
        }
        
        api.get(`/dashboard/summary?${params.toString()}`)
            .then((res) => {
                setData(res.data);
                setError(null);
            })
            .catch((err) => {
                console.error('Failed to fetch dashboard data', err);
                setError('Failed to load dashboard data');
            })
            .finally(() => setLoading(false));
    }, [selectedOrganizationId, selectedCampaignId, selectedTimePeriod, isSuperAdmin]);

    // Reset all filters
    const handleResetFilters = () => {
        setSelectedOrganizationId('all');
        setSelectedCampaignId('all');
        setSelectedTimePeriod('last_30_days');
    };

    // Format number with commas
    const formatNumber = (num: number) => num.toLocaleString();

    // Format percentage
    const formatPercentage = (num: number) => num.toFixed(1);

    // Get campaign type label
    const getCampaignTypeLabel = (type: string) => {
        const typeMap: { [key: string]: string } = {
            'template': 'Promotional',
            'text': 'Text',
            'image': 'Image',
            'interactive': 'Interactive',
            'follow-up': 'Follow-up'
        };
        return typeMap[type] || type.charAt(0).toUpperCase() + type.slice(1);
    };

    // Get status badge class
    const getStatusBadgeClass = (status: string) => {
        if (status === 'active') return 'bg-green-100 text-green-600';
        if (status === 'completed') return 'bg-gray-100 text-gray-600';
        return 'bg-yellow-100 text-yellow-600';
    };

    if (loading) {
        return (
            <AppLayout>
                <div className="flex items-center justify-center h-96">
                    <LoadingSpinner size="lg" text="Loading dashboard..." />
                </div>
            </AppLayout>
        );
    }

    if (error || !data) {
        return (
            <AppLayout>
                <div className="flex items-center justify-center h-96 text-red-500">
                    {error || 'Failed to load dashboard'}
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-5 md:space-y-6">
                {/* Filters Bar */}
                <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
                    <div className="flex flex-wrap items-start gap-6">
                        {/* Organization Filter - Only for Super Admin */}
                        {isSuperAdmin && (
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                    <Building2 className="w-4 h-4 text-gray-600" />
                                    <Label htmlFor="org-filter" className="text-sm font-medium text-gray-700">
                                        Organization
                                    </Label>
                                </div>
                                <Select value={selectedOrganizationId} onValueChange={setSelectedOrganizationId}>
                                    <SelectTrigger id="org-filter" className="w-[200px] border-blue-200">
                                        <SelectValue placeholder="All Organizations" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Organizations</SelectItem>
                                        {organizations.map((org) => (
                                            <SelectItem key={org.id} value={org.id}>
                                                {org.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {/* Campaign Filter */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                                <BarChart3 className="w-4 h-4 text-gray-600" />
                                <Label htmlFor="campaign-filter" className="text-sm font-medium text-gray-700">
                                    Campaign
                                </Label>
                            </div>
                            <Select value={selectedCampaignId} onValueChange={setSelectedCampaignId}>
                                <SelectTrigger id="campaign-filter" className="w-[200px] border-green-200">
                                    <SelectValue placeholder="All Campaigns" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Campaigns</SelectItem>
                                    {campaigns.map((campaign) => (
                                        <SelectItem key={campaign.id} value={campaign.id}>
                                            {campaign.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Time Period Filter */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-gray-600" />
                                <Label htmlFor="time-period-filter" className="text-sm font-medium text-gray-700">
                                    Time Period
                                </Label>
                                {selectedTimePeriod !== 'all_time' && (
                                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {selectedTimePeriod === 'last_7_days' ? 'Last 7 days' :
                                         selectedTimePeriod === 'last_30_days' ? 'Last 30 days' :
                                         selectedTimePeriod === 'last_90_days' ? 'Last 90 days' :
                                         selectedTimePeriod === 'this_month' ? 'This Month' :
                                         selectedTimePeriod === 'this_year' ? 'This Year' : ''}
                                    </span>
                                )}
                            </div>
                            <Select value={selectedTimePeriod} onValueChange={setSelectedTimePeriod}>
                                <SelectTrigger id="time-period-filter" className="w-[200px] border-blue-200">
                                    <SelectValue placeholder="Select time period" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="last_7_days">Last 7 days</SelectItem>
                                    <SelectItem value="last_30_days">Last 30 days</SelectItem>
                                    <SelectItem value="last_90_days">Last 90 days</SelectItem>
                                    <SelectItem value="this_month">This Month</SelectItem>
                                    <SelectItem value="this_year">This Year</SelectItem>
                                    <SelectItem value="all_time">All Time</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Reset Filters Button */}
                        <div className="flex items-end">
                            <Button
                                onClick={handleResetFilters}
                                variant="outline"
                                className="border-blue-300 text-blue-700 hover:bg-blue-50 flex items-center gap-2"
                            >
                                <RotateCcw className="w-4 h-4" />
                                Reset Filters
                            </Button>
                        </div>
                    </div>
                </div>
                
                {/* Top row: Metrics cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
                    {/* Today Metrics Card */}
                    <div className="bg-gradient-to-br from-cyan-500 to-teal-600 rounded-xl sm:rounded-2xl text-white p-4 sm:p-5 md:p-6 w-full shadow-lg flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                                <h3 className="text-base sm:text-lg font-medium">Total Chats Today</h3>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    <span className="text-2xl sm:text-3xl md:text-4xl font-bold">
                                        {formatNumber(data.today_metrics.new_conversations)}
                                    </span>
                                    <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">
                                        +12.5%
                                    </span>
                                </div>
                            </div>
                            <div className="bg-white/20 p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0 ml-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h6m-2 8a10 10 0 100-20 10 10 0 000 20z" />
                                </svg>
                            </div>
                        </div>
                        <p className="text-xs sm:text-sm text-white/90 mt-2">{data.today_metrics.new_customers} new conversations</p>
                    </div>

                    {/* Customer Card */}
                    <div className="bg-green-500 rounded-xl sm:rounded-2xl p-4 sm:p-5 md:p-6 flex justify-between items-center text-white w-full shadow-md">
                        <div className="flex-1 min-w-0">
                            <div className="text-base sm:text-lg md:text-xl font-medium">Total Customers</div>
                            <div className="text-2xl sm:text-3xl md:text-4xl font-bold mt-1">
                                {formatNumber(data.total_customers)}
                            </div>
                            <div className="text-xs sm:text-sm mt-1 opacity-90">Engaged via WhatsApp</div>
                        </div>
                        <div className="bg-green-400 p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0 ml-2">
                            <Users className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                    </div>

                    {/* Appointments Card */}
                    <div className="bg-white rounded-xl sm:rounded-2xl text-gray-800 p-4 sm:p-5 md:p-6 w-full shadow-md flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                                <h3 className="text-base sm:text-lg font-medium">Appointments Booked</h3>
                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    <span className="text-2xl sm:text-3xl md:text-4xl font-bold">
                                        {data.appointments_today.count}
                                    </span>
                                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${data.appointments_today.percentage >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                        {data.appointments_today.percentage >= 0 ? '+' : ''}{data.appointments_today.percentage}%
                                    </span>
                                </div>
                            </div>
                            <div className="bg-cyan-100 p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0 ml-2">
                                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                            </div>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-500 mt-2">Today's bookings</p>
                    </div>
                </div>

                {/* Bottom row: Performance cards */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 md:gap-6">
                    {/* Campaign Performance Card */}
                    <div className="bg-white rounded-xl sm:rounded-2xl shadow p-4 sm:p-5 md:p-6 w-full">
                        <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2 mb-3 sm:mb-4">
                            <span></span> Campaign Performance
                        </h2>

                        {/* Summary stats */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 md:gap-4 mb-4 sm:mb-6">
                            <div className="text-center bg-cyan-100 rounded-lg py-2 sm:py-3">
                                <div className="text-cyan-700 font-bold text-base sm:text-lg">
                                    {formatNumber(data.campaign_summary.sent)}
                                </div>
                                <div className="text-xs text-gray-700">Sent</div>
                            </div>
                            <div className="text-center bg-green-100 rounded-lg py-2 sm:py-3">
                                <div className="text-green-700 font-bold text-base sm:text-lg">
                                    {formatPercentage(data.campaign_summary.delivered_percentage)}%
                                </div>
                                <div className="text-xs text-gray-700">Delivered</div>
                            </div>
                            <div className="text-center bg-gray-100 rounded-lg py-2 sm:py-3">
                                <div className="text-gray-800 font-bold text-base sm:text-lg">
                                    {formatPercentage(data.campaign_summary.read_percentage)}%
                                </div>
                                <div className="text-xs text-gray-700">Read</div>
                            </div>
                            <div className="text-center bg-yellow-100 rounded-lg py-2 sm:py-3">
                                <div className="text-yellow-600 font-bold text-base sm:text-lg">
                                    {formatPercentage(data.campaign_summary.replied_percentage)}%
                                </div>
                                <div className="text-xs text-gray-700">Replied</div>
                            </div>
                        </div>

                        {/* Campaigns */}
                        {data.campaign_list.length === 0 ? (
                            <div className="text-center py-8 text-gray-500 text-sm">
                                No campaigns found
                            </div>
                        ) : (
                            <div className="space-y-3 sm:space-y-4">
                                {data.campaign_list.map((campaign) => (
                                    <div key={campaign.id} className="border rounded-lg sm:rounded-xl p-3 sm:p-4">
                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-2">
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-semibold text-base sm:text-lg truncate">{campaign.name}</h3>
                                                <p className="text-xs sm:text-sm text-gray-500">
                                                    {getCampaignTypeLabel(campaign.type)}
                                                </p>
                                            </div>
                                            <span className={`text-xs sm:text-sm ${getStatusBadgeClass(campaign.status)} px-2 sm:px-3 py-1 rounded-full self-start sm:self-auto whitespace-nowrap`}>
                                                {campaign.status}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 text-center text-xs sm:text-sm font-medium text-gray-800 mb-2">
                                            <div>
                                                <div>{formatNumber(campaign.sent)}</div>
                                                <div className="text-xs text-gray-500">Sent</div>
                                            </div>
                                            <div>
                                                <div>{formatNumber(campaign.delivered)}</div>
                                                <div className="text-xs text-gray-500">Delivered</div>
                                            </div>
                                            <div>
                                                <div>{formatNumber(campaign.read)}</div>
                                                <div className="text-xs text-gray-500">Read</div>
                                            </div>
                                            <div>
                                                <div>{formatNumber(campaign.replied)}</div>
                                                <div className="text-xs text-gray-500">Replied</div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0 text-xs sm:text-sm text-gray-600 mt-2">
                                            <span>CTR: <strong>{formatPercentage(campaign.ctr)}%</strong></span>
                                            <span className="text-green-600 font-semibold">ROI: {formatPercentage(campaign.roi)}%</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Template Status Card */}
                    <div className="bg-white shadow rounded-xl sm:rounded-2xl p-4 sm:p-5 md:p-6 w-full">
                        <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                            <span className="text-primary"></span> Template Status
                        </h2>

                        <div className="space-y-2 sm:space-y-3">
                            <div className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-green-50">
                                <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">
                                    <CheckCircle className="text-green-600 w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-green-800 text-sm sm:text-base">Approved Templates</p>
                                        <p className="text-xs sm:text-sm text-gray-500">Ready to use</p>
                                    </div>
                                </div>
                                <span className="text-green-700 text-base sm:text-lg font-bold flex-shrink-0 ml-2">
                                    {data.template_status.approved}
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-yellow-50">
                                <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">
                                    <Eye className="text-yellow-600 w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-yellow-800 text-sm sm:text-base">Pending Review</p>
                                        <p className="text-xs sm:text-sm text-gray-500">Awaiting approval</p>
                                    </div>
                                </div>
                                <span className="text-yellow-700 text-base sm:text-lg font-bold flex-shrink-0 ml-2">
                                    {data.template_status.pending}
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-2 sm:p-3 rounded-lg bg-red-50">
                                <div className="flex items-start gap-2 sm:gap-3 flex-1 min-w-0">
                                    <AlertTriangle className="text-red-600 w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-red-800 text-sm sm:text-base">Rejected</p>
                                        <p className="text-xs sm:text-sm text-gray-500">Need revision</p>
                                    </div>
                                </div>
                                <span className="text-red-700 text-base sm:text-lg font-bold flex-shrink-0 ml-2">
                                    {data.template_status.failed}
                                </span>
                            </div>
                        </div>

                        <hr className="my-3 sm:my-4 md:my-5" />

                        <div>
                            <h3 className="font-semibold text-sm sm:text-base mb-2 sm:mb-3">Recent Failed Messages</h3>
                            <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm">
                                <div className="flex justify-between">
                                    <span>Unapproved template used</span>
                                    <span className="text-red-600 font-bold">
                                        {data.failed_messages.unapproved_template_used}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>User opted out</span>
                                    <span className="text-red-600 font-bold">
                                        {data.failed_messages.user_opted_out}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Invalid phone number</span>
                                    <span className="text-red-600 font-bold">
                                        {data.failed_messages.invalid_phone_number}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
