import React, { useEffect, useState } from 'react';
import { api } from "@/lib/api.ts";

export default function AverageResponseTimeCard() {
    const [responseTime, setResponseTime] = useState({ average_response_time_seconds: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/dashboard/agent-avg-response-time', {
            params: { agent_id: 'f96d25bd-845a-408b-a74e-f70bd6023132' }
        })
            .then((res) => setResponseTime(res.data))
            .catch((err) => console.error('Failed to fetch response time', err))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="bg-white rounded-2xl text-gray-800 p-6 w-full max-w-sm shadow-md flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-medium">Avg Response Time</h3>
                    <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-3xl font-bold">
                            {loading ? '...' : `${Math.floor(responseTime.average_response_time_seconds || 0)}m`}
                        </span>
                        <span className="text-2xl font-bold">
                            {loading ? '...' : `${Math.floor(responseTime.average_response_time_seconds || 0)}s`}
                        </span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${responseTime.average_response_time_seconds >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {responseTime.average_response_time_seconds >= 0 ? '+' : ''}
                            {Math.floor(responseTime.average_response_time_seconds || 0)}%
                        </span>
                    </div>
                </div>
                <div className="bg-cyan-100 p-3 rounded-xl">
                    <svg className="w-6 h-6 text-cyan-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
            </div>
            <p className="text-sm text-gray-500 mt-2">Target: &lt; 2 minutes</p>
        </div>
    );
}
