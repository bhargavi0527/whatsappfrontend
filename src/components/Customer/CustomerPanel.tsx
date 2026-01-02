import React, { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Avatar } from '../ui/avatar';
import { Badge } from '../ui/badge';
import { X, Phone, Tag, Mail, MapPin, Calendar, Clock, User, Loader2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from '../ui/use-toast';
import { api } from '@/lib/api';

interface Center {
  center_id: string;
  center_name: string;
}

interface CustomerProfile {
  id: string;
  wa_id: string;
  name?: string;
  phone_1?: string;
  phone_2?: string;
  email?: string;
  address?: string;
  customer_status?: string;
  last_message_at?: string;
  user_id?: string;
}

interface CustomerPanelProps {
  customerName: string;
  phone: string;
  orderCount: number | null;
  ordersLoading: boolean;
  onClose: () => void;
  centerId: string | null;
  onCenterChange?: (centerId: string) => void;
  customerId: string;
}

async function fetchCenters() {
  const res = await fetch('https://whatsapp.olivaclinic.com/zenoti/center-names', {
    headers: { accept: 'application/json' },
  });
  if (!res.ok) throw new Error('Failed to fetch centers');
  return res.json();
}

export function CustomerPanel({ customerName, phone, orderCount, ordersLoading, onClose, centerId, onCenterChange, customerId }: CustomerPanelProps) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['centers'],
    queryFn: fetchCenters,
  });

  // Fetch full customer profile
  const { data: customerProfile, isLoading: profileLoading } = useQuery<CustomerProfile>({
    queryKey: ['customer-profile', customerId],
    queryFn: async () => {
      const res = await api.get(`/customer/${customerId}`);
      return res.data;
    },
    enabled: !!customerId,
  });

  const [selectedCenter, setSelectedCenter] = useState(centerId ?? "none");
  const [isUpdating, setIsUpdating] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [statusUpdating, setStatusUpdating] = useState(false);
  const queryClient = useQueryClient();

  // Keep selectedCenter in sync with centerId prop
  React.useEffect(() => {
    setSelectedCenter(centerId ?? "none");
  }, [centerId]);

  // Sync status when profile loads
  React.useEffect(() => {
    if (customerProfile?.customer_status) {
      setStatus(customerProfile.customer_status);
    }
  }, [customerProfile]);

  const handleCenterChange = async (value: string) => {
    setSelectedCenter(value);
    if (value === "none") {
      if (onCenterChange) onCenterChange("");
      return;
    }
    setIsUpdating(true);
    try {
      await api.post(`/customer/${customerId}/center`, { center_id: value });
      if (onCenterChange) onCenterChange(value);
      toast({ title: 'Success', description: 'Center updated successfully' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to update center', variant: 'destructive' });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleStatusChange = async (value: string) => {
    setStatusUpdating(true);
    try {
      await api.patch(`/customer/customers/${customerId}/status`, { status: value });
      setStatus(value);
      // Update the status in the clients cache
      queryClient.setQueryData(['clients'], (oldData: any) => {
        if (!oldData) return oldData;
        return oldData.map((client: any) =>
          client.id === customerId ? { ...client, customer_status: value } : client
        );
      });
      toast({ title: 'Success', description: 'Status updated successfully' });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to update status', variant: 'destructive' });
    } finally {
      setStatusUpdating(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
        <h2 className="text-lg font-semibold text-gray-900">Client Details</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* Customer Info */}
      <div className="flex-1 overflow-y-auto p-4 min-h-0">
        <div className="space-y-6">
          {/* Profile Section */}
          <div className="flex flex-col items-center text-center">
            <Avatar className="h-24 w-24 mb-3">
              <div className="flex items-center justify-center h-full w-full bg-green-100 text-green-800 text-2xl">
                {customerName[0]}
              </div>
            </Avatar>
            <h3 className="text-lg font-semibold text-gray-900">{customerName}</h3>
            <Badge variant="default" className="mt-1">Active Customer</Badge>
          </div>

          {/* Contact Information */}
          <Card className="p-4">
            <h4 className="font-medium text-gray-900 mb-3">Contact Information</h4>
            <div className="space-y-3">
              <div className="flex items-center text-gray-600">
                <Phone className="h-4 w-4 mr-2" />
                <span>{phone}</span>
              </div>
            </div>
          </Card>

          {/* Customer History */}
          <Card className="p-4">
            <h4 className="font-medium text-gray-900 mb-3">Customer History</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center text-gray-600">
                  <Tag className="h-4 w-4 mr-2" />
                  <span>Total Orders</span>
                </div>
                <span className="text-gray-500">
                  {ordersLoading ? 'Loading...' : orderCount !== null ? orderCount : '-'}
                </span>
              </div>
            </div>
          </Card>
          
        </div>
      </div>
      {/* Center Select */}
      <div className="p-4 border-t flex-shrink-0">
        <label className="block text-sm font-medium text-gray-700 mb-2">Center</label>
        <Select value={selectedCenter} onValueChange={handleCenterChange} disabled={isUpdating}>
          <SelectTrigger>
            <SelectValue placeholder={isLoading ? 'Loading centers...' : error ? 'Failed to load centers' : isUpdating ? 'Updating...' : 'Select center'} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none" disabled={isLoading || isUpdating}>
              {isLoading ? 'Loading...' : error ? 'Failed to load' : 'No center selected'}
            </SelectItem>
            {data?.centers?.map((center: Center) => (
              <SelectItem key={center.center_id} value={center.center_id}>
                {center.center_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
