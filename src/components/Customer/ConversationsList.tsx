import { useEffect, useState, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.tsx";
import { Card } from "@/components/ui/card.tsx";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api.ts';
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Pencil, Plus, Search, Menu, UserPlus, UserMinus, Calendar } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { toast } from "sonner";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue
} from "@/components/ui/select.tsx";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.tsx";
import { Calendar as CalendarComponent } from "@/components/ui/calendar.tsx";
import { format } from "date-fns";

interface Message {
  id: number;
  message_id: string;
  from_wa_id: string;
  to_wa_id: string;
  type: string;
  body: string;
  timestamp: string;
  customer_id: string;
  status?: 'sent' | 'delivered' | 'read';
}

interface Customer {
  id: string;
  wa_id: string;
  name: string;
  last_message?: {
    body: string;
    timestamp: string;
    status?: 'sent' | 'delivered' | 'read';
  };
  last_message_at?: string; // Direct field from API
  unread_count?: number;
  user_id?: string;
  customer_status?: 'pending' | 'resolved' | 'open';
  // Flow step information
  last_step?: string | null;
  step_reached_at?: string | null;
  step_description?: string | null;
  step_name?: string | null;
  // Business number from optimized API
  business_number?: string | null;
  // Pending reply status from optimized API
  is_pending_reply?: boolean;
}

interface ConversationsListProps {
  onSelectConversation: (customerId: string, customerName: string, waId: string, businessNumber?: string) => void;
  selectedId?: string;
  selectedWaId?: string;
  unreadCounts?: { [waId: string]: number };
  setUnreadCounts?: (updater: (prev: { [waId: string]: number }) => { [waId: string]: number }) => void;
  conversationOrder?: string[];
  filter: string;
  setFilter: (value: string) => void;
  responseFilter: 'all' | 'not_replied' | 'unread';
  setResponseFilter: (value: 'all' | 'not_replied' | 'unread') => void;
  currentUser: any;
}

