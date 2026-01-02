import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { api } from "@/lib/api.ts"; // Adjust path as per your folder structure

export default function CustomerCard() {
    const [totalCustomers, setTotalCustomers] = useState<number | null>(null);

    useEffect(() => {
        const fetchTotalCustomers = async () => {
            try {
                const response = await api.get('/dashboard/total-customers');
                setTotalCustomers(response.data.total_customers); // expects { "total": 342 }
            } catch (error) {
                console.error('Error fetching total customers:', error);
            }
        };

        fetchTotalCustomers();
    }, []);

    return (
        <div className="bg-green-500 rounded-xl sm:rounded-2xl p-4 sm:p-5 md:p-6 flex justify-between items-center text-white w-full shadow-md">
            <div className="flex-1 min-w-0">
                <div className="text-base sm:text-lg md:text-xl font-medium">Total Customers</div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold mt-1">
                    {totalCustomers || '0'}
                </div>
                <div className="text-xs sm:text-sm mt-1 opacity-90">Engaged via WhatsApp</div>
            </div>
            <div className="bg-green-400 p-2 sm:p-3 rounded-lg sm:rounded-xl flex-shrink-0 ml-2">
                <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
        </div>
    );
}
