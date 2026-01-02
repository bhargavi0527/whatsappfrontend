import React, { useEffect, useState } from 'react';
import {api} from "@/lib/api.ts";

export default function TodayChatsCard() {
    const [metrics, setMetrics] = useState({ new_conversations: 0, new_customers: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api
            .get('/dashboard/today')
            .then((res) => setMetrics(res.data))
            .catch((err) => console.error('Failed to fetch metrics', err))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="bg-gradient-to-br from-cyan-500 to-teal-600 rounded-xl sm:rounded-2xl text-white p-4 sm:p-5 md:p-6 w-full shadow-lg flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                    <h3 className="text-base sm:text-lg font-medium">Total Chats Today</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-2xl sm:text-3xl md:text-4xl font-bold">
                            {loading ? '...' : metrics.new_conversations.toLocaleString()}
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
            <p className="text-xs sm:text-sm text-white/90 mt-2">{metrics.new_customers} new conversations</p>
        </div>
    );
}