export function ConversationsList({ onSelectConversation, selectedId, selectedWaId, unreadCounts = {}, setUnreadCounts, conversationOrder = [], filter, setFilter, responseFilter, setResponseFilter, currentUser }: ConversationsListProps) {
  const queryClient = useQueryClient();
  const [wsMessages, setWsMessages] = useState<{[key: string]: Message}>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newWaId, setNewWaId] = useState("");
  const [assignedBusinessNumbers, setAssignedBusinessNumbers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; client: Customer | null }>({ x: 0, y: 0, client: null });
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [assigningClient, setAssigningClient] = useState<Customer | null>(null);
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [clientsWithDateMessages, setClientsWithDateMessages] = useState<{[waId: string]: boolean}>({});
  const [dateFilterLoading, setDateFilterLoading] = useState(false);
  const [pendingAgentWaIds, setPendingAgentWaIds] = useState<Set<string>>(new Set());
  const [pendingFilterLoading, setPendingFilterLoading] = useState(false);
  // Load businessNumbers from localStorage on mount
  const [businessNumbers, setBusinessNumbers] = useState<{[waId: string]: string}>(() => {
    const saved = localStorage.getItem('businessNumbers');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return {};
      }
    }
    return {};
  });
  const [loadingBusinessNumbers, setLoadingBusinessNumbers] = useState(false);
  // Load selectedBusinessNumber from localStorage, default to 'all'
  const [selectedBusinessNumber, setSelectedBusinessNumber] = useState<string>(() => {
    const saved = localStorage.getItem('selectedBusinessNumber');
    return saved || 'all';
  });

  // Persist businessNumbers to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('businessNumbers', JSON.stringify(businessNumbers));
  }, [businessNumbers]);

  // Persist selectedBusinessNumber to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('selectedBusinessNumber', selectedBusinessNumber);
  }, [selectedBusinessNumber]);

  useEffect(() => {
    fetchUsers();
  }, []);

  // Reset unread count when selecting a conversation and sync with API
  useEffect(() => {
    if (selectedWaId) {
      // Update the client's unread count in the cache
      queryClient.setQueryData(['clients'], (oldData: any) => {
        if (!oldData || !oldData.items) return oldData;
        return {
          ...oldData,
          items: oldData.items.map((client: Customer) =>
            client.wa_id === selectedWaId
              ? { ...client, unread_count: 0 }
              : client
          )
        };
      });
      
      // Refetch conversations after a short delay to sync unread counts from backend
      // The backend resets unread counts when get_messages() is called (via ChatWindow)
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['clients'] });
      }, 1000);
    }
  }, [selectedWaId, queryClient]);

  // Build optimized API URL with all filters (including search)
  const buildConversationsUrl = () => {
    const params = new URLSearchParams();
    params.set('skip', '0');
    // Smaller page size so the API responds faster and contacts appear sooner
    params.set('limit', '100');

    // Apply business number filter
    if (selectedBusinessNumber && selectedBusinessNumber !== 'all') {
      params.set('business_number', selectedBusinessNumber);
    }

    // Apply date filter
    if (dateFilter) {
      params.set('date_filter', format(dateFilter, 'yyyy-MM-dd'));
    }

    // Apply pending reply filter
    if (responseFilter === 'not_replied') {
      params.set('pending_reply_only', 'true');
    }

    // Apply unread filter
    if (responseFilter === 'unread') {
      params.set('unread_only', 'true');
    }

    // Apply user assignment filters
    if (filter === 'assigned_to_me' && currentUser?.id) {
      params.set('user_id', currentUser.id);
    } else if (filter === 'non_assigned_users') {
      params.set('unassigned_only', 'true');
    }

    // Apply search across all matching clients (name, wa_id, email)
    if (searchQuery.trim() !== "") {
      params.set('search', searchQuery.trim());
    }

    return `/customer/conversations/by-peer?${params.toString()}`;
  };

  // Fetch clients with their flow steps, last message, and business numbers using the optimized API
  const { data: response, isLoading, error } = useQuery({
    queryKey: [
      'clients',
      selectedBusinessNumber,
      dateFilter?.toISOString(),
      responseFilter,
      filter,
      currentUser?.id,
      searchQuery.trim() || '',
    ],
    queryFn: async () => {
      // Single optimized API call - gets ALL data including business numbers, flow steps, pending status
      const apiResponse = await api.get(buildConversationsUrl());
      const data = apiResponse.data;
      // Normalize business_number from peer_number so grouping and UI keep working
      if (Array.isArray(data?.items)) {
        data.items = data.items.map((item: any) => ({
          ...item,
          business_number: item.business_number || item.peer_number || item.peer || null,
        }));
      }
      return data;
    },
    // Refetch conversations periodically to sync unread counts from backend
    refetchInterval: 30000, // Refetch every 30 seconds to sync unread counts
  });

  // Extract clients from response - already includes all necessary data
  const clients = response?.items || [];

  // Ensure baseClients is always an array and handle undefined case
  const baseClients = Array.isArray(clients) ? clients : [];

  // Listen to WebSocket messages to extract business numbers
  useEffect(() => {
    const chatWs = new WebSocket('wss://whatsapp.olivaclinic.com/ws/channel');
    
    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        // WebSocket messages have: from (customer wa_id), to (business number)
        // When a customer sends a message, 'to' is the business number that received it
        if (data.from && data.to) {
          const customerWaId = String(data.from).trim();
          const businessNumber = String(data.to).trim();
          
          // Store the business number for this customer
          setBusinessNumbers(prev => {
            if (prev[customerWaId] === businessNumber) {
              return prev; // No change
            }
            const updated = { ...prev, [customerWaId]: businessNumber };
            // Persist to localStorage immediately
            localStorage.setItem('businessNumbers', JSON.stringify(updated));
            return updated;
          });
        }
      } catch (error) {
        // Silently handle parse errors
      }
    };
    
    chatWs.onmessage = handleMessage;
    chatWs.onerror = () => {};
    chatWs.onopen = () => {};
    
    return () => {
      chatWs.close();
    };
  }, []);

  // Business number filtering is now handled by the optimized API
  // No need for separate API calls - just reset loading state
  useEffect(() => {
    setLoadingBusinessNumbers(false);
  }, [selectedBusinessNumber]);

  // Helper function to parse and compare dates
  const compareDates = (timestamp: any, selectedDate: Date): boolean => {
    if (!timestamp || !selectedDate) return false;
    try {
      let msgDate: Date;
      
      // Handle different timestamp formats
      if (typeof timestamp === 'string' && /^\d+$/.test(timestamp)) {
        // Unix timestamp in seconds
        msgDate = new Date(parseInt(timestamp) * 1000);
      } else if (typeof timestamp === 'number') {
        // Unix timestamp in milliseconds or seconds
        msgDate = timestamp < 10000000000 ? new Date(timestamp * 1000) : new Date(timestamp);
      } else {
        msgDate = new Date(timestamp);
      }
      
      if (isNaN(msgDate.getTime())) return false;
      
      // Create new Date objects to avoid mutating originals
      const msgDateOnly = new Date(msgDate);
      const selectedDateOnly = new Date(selectedDate);
      
      // Set both dates to start of day (midnight) in local timezone for comparison
      msgDateOnly.setHours(0, 0, 0, 0);
      selectedDateOnly.setHours(0, 0, 0, 0);
      
      // Compare dates (year, month, day only)
      return msgDateOnly.getTime() === selectedDateOnly.getTime();
    } catch (error) {
      console.error('Error comparing dates:', error, timestamp, selectedDate);
      return false;
    }
  };

  // Date filtering is now handled by the optimized API
  // No need for separate API calls - just reset loading state
  useEffect(() => {
    setDateFilterLoading(false);
    setClientsWithDateMessages({});
  }, [dateFilter]);

  // Pending agent reply filtering is now handled by the optimized API
  // No need for separate API calls - just reset loading state
  useEffect(() => {
    setPendingAgentWaIds(new Set());
    setPendingFilterLoading(false);
  }, [responseFilter]);

  // Sync unread counts from API response to local state (but don't override explicit local resets)
  // This ensures that unread counts from the backend Redis cache are reflected in the UI
  useEffect(() => {
    if (Array.isArray(baseClients) && setUnreadCounts) {
      setUnreadCounts((prev) => {
        const updated = { ...prev };
        let hasChanges = false;
        
        baseClients.forEach((client: Customer) => {
          // Only sync from API if we don't have an explicit local count for this client
          // This preserves local resets (when count is explicitly set to 0)
          // If client.wa_id is not in prev, it means we haven't set it locally, so use API value
          if (!(client.wa_id in prev) && typeof client.unread_count === 'number') {
            // Sync the API count (even if 0) if we don't have a local value
            updated[client.wa_id] = client.unread_count;
            hasChanges = true;
          } else if (client.wa_id in prev && typeof client.unread_count === 'number') {
            // If we have a local count but API shows 0 and local is > 0, sync the 0
            // This handles the case where backend reset the count but we haven't updated locally yet
            if (prev[client.wa_id] > 0 && client.unread_count === 0) {
              updated[client.wa_id] = 0;
              hasChanges = true;
            }
          }
        });
        
        if (hasChanges) {
          localStorage.setItem('unreadCounts', JSON.stringify(updated));
          return updated;
        }
        return prev;
      });
    }
  }, [baseClients, setUnreadCounts]);

  // Combine clients with WebSocket messages (if newer) - all other data comes from optimized API
  const clientsWithLatestMessages = (Array.isArray(baseClients) ? baseClients : []).map(client => {
    const wsMessage = wsMessages[client.wa_id];

    // Update businessNumbers state with API data for local caching
    if (client.business_number && !businessNumbers[client.wa_id]) {
      // This will be batched by React
      setBusinessNumbers(prev => {
        if (prev[client.wa_id] !== client.business_number) {
          const updated = { ...prev, [client.wa_id]: client.business_number };
          localStorage.setItem('businessNumbers', JSON.stringify(updated));
          return updated;
        }
        return prev;
      });
    }

    return {
      ...client,
      // Override with WebSocket message if newer
      last_message: wsMessage ? {
        body: wsMessage.body,
        timestamp: wsMessage.timestamp
      } : client.last_message,
      // Flow step info already included from optimized API
      step_name: client.last_step || null,
      step_reached_at: client.step_reached_at || null
    };
  });

  // Most filtering is handled by the optimized API now
  // Only client-side filtering needed: search, assigned_users, and unread
  let filteredClients = clientsWithLatestMessages;

  // assigned_users filter not handled by API (only assigned_to_me and unassigned)
  if (filter === 'assigned_users') {
    filteredClients = filteredClients.filter(c => c.user_id);
  }

  // Helper to get effective unread count (prefer live local counts over API field)
  // If local count is explicitly set (even if 0), use it (handles reset case)
  // Otherwise, use API count if available
  const getEffectiveUnreadCount = (client: Customer): number => {
    // If local count is explicitly set (including 0), use it
    if (client.wa_id in unreadCounts) {
      return unreadCounts[client.wa_id] || 0;
    }
    // Otherwise, use API count if available
    if (typeof client.unread_count === 'number') {
      return client.unread_count;
    }
    return 0;
  };

  // Unread filter is now handled by the API via unread_only parameter
  // No need for client-side filtering when API handles it
  // Keep this as a fallback for edge cases
  if (responseFilter === 'unread') {
    // API should handle this, but filter client-side as well to ensure consistency
    filteredClients = filteredClients.filter(c => getEffectiveUnreadCount(c) > 0);
  }

  // Filter clients based on searchQuery (by name, wa_id, or flow step, case-insensitive)
  if (searchQuery.trim() !== "") {
    const q = searchQuery.trim().toLowerCase();
    filteredClients = filteredClients.filter(c =>
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.wa_id && c.wa_id.toLowerCase().includes(q)) ||
      (c.last_step && c.last_step.toLowerCase().includes(q))
    );
  }

  // Helper function to normalize phone numbers (extract last 10 digits)
  const normalizePhoneNumber = (num: string): string => {
    if (!num) return '';
    const digits = num.replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
  };

  // Helper function to get business number group info
  const getBusinessNumberInfo = (businessNumber: string): { group: string; color: string; label: string } => {
    if (!businessNumber || businessNumber === 'unknown') {
      // When showing all numbers, show "All" instead of "Unknown Number"
      if (selectedBusinessNumber === 'all') {
        return { group: 'unknown', color: 'gray', label: 'All' };
      }
      return { group: 'unknown', color: 'gray', label: 'Unknown Number' };
    }
    
    // Map business numbers to labels - use last 10 digits as keys for matching
    const numberMap: { [key: string]: { color: string; label: string; fullKey: string } } = {
      '7729992376': { color: 'blue', label: '📱 7729992376 (Meta)', fullKey: '917729992376' },
      '7617613030': { color: 'green', label: '📱 7617613030 (Business Listing)', fullKey: '917617613030' },
      '8297882978': { color: 'orange', label: '📱 8297882978 (Business Listing)', fullKey: '918297882978' },
    };
    
    // Normalize the business number to last 10 digits
    const normalized = normalizePhoneNumber(businessNumber);
    
    // Try matching by normalized last 10 digits
    if (numberMap[normalized]) {
      return { group: numberMap[normalized].fullKey, color: numberMap[normalized].color, label: numberMap[normalized].label };
    }
    
    // Default for unknown numbers
    return { group: businessNumber, color: 'gray', label: `📱 ${normalized || businessNumber}` };
  };

  // Group clients by business number - use API response first, then localStorage fallback
  const groupClientsByBusinessNumber = (clients: Customer[]) => {
    const groups: { [key: string]: Customer[] } = {};
    clients.forEach(client => {
      // Use business_number from API response first, then localStorage fallback
      const businessNumber = client.business_number || businessNumbers[client.wa_id] || 'unknown';
      const { group } = getBusinessNumberInfo(businessNumber);

      if (!groups[group]) {
        groups[group] = [];
      }
      groups[group].push(client);
    });
    return groups;
  };

  // Sort clients: first by conversationOrder, then by last message timestamp
  let sortedClients = filteredClients || [];
  if (conversationOrder.length > 0) {
    sortedClients = [
      ...conversationOrder
        .map(waId => sortedClients.find(client => client.wa_id === waId))
        .filter(Boolean),
      ...sortedClients.filter(client => !conversationOrder.includes(client.wa_id)),
    ];
  } else {
    sortedClients = sortedClients.sort((a, b) => {
      const timeA = a.last_message?.timestamp ? new Date(a.last_message.timestamp).getTime() : 0;
      const timeB = b.last_message?.timestamp ? new Date(b.last_message.timestamp).getTime() : 0;
      return timeB - timeA;
    });
  }

  // Group sorted clients by business number
  const groupedClients = groupClientsByBusinessNumber(sortedClients);
  
  // Define group order (priority order) - your business numbers
  const groupOrder = ['917729992376', '917617613030', '918297882978', 'unknown'];
  
  // Sort each group by last message timestamp
  Object.keys(groupedClients).forEach(group => {
    groupedClients[group].sort((a, b) => {
      const timeA = a.last_message?.timestamp ? new Date(a.last_message.timestamp).getTime() : 0;
      const timeB = b.last_message?.timestamp ? new Date(b.last_message.timestamp).getTime() : 0;
      return timeB - timeA;
    });
  });

  // Fetch users for assignment
  const fetchUsers = async () => {
    const res = await api.get('/user/?skip=0&limit=100');
    const data = res.data;
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    setUsers(list);
  };

  // Context menu handlers
  const handleContextMenu = (e, client) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, client });
  };
  const handleCloseContextMenu = () => setContextMenu({ x: 0, y: 0, client: null });

  // Assign modal handlers
  const handleAssign = () => {
    setAssigningClient(contextMenu.client);
    setAssignModalOpen(true);
    fetchUsers();
    handleCloseContextMenu();
  };
  const handleUnassign = async () => {
    if (contextMenu.client) {
      try {
        await api.post(`/customer/${contextMenu.client.id}`, { user_id: null });
        // Update local cache
        queryClient.setQueryData(['clients'], (oldData: any) => {
          if (!oldData || !Array.isArray(oldData?.items)) return oldData;
          return {
            ...oldData,
            items: oldData.items.map((client: Customer) =>
              client.id === contextMenu.client.id ? { ...client, user_id: undefined } : client
            )
          };
        });
        handleCloseContextMenu();
      } catch (err) {
        toast.error('Failed to unassign user');
      }
    } else {
      handleCloseContextMenu();
    }
  };
  const handleUserSelect = async (userId) => {
    if (assigningClient) {
      try {
        await api.post(`/customer/${assigningClient.id}`, { user_id: userId });
        // Update local cache
        queryClient.setQueryData(['clients'], (oldData: any) => {
          if (!oldData || !Array.isArray(oldData?.items)) return oldData;
          return {
            ...oldData,
            items: oldData.items.map((client: Customer) =>
              client.id === assigningClient.id ? { ...client, user_id: userId } : client
            )
          };
        });
        setAssignModalOpen(false);
        setAssigningClient(null);
      } catch (err) {
        // Show error toast
        toast.error('Failed to assign user');
      }
    }
  };

  // Business WhatsApp numbers (last 10 digits) - these should not be used as customer numbers
  const BUSINESS_NUMBERS = [
    "8297882978",  // +91 82978 82978
    "7617613030",  // +91 76176 13030
    "7729992376",  // Lead appointment number
  ];

  // Business numbers for assignment dropdown
  const BUSINESS_NUMBERS_FOR_ASSIGNMENT = [
    { value: "917297882978", label: "+91 82978 82978" },
    { value: "917617613030", label: "+91 76176 13030" },
    { value: "917729992376", label: "+91 77299 92376" },
  ];

  const isBusinessNumber = (waId: string): boolean => {
    // Extract last 10 digits from wa_id
    const digits = waId.replace(/\D/g, "");
    const last10 = digits.slice(-10);
    return BUSINESS_NUMBERS.includes(last10);
  };

  const handleCreateClient = async () => {
    if (!newName.trim() || !newWaId.trim()) {
      toast.error("Please enter both name and WhatsApp Number");
      return;
    }
    
    // Validate that it's not a business number
    if (isBusinessNumber(newWaId)) {
      toast.error("This is a business WhatsApp number. Please enter the customer's WhatsApp number instead.");
      return;
    }
    
    setLoading(true);
    try {
      const payload: any = { wa_id: newWaId, name: newName };
      if (assignedBusinessNumbers.length > 0) {
        payload.assigned_business_numbers = assignedBusinessNumbers;
      }
      await api.post("/customer/", payload);
      toast.success("Client created successfully");
      setOpen(false);
      setNewName("");
      setNewWaId("");
      setAssignedBusinessNumbers([]);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || "Failed to create client");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full" onClick={handleCloseContextMenu}>
      {/* Main Container */}
      <div className="w-full bg-white flex flex-col h-full max-w-none">
        {/* Header with gradient */}
        <div className="bg-gradient-to-r from-teal-600 via-teal-500 to-cyan-500 p-4 shadow-md">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight">Conversations</h3>
              <p className="text-xs text-teal-100 mt-0.5">
                {isLoading ? 'Loading...' : `${response?.total || baseClients.length || 0} clients`}
              </p>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1 bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm">
                  <Plus className="w-4 h-4" /> New
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Client</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Name"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    disabled={loading}
                  />
                  <Input
                    placeholder="WhatsApp Number"
                    value={newWaId}
                    onChange={e => setNewWaId(e.target.value)}
                    disabled={loading}
                  />
                  <p className="text-xs text-gray-500">
                    Enter the customer's WhatsApp number (not the business number)
                  </p>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Assign Business Numbers (Optional)</label>
                    <div className="space-y-2 border rounded-md p-3 max-h-48 overflow-y-auto">
                      {BUSINESS_NUMBERS_FOR_ASSIGNMENT.map((num) => (
                        <label key={num.value} className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={assignedBusinessNumbers.includes(num.value)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setAssignedBusinessNumbers([...assignedBusinessNumbers, num.value]);
                              } else {
                                setAssignedBusinessNumbers(assignedBusinessNumbers.filter(n => n !== num.value));
                              }
                            }}
                            disabled={loading}
                            className="rounded"
                          />
                          <span className="text-sm">{num.label}</span>
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500">
                      Select one or more business numbers to assign to this client (up to 3)
                    </p>
                  </div>
                  <Button 
                    onClick={handleCreateClient} 
                    disabled={loading} 
                    className="w-full bg-[#00b2bb] hover:bg-[#0099a3] text-white"
                  >
                    {loading ? "Creating..." : "Create Client"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          {/* Search bar in header */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-teal-200" />
            <Input
              placeholder="Search clients..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 bg-white/10 border-white/20 text-white placeholder:text-teal-200 focus:bg-white/20 focus:border-white/40"
            />
          </div>
        </div>

        {/* Filters section */}
        <div className="p-3 bg-white border-b border-gray-100 space-y-2">
          <div className="flex gap-2">
            <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-auto justify-start text-left font-normal" disabled={dateFilterLoading}>
                    <Calendar className="mr-2 h-4 w-4" />
                    {dateFilterLoading ? (
                      <span>Loading...</span>
                    ) : dateFilter ? (
                      format(dateFilter, "LLL dd, y")
                    ) : (
                      <span>Date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    initialFocus
                    mode="single"
                    selected={dateFilter}
                    onSelect={(date) => {
                      setDateFilter(date);
                    }}
                    className="scale-90 origin-top-left"
                    classNames={{
                      months: "space-y-1",
                      month: "space-y-1",
                      caption: "flex justify-center pt-1 relative items-center",
                      caption_label: "text-xs font-medium",
                      nav: "space-x-1 flex items-center",
                      nav_button: "h-6 w-6",
                      table: "w-full border-collapse space-y-1",
                      head_row: "flex",
                      head_cell: "text-muted-foreground rounded-md w-7 font-normal text-[10px]",
                      row: "flex w-full mt-1",
                      cell: "h-7 w-7 text-center text-xs p-0 relative",
                      day: "h-7 w-7 p-0 font-normal text-xs",
                    }}
                  />
                  {dateFilter && (
                    <div className="p-3 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => setDateFilter(undefined)}
                      >
                        Clear Filter
                      </Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
              <Select
                value={selectedBusinessNumber}
                onValueChange={(value) => {
                  setSelectedBusinessNumber(value);
                  if (value === 'all') {
                    setLoadingBusinessNumbers(false);
                  }
                }}
              >
                <SelectTrigger className="flex-1 text-sm h-9 bg-white border-gray-200 text-gray-700 font-medium">
                  <SelectValue placeholder="Business #" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-sm">All Numbers</SelectItem>
                  <SelectItem value="917729992376" className="text-sm">7729992376</SelectItem>
                  <SelectItem value="917617613030" className="text-sm">7617613030</SelectItem>
                  <SelectItem value="918297882978" className="text-sm">8297882978</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="flex-1 text-sm h-9 bg-white border-gray-200 text-gray-700 font-medium">
                  <SelectValue placeholder="Assignment" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-sm">All Clients</SelectItem>
                  <SelectItem value="assigned_to_me" className="text-sm">Assigned to Me</SelectItem>
                  <SelectItem value="assigned_users" className="text-sm">Assigned</SelectItem>
                  <SelectItem value="non_assigned_users" className="text-sm">Unassigned</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={responseFilter}
                onValueChange={(value: 'all' | 'not_replied' | 'unread') => setResponseFilter(value)}
              >
                <SelectTrigger className="flex-1 text-sm h-9 bg-white border-gray-200 text-gray-700 font-medium">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-sm">All Status</SelectItem>
                  <SelectItem value="not_replied" className="text-sm">Not Replied</SelectItem>
                  <SelectItem value="unread" className="text-sm">Unread</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        
        <div className="flex-1 overflow-y-auto bg-gray-50/50">
          {isLoading ? (
            // Loading skeletons
            <div className="p-2 space-y-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="bg-white rounded-xl p-3 mx-2">
                  <div className="flex items-start gap-3">
                    <Skeleton className="w-11 h-11 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-[140px]" />
                      <Skeleton className="h-3 w-[100px]" />
                      <Skeleton className="h-3 w-[180px]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="p-6 text-center">
              <div className="bg-red-50 rounded-xl p-4 mx-2">
                <p className="text-red-600 font-medium">Failed to load clients</p>
                <p className="text-red-400 text-sm mt-1">{error instanceof Error ? error.message : String(error)}</p>
              </div>
            </div>
          ) : (sortedClients.length === 0 ? (
            <div className="p-6 text-center">
              <div className="bg-white rounded-xl p-6 mx-2 shadow-sm">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-600 font-medium">No clients found</p>
                {dateFilter && (
                  <div className="mt-3">
                    <p className="text-gray-400 text-sm">No conversations for {format(dateFilter, "LLL dd, y")}</p>
                    <Button
                      variant="link"
                      className="text-teal-600 p-0 mt-1 h-auto text-sm"
                      onClick={() => setDateFilter(undefined)}
                    >
                      Clear date filter
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : (loadingBusinessNumbers && selectedBusinessNumber !== 'all') || dateFilterLoading || pendingFilterLoading ? (
            <div className="p-6 text-center">
              <div className="animate-pulse flex flex-col items-center">
                <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                <p className="text-gray-500 text-sm">Loading conversations...</p>
              </div>
            </div>
          ) : (
            // Render grouped chats with section headers by business number
            // First show groups in order, then any other groups
            [
              ...groupOrder.filter(group => groupedClients[group] && groupedClients[group].length > 0),
              ...Object.keys(groupedClients).filter(group => !groupOrder.includes(group) && groupedClients[group].length > 0)
            ]
              .map((group) => {
                const firstClient = groupedClients[group][0];
                const businessNumber = businessNumbers[firstClient?.wa_id] || 'unknown';
                const groupInfo = getBusinessNumberInfo(businessNumber);
                const colorClasses: { [key: string]: string } = {
                  orange: 'border-l-orange-500 bg-orange-50/30',
                  blue: 'border-l-blue-500 bg-blue-50/30',
                  red: 'border-l-red-500 bg-red-50/30',
                  green: 'border-l-green-500 bg-green-50/30',
                  yellow: 'border-l-yellow-500 bg-yellow-50/30',
                  gray: 'border-l-gray-500 bg-gray-50/30',
                };
                const borderColor = colorClasses[groupInfo.color] || colorClasses.gray;
                
                return (
                  <div key={group} className="mb-4">
                    {/* Section Header */}
                    <div className="px-4 py-2 bg-gradient-to-r from-gray-100 to-gray-50 border-b border-gray-200 sticky top-0 z-10">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          {groupInfo.label}
                        </h3>
                        <Badge variant="secondary" className="text-[10px] bg-teal-100 text-teal-700 font-medium">
                          {
                            // If a specific business number is selected, use API total (fast count)
                            selectedBusinessNumber !== 'all'
                              ? (response?.total ?? groupedClients[group].length)
                              : groupedClients[group].length
                          }
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Grouped Chats */}
                    {groupedClients[group].map((client) => {
                      const clientBusinessNumber = client.business_number || businessNumbers[client.wa_id] || 'unknown';
                      const clientGroupInfo = getBusinessNumberInfo(clientBusinessNumber);
                      const clientColorClasses: { [key: string]: string } = {
                        orange: 'border-l-orange-400',
                        blue: 'border-l-blue-400',
                        red: 'border-l-red-400',
                        green: 'border-l-green-400',
                        yellow: 'border-l-yellow-400',
                        gray: 'border-l-gray-400',
                      };
                      const clientBorder = clientColorClasses[clientGroupInfo.color] || clientColorClasses.gray;
                      
                      return (
                        <div
                          key={`${client.id}-${client.business_number || client.peer_number || 'unknown'}`}
                          className={`relative mx-2 my-1.5 p-3 rounded-xl transition-all duration-200 cursor-pointer border-l-4 ${clientBorder} ${
                            selectedId === client.id
                              ? 'bg-gradient-to-r from-teal-50 to-cyan-50 shadow-md ring-1 ring-teal-300'
                              : 'bg-white hover:bg-gray-50 hover:shadow-sm'
                          }`}
                          onClick={() => {
                            const businessNumber = client.business_number || businessNumbers[client.wa_id];
                            onSelectConversation(client.id, client.name, client.wa_id, businessNumber);
                          }}
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative">
                              <Avatar className="w-11 h-11 ring-2 ring-white shadow-sm">
                                <AvatarFallback className="bg-gradient-to-br from-teal-400 to-cyan-500 text-white font-semibold text-sm">
                                  {client.name ? client.name.split(' ').map(n => n[0]).join('').substring(0, 2) : '?'}
                                </AvatarFallback>
                              </Avatar>
                              {(() => {
                                const effectiveUnread = getEffectiveUnreadCount(client);
                                return effectiveUnread > 0 && client.wa_id !== selectedWaId && (
                                  <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center rounded-full bg-green-500 text-white text-[10px] font-bold shadow-sm ring-2 ring-white">
                                    {effectiveUnread > 9 ? '9+' : effectiveUnread}
                                  </span>
                                );
                              })()}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start gap-2">
                                <div className="flex-1 min-w-0">
                                  <h4 className="text-sm font-semibold text-gray-800 truncate">
                                    {client.name || client.wa_id || 'Unknown'}
                                  </h4>
                                  <p className="text-[11px] text-gray-400 font-medium">
                                    {client.wa_id}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                  {client.user_id && users.length > 0 && (() => {
                                    const assignedUser = users.find(u => u.id === client.user_id);
                                    if (!assignedUser) return null;
                                    const initial = assignedUser.first_name ? assignedUser.first_name[0].toUpperCase() : '?';
                                    return (
                                      <span className="w-6 h-6 flex items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 text-white text-[10px] font-bold shadow-sm">
                                        {initial}
                                      </span>
                                    );
                                  })()}
                                </div>
                              </div>
                              {/* Flow Step Display */}
                              {client.last_step && (
                                <div className="flex items-center gap-1.5 mt-1.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-medium">
                                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                                    {client.last_step}
                                  </span>
                                </div>
                              )}
                              {/* Last Message Preview */}
                              {client.last_message?.body && (
                                <p className="text-xs text-gray-500 mt-1.5 truncate leading-relaxed">
                                  {client.last_message.body}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })
          ))}
          {/* Assign Modal */}
          {assignModalOpen && (
            <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
              <DialogContent className="max-w-xs p-4">
                <div className="text-sm font-semibold mb-2">Assign Client</div>
                <div className="space-y-1">
                  {users.length === 0 ? (
                    <div className="text-gray-400 text-xs">Loading users...</div>
                  ) : (
                    users.map(user => (
                      <button
                        key={user.id}
                        className="w-full text-left px-2 py-1 rounded hover:bg-[#e6fafd] text-sm"
                        onClick={() => handleUserSelect(user.id)}
                      >
                        {user.first_name} {user.last_name}
                      </button>
                    ))
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
    </div>
  );
}

