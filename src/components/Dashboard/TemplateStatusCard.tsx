import { useEffect, useState } from 'react';
import { CheckCircle, Eye, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api.ts";

export default function TemplateStatusCard() {
    const [templateStatus, setTemplateStatus] = useState({ approved: 0, pending: 0, failed: 0 });
    const [failedMessages, setFailedMessages] = useState({ 
        unapproved_template_used: 0, 
        user_opted_out: 0, 
        invalid_phone_number: 0 
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Fetch template status
        api.get('/dashboard/template-status')
            .then((res) => setTemplateStatus(res.data))
            .catch((err) => console.error('Failed to fetch template status', err));

        // Fetch failed messages
        api.get('/dashboard/recent-failed-messages')
            .then((res) => setFailedMessages(res.data))
            .catch((err) => console.error('Failed to fetch failed messages', err))
            .finally(() => setLoading(false));
    }, []);

    return (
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
                        {loading ? '...' : templateStatus.approved}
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
                        {loading ? '...' : templateStatus.pending}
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
                        {loading ? '...' : templateStatus.failed}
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
                            {loading ? '...' : failedMessages.unapproved_template_used}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span>User opted out</span>
                        <span className="text-red-600 font-bold">
                            {loading ? '...' : failedMessages.user_opted_out}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span>Invalid phone number</span>
                        <span className="text-red-600 font-bold">
                            {loading ? '...' : failedMessages.invalid_phone_number}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
