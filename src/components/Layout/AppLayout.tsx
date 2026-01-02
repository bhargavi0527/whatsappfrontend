// AppLayout.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { LogOut, Settings, User, Mail, Phone, UserPlus, Zap, BarChart3, FileText, Menu, X, GitBranch, Building, Shield, ChevronDown } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { EditUserDialog } from '@/components/Users/EditUserDialog';
import { CreateUserDialog } from '@/components/Users/CreateUserDialog';
import { api, flowsApi } from '@/lib/api';
import { NotificationCenter } from '@/components/Notifications/NotificationCenter';
import { useNotifications } from '@/hooks/useNotifications';

interface NavItemProps {
  href: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  isActive?: boolean;
  sidebarOpen: boolean;
  badge?: React.ReactNode;
}

function NavItem({ href, children, icon, isActive, sidebarOpen, badge }: NavItemProps) {
  return (
      <Link
          to={href}
          className={cn(
              "group relative flex items-center rounded-lg px-2 sm:px-3 py-2 transition-all duration-200",
              "hover:bg-[#f1f5f9] hover:text-[#00b2bb]",
              isActive && "bg-[#e6fafd] text-[#00b2bb] font-medium border-l-4 border-[#00b2bb]",
              "text-sm sm:text-base"
          )}
      >
        <div className="text-gray-500 group-hover:scale-110 transition-transform duration-200 flex-shrink-0">
          {icon}
        </div>
        {sidebarOpen && (
          <span className="ml-2 sm:ml-3 truncate flex items-center justify-between gap-2 w-full">
            <span className="truncate">{children}</span>
            {badge}
          </span>
        )}
        {!sidebarOpen && (
          <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-sm rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 hidden md:block">
            {children}
          </div>
        )}
      </Link>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  // Check user roles
  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role_obj?.name === 'SUPER_ADMIN';
  const isOrgAdmin = user?.role === 'ORG_ADMIN' || user?.role_obj?.name === 'ORG_ADMIN';
  const showMasters = isSuperAdmin || isOrgAdmin;

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isProfileDetailsOpen, setIsProfileDetailsOpen] = useState(false);
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [mastersSectionOpen, setMastersSectionOpen] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    // On mobile, start with sidebar closed; on desktop, start open
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return true;
  });
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth < 768;
    }
    return false;
  });
  const [flowSummary, setFlowSummary] = useState({ total: 0, enabled: 0 });
  const [customerNames, setCustomerNames] = useState<{ [waId: string]: string }>({});

  // Global notifications (visible on all pages)
  const {
    notifications,
    addNotification,
    dismissNotification,
    clearAll,
    requestPermission,
  } = useNotifications();

  // Cache for customer names to avoid repeated lookups
  const customerNamesRef = useRef(customerNames);
  useEffect(() => {
    customerNamesRef.current = customerNames;
  }, [customerNames]);

  // Ask for notification permission after first notification
  useEffect(() => {
    if (notifications.length > 0 && 'Notification' in window && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      requestPermission();
    }
  }, [notifications.length, requestPermission]);

  // Global WebSocket to show notifications for new messages on any page
  useEffect(() => {
    const chatWs = new WebSocket('wss://whatsapp.olivaclinic.com/ws/channel');

    const handleMessage = async (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        
        // WhatsApp-like behavior: Only notify for INCOMING customer messages
        // Skip ALL outgoing messages (agent replies)
        
        // Business numbers (agent/business WhatsApp numbers) - last 10 digits
        const businessNumbers = ['7729992376', '7617613030', '8297882978'];
        
        // Extract last 10 digits from phone numbers
        const extractLast10 = (num: string) => {
          const digits = num.replace(/\D/g, '');
          return digits.length >= 10 ? digits.slice(-10) : digits;
        };
        
        const fromNumber = data.from ? String(data.from).trim() : '';
        const toNumber = data.to ? String(data.to).trim() : '';
        
        if (!fromNumber || !toNumber) return;
        
        const fromLast10 = extractLast10(fromNumber);
        const toLast10 = extractLast10(toNumber);
        
        // CRITICAL: If message is FROM a business number, it's an outgoing agent message - SKIP
        if (fromLast10 && businessNumbers.includes(fromLast10)) {
          return; // Outgoing message from agent - no notification
        }
        
        // Check sender_type as additional validation
        const senderType = (data.sender_type || data.senderType || '').toString().toLowerCase().trim();
        if (senderType === 'agent') {
          return; // Explicitly marked as agent message - skip
        }
        
        // Only proceed if message is FROM customer TO business number (incoming customer message)
        // Message must be TO a business number (our business) to be an incoming customer message
        if (!toLast10 || !businessNumbers.includes(toLast10)) {
          return; // Not an incoming message to our business - skip
        }
        
        // Determine customer wa_id (the sender of the message - should be customer)
        const incomingWaId = fromNumber; // Customer is the sender (from field)
        
        if (!incomingWaId) return;
        
        // Final safety check: incomingWaId should NOT be a business number
        const incomingLast10 = extractLast10(incomingWaId);
        if (incomingLast10 && businessNumbers.includes(incomingLast10)) {
          return; // Safety check failed - skip
        }

        // Derive message body
        const messageBody = data.body || data.message?.body || data.message || 'New message';

        // Try to get cached name
        let customerName = customerNamesRef.current[incomingWaId];

        // Fetch from API if not cached
        if (!customerName) {
          try {
            const res = await api.get(`/customer/conversations/by-peer?search=${incomingWaId}&limit=1`);
            const clients = res.data?.items || [];
            if (clients.length > 0) {
              customerName = clients[0].name || clients[0].wa_id;
              setCustomerNames(prev => ({ ...prev, [incomingWaId]: customerName as string }));
            } else {
              customerName = incomingWaId;
            }
          } catch {
            customerName = incomingWaId;
          }
        }

        // Create notification
        await addNotification({
          title: customerName || incomingWaId,
          message: typeof messageBody === 'string'
            ? (messageBody.length > 100 ? messageBody.substring(0, 100) + '...' : messageBody)
            : 'New message',
          waId: incomingWaId,
          customerName: customerName || incomingWaId,
          type: 'message',
        });
      } catch (error) {
        console.error('Global Chat WebSocket error:', error);
      }
    };

    chatWs.onmessage = handleMessage;
    chatWs.onerror = (error) => {
      console.error('Global Chat WebSocket connection error:', error);
    };
    chatWs.onopen = () => {
      console.log('Global Chat WebSocket connection established (layout)');
    };

    return () => {
      chatWs.close();
    };
  }, [addNotification]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      // On desktop, ensure sidebar is visible; on mobile, keep it closed
      if (!mobile && !sidebarOpen) {
        setSidebarOpen(true);
      } else if (mobile && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [sidebarOpen]);

  useEffect(() => {
    if (typeof window === 'undefined' || user?.role === 'AGENT' || location.pathname !== '/flows') {
      return;
    }
    let isMounted = true;
    const fetchFlowSummary = async () => {
      try {
        const response = await flowsApi.listRoutes();
        if (!isMounted) return;
        setFlowSummary({
          total: response.counts?.total ?? response.data?.length ?? 0,
          enabled: response.counts?.enabled ?? 0,
        });
      } catch (error) {
        console.warn('Failed to load flow summary', error);
      }
    };
    fetchFlowSummary();
    const interval = window.setInterval(fetchFlowSummary, 60000);
    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, [user?.role, location.pathname]);

  const fetchUserProfile = async () => {
    try {
      await api.get('/user/me/');
      window.location.reload();
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const handleCreateUserSuccess = () => {
    window.location.reload();
  };

  const handleNotificationClick = (waId: string) => {
    // Navigate to conversations page and open the relevant client
    api.get(`/customer/conversations/by-peer?search=${waId}&limit=1`)
      .then((res) => {
        const clients = res.data?.items || [];
        if (clients.length > 0) {
          const client = clients[0];
          navigate(`/conversations?client=${client.id}`);
        } else {
          navigate('/conversations');
        }
      })
      .catch((err) => {
        console.error('Error resolving notification click:', err);
        navigate('/conversations');
      });
  };

  return (
      <div className="flex h-screen bg-[#f8fafc] relative">
        {/* Mobile Overlay */}
        {isMobile && sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Mobile Menu Button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className={cn(
            "fixed top-4 left-4 z-50 p-2 rounded-lg bg-white border border-gray-200 shadow-md md:hidden",
            "hover:bg-gray-50 transition-colors"
          )}
          aria-label="Toggle sidebar"
        >
          {sidebarOpen ? (
            <X className="w-5 h-5 text-gray-700" />
          ) : (
            <Menu className="w-5 h-5 text-gray-700" />
          )}
        </button>

        {/* Sidebar */}
        <div className={cn(
          "transition-all duration-300 bg-white border-r border-gray-100 shadow-sm",
          "fixed md:relative inset-y-0 left-0 z-40 md:z-auto",
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          sidebarOpen ? "w-64 md:w-52" : "w-64 md:w-16"
        )}>
          <div className="flex flex-col h-full">
            {/* Top section */}
            <div className="flex items-center justify-between px-3 sm:px-4 py-2 border-b">
              {sidebarOpen && (
                <Link to="/dashboard" className="flex items-center gap-0">
                  <img src="/logo.png" alt="Logo" className="h-28 object-contain" />
                </Link>
              )}
              {!sidebarOpen && (
                <div className="w-full flex justify-center">
                  <Link to="/dashboard">
                    <div className="w-8 h-8 bg-[#00b2bb] rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold text-sm">O</span>
                    </div>
                  </Link>
                </div>
              )}
              {/* Mobile close button */}
              {isMobile && sidebarOpen && (
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="md:hidden p-1 rounded hover:bg-gray-100"
                  aria-label="Close sidebar"
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto px-2 py-2">
              {/* Dashboard - Hidden for Agents only */}
              {user?.role !== 'AGENT' && (
                <NavItem href="/dashboard" icon={<svg className="h-5 w-5" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>} isActive={location.pathname === '/dashboard'} sidebarOpen={sidebarOpen}>Dashboard</NavItem>
              )}
              
              {/* Conversations - Visible to all (Super Admin, Org Admin, Agent) */}
              <NavItem href="/conversations" icon={<svg className="h-5 w-5" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>} isActive={location.pathname === '/conversations'} sidebarOpen={sidebarOpen}>Conversations</NavItem>
              
              {/* Campaigns, Customers, Templates, etc. - Hidden for Agents only */}
              {user?.role !== 'AGENT' && (
                <>
                  <NavItem href="/clients" icon={<svg className="h-5 w-5" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M16 3v4M8 3v4"/></svg>} isActive={location.pathname === '/clients'} sidebarOpen={sidebarOpen}>Campaigns</NavItem>
                  <NavItem href="/customerdetails" icon={<svg className="h-5 w-5" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none"><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M12 10m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M6.168 18.849a4 4 0 0 1 3.832 -2.849h4a4 4 0 0 1 3.834 2.855"/></svg>} isActive={location.pathname === '/customerdetails'} sidebarOpen={sidebarOpen}>Customers</NavItem>
                  <NavItem href="/templates" icon={<UserPlus className="h-5 w-5" />} isActive={location.pathname === '/templates/create'} sidebarOpen={sidebarOpen}>Templates</NavItem>
                  <NavItem href="/automations" icon={<Zap className="h-5 w-5" />} isActive={location.pathname === '/automation'} sidebarOpen={sidebarOpen}>Automations</NavItem>
                  <NavItem href="/analytics" icon={<BarChart3 className="h-5 w-5" />} isActive={location.pathname === '/analytics'} sidebarOpen={sidebarOpen}>Analytics</NavItem>
                  <NavItem href="/settings" icon={<Settings className="h-5 w-5" />} isActive={location.pathname === '/settings'} sidebarOpen={sidebarOpen}>Settings</NavItem>
                  <NavItem
                    href="/flows"
                    icon={<GitBranch className="h-5 w-5" />}
                    isActive={location.pathname === '/flows'}
                    sidebarOpen={sidebarOpen}
                    badge={
                      flowSummary.total > 0 ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#e6fafd] text-[#00b2bb]">
                          {flowSummary.total}
                        </span>
                      ) : undefined
                    }
                  >
                    Flows
                  </NavItem>
                </>
              )}
              
              {/* Logs - Visible to all (Super Admin, Org Admin, Agent) */}
              <NavItem href="/logs" icon={<FileText className="h-5 w-5" />} isActive={location.pathname === '/logs'} sidebarOpen={sidebarOpen}>Logs</NavItem>

              {/* MASTERS Section - Only visible to Super Admin and Org Admin */}
              {showMasters && (
                <>
                  <div className="border-t border-gray-200 my-2"></div>
                  <div className="px-2 py-1">
                    {sidebarOpen && (
                      <button
                        onClick={() => setMastersSectionOpen(!mastersSectionOpen)}
                        className="w-full flex items-center justify-between px-2 py-2 rounded-lg hover:bg-blue-50 bg-blue-50/50 transition-colors mb-1"
                      >
                        <span className="font-bold text-xs text-blue-700 uppercase tracking-wide">
                          MASTERS
                        </span>
                        <ChevronDown 
                          className={`w-4 h-4 text-blue-700 transition-transform ${mastersSectionOpen ? 'transform rotate-180' : ''}`}
                        />
                      </button>
                    )}
                    {!sidebarOpen && (
                      <div className="text-center py-2">
                        <span className="font-bold text-xs text-blue-700 uppercase tracking-wide">M</span>
                      </div>
                    )}
                    {mastersSectionOpen && (
                      <div className="mt-1 space-y-1">
                        <NavItem 
                          href="/users" 
                          icon={<User className="h-5 w-5" />} 
                          isActive={location.pathname.startsWith('/users')} 
                          sidebarOpen={sidebarOpen}
                        >
                          Users
                        </NavItem>
                        {isSuperAdmin && (
                          <>
                            <NavItem 
                              href="/organizations" 
                              icon={<Building className="h-5 w-5" />} 
                              isActive={location.pathname.startsWith('/organizations')} 
                              sidebarOpen={sidebarOpen}
                            >
                              Organizations
                            </NavItem>
                            <NavItem 
                              href="/roles" 
                              icon={<Shield className="h-5 w-5" />} 
                              isActive={location.pathname.startsWith('/roles')} 
                              sidebarOpen={sidebarOpen}
                            >
                              Roles & Permissions
                            </NavItem>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </nav>

            {/* Profile Section */}
            <div className="border-t border-gray-100 p-3 sm:p-4 bg-[#f8fafc]">
              <div className="flex items-center gap-2 sm:gap-3">
                <Avatar className="h-9 w-9 sm:h-10 sm:w-10 border-2 border-[#00b2bb] flex-shrink-0">
                  <AvatarImage src={user?.avatar} />
                  <AvatarFallback className="bg-[#e6fafd] text-[#00b2bb] text-xs sm:text-sm">
                    {user?.first_name?.[0]}{user?.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                {sidebarOpen && (
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-gray-900 truncate">{user?.first_name} {user?.last_name}</p>
                      <p className="text-xs sm:text-sm text-gray-500 truncate">{user?.email}</p>
                    </div>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="hover:bg-[#e6fafd] hover:text-[#00b2bb] transition-colors flex-shrink-0 h-8 w-8 sm:h-9 sm:w-9">
                      <User className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setIsProfileDetailsOpen(true)}>
                      <User className="h-4 w-4 mr-2" />
                      View Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setIsEditProfileOpen(true)}>
                      <Settings className="h-4 w-4 mr-2" />
                      Edit Profile
                    </DropdownMenuItem>
                    {user?.role !== 'AGENT' && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setIsNewUserOpen(true)}>
                          <UserPlus className="h-4 w-4 mr-2" />
                          Create New User
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => {
                          logout();
                          navigate('/login');
                        }}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              {sidebarOpen && (
                  <div className="mt-2 flex items-center gap-2 text-xs sm:text-sm text-gray-500">
                    <div className="h-2 w-2 rounded-full bg-[#00b2bb]"></div>
                    <span>Online</span>
                  </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden bg-[#f8fafc] pt-12 md:pt-0 w-full max-w-[100vw]">
          <div className="w-full max-w-full p-0 m-0 overflow-x-hidden">
            {children}
          </div>
        </div>

        {/* Modals */}
        <Dialog open={isProfileDetailsOpen} onOpenChange={setIsProfileDetailsOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="text-[#00b2bb]">Profile Details</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              <div className="flex flex-col items-center">
                <Avatar className="h-24 w-24 border-4 border-[#00b2bb] bg-[#e6fafd] mb-2">
                  <AvatarImage src={user?.avatar} />
                  <AvatarFallback className="text-2xl bg-[#e6fafd] text-[#00b2bb] font-semibold">
                    {user?.first_name?.[0]}{user?.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <h3 className="mt-2 text-lg font-semibold text-gray-900">
                  {user?.first_name} {user?.last_name}
                </h3>
                <p className="text-sm text-gray-500 font-medium">
                  {user?.role_obj?.display_name || (user?.role === 'ADMIN' ? 'Organization Admin' : user?.role === 'ORG_ADMIN' ? 'Organization Admin' : user?.role === 'SUPER_ADMIN' ? 'Super Admin' : user?.role || 'Agent')}
                </p>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-[#00b2bb]" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Email</p>
                    <p className="text-sm text-gray-900">{user?.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-[#00b2bb]" />
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Phone</p>
                    <p className="text-sm text-gray-900">{user?.phone_number || 'Not set'}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setIsProfileDetailsOpen(false)} className="border-[#00b2bb] text-[#00b2bb]">Close</Button>
                <Button onClick={() => { setIsProfileDetailsOpen(false); setIsEditProfileOpen(true); }} className="bg-[#00b2bb] hover:bg-[#0097a7] text-white">Edit Profile</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* ✅ Fixed: Removed 'color' prop */}
        <EditUserDialog
            open={isEditProfileOpen}
            onOpenChange={setIsEditProfileOpen}
            user={user!}
            onSuccess={fetchUserProfile}
        />
        <CreateUserDialog
            open={isNewUserOpen}
            onOpenChange={setIsNewUserOpen}
            onSuccess={handleCreateUserSuccess}
        />

        {/* Global Notification Center - visible on all pages in bottom-right */}
        <NotificationCenter
          notifications={notifications}
          onDismiss={dismissNotification}
          onNotificationClick={handleNotificationClick}
          onClearAll={clearAll}
        />
      </div>
  );
}
