import { useEffect, useState } from 'react';
import { BadgeCheck, Send, Mail, Eye, MessageCircle } from "lucide-react";
import { api } from "@/lib/api.ts";

interface CampaignSummary {
    sent: number;
    delivered: number;
    delivered_percentage: number;
    read: number;
    read_percentage: number;
    replied: number;
    replied_percentage: number;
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

export default function CampaignPerformanceCard() {
    const [summary, setSummary] = useState<CampaignSummary>({
        sent: 0,
        delivered: 0,
        delivered_percentage: 0,
        read: 0,
        read_percentage: 0,
        replied: 0,
        replied_percentage: 0
    });
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Fetch campaign performance summary
        api.get('/dashboard/campaign-performance/summary')
            .then((res) => setSummary(res.data))
            .catch((err) => console.error('Failed to fetch campaign summary', err));

        // Fetch campaign list
        api.get('/dashboard/campaign-performance/list?limit=10')
            .then((res) => setCampaigns(res.data || []))
            .catch((err) => console.error('Failed to fetch campaigns', err))
            .finally(() => setLoading(false));
    }, []);

    // Format number with commas
    const formatNumber = (num: number) => {
        return num.toLocaleString();
    };

    // Format percentage
    const formatPercentage = (num: number) => {
        return num.toFixed(1);
    };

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
        if (status === 'active') {
            return 'bg-green-100 text-green-600';
        } else if (status === 'completed') {
            return 'bg-gray-100 text-gray-600';
        }
        return 'bg-yellow-100 text-yellow-600';
    };

    return (
        <div className="bg-white rounded-xl sm:rounded-2xl shadow p-4 sm:p-5 md:p-6 w-full">
            <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2 mb-3 sm:mb-4">
                <span></span> Campaign Performance
            </h2>

            {/* Summary stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 md:gap-4 mb-4 sm:mb-6">
                <div className="text-center bg-cyan-100 rounded-lg py-2 sm:py-3">
                    <div className="text-cyan-700 font-bold text-base sm:text-lg">
                        {loading ? '...' : formatNumber(summary.sent)}
                    </div>
                    <div className="text-xs text-gray-700">Sent</div>
                </div>
                <div className="text-center bg-green-100 rounded-lg py-2 sm:py-3">
                    <div className="text-green-700 font-bold text-base sm:text-lg">
                        {loading ? '...' : `${formatPercentage(summary.delivered_percentage)}%`}
                    </div>
                    <div className="text-xs text-gray-700">Delivered</div>
                </div>
                <div className="text-center bg-gray-100 rounded-lg py-2 sm:py-3">
                    <div className="text-gray-800 font-bold text-base sm:text-lg">
                        {loading ? '...' : `${formatPercentage(summary.read_percentage)}%`}
                    </div>
                    <div className="text-xs text-gray-700">Read</div>
                </div>
                <div className="text-center bg-yellow-100 rounded-lg py-2 sm:py-3">
                    <div className="text-yellow-600 font-bold text-base sm:text-lg">
                        {loading ? '...' : `${formatPercentage(summary.replied_percentage)}%`}
                    </div>
                    <div className="text-xs text-gray-700">Replied</div>
                </div>
            </div>

            {/* Campaigns */}
            {loading ? (
                <div className="flex justify-center items-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
            ) : campaigns.length === 0 ? (
                <div className="text-center py-8 text-gray-500 text-sm">
                    No campaigns found
                </div>
            ) : (
                <div className="space-y-3 sm:space-y-4">
                    {campaigns.map((campaign) => (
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
    );
}
