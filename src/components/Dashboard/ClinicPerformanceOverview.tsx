import React from "react";

// Mock data for demonstration
const clinics = [
  {
    name: "Oliva Banjara Hills",
    city: "Hyderabad",
    chats: 342,
    appointments: 128,
    conversion: 67.4,
    avgTime: "4m 32s",
    status: "excellent",
    mostPopular: "Hair Transplant",
  },
  {
    name: "Oliva Jubilee Hills",
    city: "Hyderabad",
    chats: 289,
    appointments: 98,
    conversion: 59.2,
    avgTime: "5m 18s",
    status: "good",
    mostPopular: "Skin Rejuvenation",
  },
];

const summary = {
  totalChats: 1085,
  appointments: 382,
  avgConversion: 57.4,
};

const statusColors: Record<string, string> = {
  excellent: "bg-green-500",
  good: "bg-blue-500",
  average: "bg-yellow-400",
  "needs attention": "bg-red-500",
};

const ClinicPerformanceOverview: React.FC = () => {
  return (
    <div className="bg-white rounded-xl shadow p-6 mb-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2 mb-4">
          <span className="text-cyan-700"></span> Clinic Performance Overview
        </h2>
        <div className="flex gap-6 mb-4">
          <div className="flex-1 bg-cyan-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-cyan-700">{summary.totalChats}</div>
            <div className="text-gray-500">Total Chats</div>
          </div>
          <div className="flex-1 bg-green-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{summary.appointments}</div>
            <div className="text-gray-500">Appointments</div>
          </div>
          <div className="flex-1 bg-gray-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-gray-700">{summary.avgConversion}%</div>
            <div className="text-gray-500">Avg Conversion</div>
          </div>
        </div>
      </div>
      <div className="space-y-6">
        {clinics.map((clinic, idx) => (
          <div key={idx} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="text-xl font-semibold">{clinic.name}</div>
                <div className="text-gray-500 text-sm">{clinic.city}</div>
              </div>
              <span className={`px-3 py-1 rounded-full text-white text-xs font-semibold ${statusColors[clinic.status] || "bg-gray-400"}`}>
                {clinic.status}
              </span>
            </div>
            <div className="flex gap-10 mb-2">
              <div className="text-center">
                <div className="font-bold text-lg">{clinic.chats}</div>
                <div className="text-gray-500 text-xs">Chats</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{clinic.appointments}</div>
                <div className="text-gray-500 text-xs">Appointments</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{clinic.conversion}%</div>
                <div className="text-gray-500 text-xs">Conversion</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg">{clinic.avgTime}</div>
                <div className="text-gray-500 text-xs">Avg Time</div>
              </div>
            </div>
            <div className="mb-1 font-medium">Conversion Rate</div>
            <div className="w-full h-2 bg-gray-200 rounded-full mb-2">
              <div
                className="h-2 bg-cyan-600 rounded-full"
                style={{ width: `${clinic.conversion}%` }}
              ></div>
            </div>
            <div className="text-sm text-gray-500">
              Most popular: <span className="font-semibold text-gray-700">{clinic.mostPopular}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ClinicPerformanceOverview; 