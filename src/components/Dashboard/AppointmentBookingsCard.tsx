import React, { useEffect, useState } from 'react';
import { api } from "@/lib/api.ts";

export default function AppointmentsBookedCard() {
    const [appointments, setAppointments] = useState({ count: 0, percentage: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/dashboard/appointments-today')
            .then((res) => setAppointments(res.data))
            .catch((err) => console.error('Failed to fetch appointments', err))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="bg-white rounded-xl sm:rounded-2xl text-gray-800 p-4 sm:p-5 md:p-6 w-full shadow-md flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                    <h3 className="text-base sm:text-lg font-medium">Appointments Booked</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-2xl sm:text-3xl md:text-4xl font-bold">
                            {loading ? '...' : appointments.count}
                        </span>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${appointments.percentage >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {appointments.percentage >= 0 ? '+' : ''}{appointments.percentage}%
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
    );
}
