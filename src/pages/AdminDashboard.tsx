import React from 'react';
import { AppLayout } from '../components/Layout/AppLayout';

export default function AdminDashboard() {
  return (
    <AppLayout>
      <div className="flex-1 bg-[#f8fafc] p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
        <p className="text-gray-600 mb-8">Overview of users, tokens, and system health.</p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            
          </div>
          <div>
           
          </div>
        </div>
      </div>
    </AppLayout>
  );
} 