import React, { useState, useEffect, useRef } from 'react';
import { AppLayout } from '../components/Layout/AppLayout';
import { ConversationsList } from '../components/Customer/ConversationsList.tsx';
import { ChatWindow } from '../components/Chat/ChatWindow';
import { CustomerPanel } from '../components/Customer/CustomerPanel';
import { api } from '../lib/api';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, User } from 'lucide-react';
import { Button } from '../components/ui/button';

type MobileView = 'list' | 'chat' | 'details';

export default function Conversations() {
  const [selectedCustomer, setSelectedCustomer] = useState<{ id: string; name: string; waId: string; businessNumber?: string } | null>(null);
  const [unreadCounts, setUnreadCounts] = useState<{ [waId: string]: number }>({});
  const [conversationOrder, setConversationOrder] = useState<string[]>([]);
  const [showDetails, setShowDetails] = useState(true);
  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const location = useLocation();
  const [userList, setUserList] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [filter, setFilter] = useState('all');
  const [responseFilter, setResponseFilter] = useState<'all' | 'not_replied' | 'unread'>('all');
  const [mobileView, setMobileView] = useState<MobileView>('list');

  // Add a ref to always have the latest selectedCustomer in the WebSocket handler
  const selectedCustomerRef = useRef(selectedCustomer);
  useEffect(() => {
    selectedCustomerRef.current = selectedCustomer;
  }, [selectedCustomer]);

  useEffect(() => {
    const chatWs = new WebSocket('wss://whatsapp.olivaclinic.com/ws/channel');
    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message:', data); // Debug log
        // Try all possible sender fields for waId
        const incomingWaId =
          (data.from && String(data.from).trim()) ||
          (data.sender && String(data.sender).trim()) ||
          (data.customer_waid && String(data.customer_waid).trim()) ||
          (data.customer && data.customer.wa_id && String(data.customer.wa_id).trim()) ||
          null;
        const openWaId = selectedCustomerRef.current?.waId ? String(selectedCustomerRef.current.waId).trim() : null;

        if (incomingWaId && data.to) {
          if (openWaId !== incomingWaId) {
            // Update unread counts
            setUnreadCounts(prev => ({
              ...prev,
              [incomingWaId]: (prev[incomingWaId] || 0) + 1,
            }));
            setConversationOrder(prev => [incomingWaId, ...prev.filter(id => id !== incomingWaId)]);
          }
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    };
    chatWs.onmessage = handleMessage;
    chatWs.onerror = (error) => {
      console.error('Chat WebSocket error:', error);
    };
    chatWs.onopen = () => {
      console.log('Global Chat WebSocket connection established');
    };
    return () => {
      chatWs.close();
    };
  }, []);

  useEffect(() => {
    if (selectedCustomer) {
      setOrdersLoading(true);
      api.get(`https://whatsapp.olivaclinic.com/orders/customer/${selectedCustomer.id}`)
        .then(res => {
          if (Array.isArray(res.data)) {
            const totalItems = res.data.reduce((total, order) => {
              if (order.items && Array.isArray(order.items)) {
                return total + order.items.reduce((itemTotal, item) => itemTotal + (item.quantity || 0), 0);
              }
              return total;
            }, 0);
            setOrderCount(totalItems);
          } else {
            setOrderCount(0);
          }
        })
        .catch(() => setOrderCount(null))
        .finally(() => setOrdersLoading(false));
    }
  }, [selectedCustomer]);

  // Load unreadCounts from localStorage on mount
  useEffect(() => {
    const storedUnread = localStorage.getItem('unreadCounts');
    if (storedUnread) {
      try {
        setUnreadCounts(JSON.parse(storedUnread));
      } catch (e) {
        // ignore parse errors
      }
    }
  }, []);

  // Save unreadCounts to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('unreadCounts', JSON.stringify(unreadCounts));
  }, [unreadCounts]);

  // Add logic to open chat based on ?client= param
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const clientId = params.get('client');
    if (clientId) {
      // Open chat immediately using direct customer endpoint, then fetch business number in background
      api.get(`/customer/${clientId}`).then(res => {
        const client = res.data;
        if (client && client.id) {
          // Try to get business number from localStorage first
          const savedBusinessNumbers = localStorage.getItem('businessNumbers');
          let businessNumber: string | undefined;
          if (savedBusinessNumbers) {
            try {
              const businessNumbers = JSON.parse(savedBusinessNumbers);
              businessNumber = businessNumbers[client.wa_id];
            } catch (e) {
              // ignore parse errors
            }
          }
          
          // Open chat immediately with available business number
          handleSelectConversation(client.id, client.name || client.full_name || client.wa_id, client.wa_id, businessNumber);
          
          // Fetch business number in background if not available (non-blocking)
          if (!businessNumber) {
            api.get(`/message/chat/${client.wa_id}?limit=1`)
              .then(messageResponse => {
                if (messageResponse.data && messageResponse.data.length > 0) {
                  const latestMessage = messageResponse.data[messageResponse.data.length - 1];
                  const fetchedBusinessNumber = latestMessage.from_wa_id === client.wa_id 
                    ? latestMessage.to_wa_id 
                    : latestMessage.from_wa_id;
                  
                  // Store it for future use
                  if (fetchedBusinessNumber) {
                    const businessNumbers = savedBusinessNumbers ? JSON.parse(savedBusinessNumbers) : {};
                    businessNumbers[client.wa_id] = fetchedBusinessNumber;
                    localStorage.setItem('businessNumbers', JSON.stringify(businessNumbers));
                    
                    // Update the selected conversation with the fetched business number
                    handleSelectConversation(client.id, client.name || client.full_name || client.wa_id, client.wa_id, fetchedBusinessNumber);
                  }
                }
              })
              .catch(error => {
                console.error('Error fetching business number:', error);
              });
          }
        }
      });
    }
  }, [location.search]);

  // Fetch all users and current user on mount
  useEffect(() => {
    api.get('/user/').then(res => {
      const data = res.data;
      const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
      setUserList(list);
    });
    api.get('/user/me').then(res => setCurrentUser(res.data));
  }, []);

  const handleSelectConversation = (customerId: string, customerName: string, waId: string, businessNumber?: string) => {
    // Immediately update selected customer to open chat instantly
    setSelectedCustomer({ id: customerId, name: customerName, waId, businessNumber });
    
    // Reset unread count immediately (backend will reset when messages are fetched)
    setUnreadCounts((prev) => {
      const updated = { ...prev, [waId]: 0 };
      localStorage.setItem('unreadCounts', JSON.stringify(updated));
      return updated;
    });
    
    // Don't move conversation to top on selection - only move when new message arrives
    
    // Show details panel
    setShowDetails(true);
    
    // On mobile, immediately switch to chat view
    if (window.innerWidth < 1024) {
      setMobileView('chat');
    }
  };

  // Handle window resize to adjust mobile view
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        // Desktop: show all panels
        setMobileView('list');
      } else if (window.innerWidth >= 768) {
        // Tablet: show list and chat, or chat and details
        if (!selectedCustomer) {
          setMobileView('list');
        } else if (mobileView === 'list') {
          setMobileView('chat');
        }
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize(); // Initial check
    return () => window.removeEventListener('resize', handleResize);
  }, [selectedCustomer, mobileView]);

  return (
    <AppLayout>
      <div className="flex-1 bg-gradient-to-br from-slate-50 via-gray-50 to-slate-100 h-screen overflow-hidden w-full p-0 m-0">
        <div className="flex h-full relative w-full p-0 m-0">
          {/* Customer List Panel - Desktop: always visible, Mobile: conditional */}
          <div className={`
            ${mobileView === 'list' ? 'flex' : 'hidden'}
            lg:flex
            w-full lg:w-[320px]
            border-r border-gray-200/80 bg-white shadow-lg
            flex-col h-full
            min-w-0
            flex-shrink-0
          `}>
            <ConversationsList 
              onSelectConversation={handleSelectConversation}
              selectedId={selectedCustomer?.id}
              selectedWaId={selectedCustomer?.waId}
              unreadCounts={unreadCounts}
              setUnreadCounts={setUnreadCounts}
              conversationOrder={conversationOrder}
              filter={filter}
              setFilter={setFilter}
              responseFilter={responseFilter}
              setResponseFilter={setResponseFilter}
              currentUser={currentUser}
            />
          </div>

          {/* Chat Window - Desktop: conditional, Mobile: conditional */}
          {selectedCustomer && (
            <>
              <div className={`
                ${mobileView === 'chat' || mobileView === 'details' ? 'flex' : 'hidden'}
                lg:flex
                ${showDetails ? 'flex-1' : 'flex-[2]'}
                flex-col
                h-full
                min-w-0
                overflow-hidden
              `}>
                {/* Mobile header with back button and details button */}
                <div className="lg:hidden flex items-center justify-between p-3 border-b bg-white">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMobileView('list');
                      setSelectedCustomer(null);
                    }}
                    className="flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span className="text-sm">Back</span>
                  </Button>
                  <h2 className="font-semibold text-sm truncate flex-1 text-center px-2">
                    {selectedCustomer.name}
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setMobileView('details')}
                    className="flex items-center gap-2"
                  >
                    <User className="w-4 h-4" />
                  </Button>
                </div>
                <ChatWindow
                  customerId={selectedCustomer.id}
                  customerName={selectedCustomer.name}
                  waId={selectedCustomer.waId}
                  peer={selectedCustomer.businessNumber}
                  currentUser={currentUser}
                  onToggleCustomerPanel={() => {
                    if (window.innerWidth < 1024) {
                      setMobileView('list');
                      setSelectedCustomer(null);
                    } else {
                      setSelectedCustomer(null);
                    }
                  }}
                  onUpdateCustomerName={(newName) => setSelectedCustomer((prev) => prev ? { ...prev, name: newName } : prev)}
                />
              </div>
              
              {/* Customer Details Panel - Desktop: conditional, Mobile: full screen overlay */}
              {showDetails && (
                <>
                  {/* Desktop view - fixed narrower width */}
                  <div className="hidden lg:flex w-[280px] flex-col border-l border-gray-200/80 bg-white shadow-lg min-w-0 h-full flex-shrink-0">
                    <CustomerPanel 
                      customerName={selectedCustomer.name}
                      phone={selectedCustomer.waId}
                      orderCount={orderCount}
                      ordersLoading={ordersLoading}
                      onClose={() => setShowDetails(false)}
                      customerId={selectedCustomer.id}
                      centerId={null}
                    />
                  </div>
                  
                  {/* Mobile view - full screen overlay */}
                  {mobileView === 'details' && (
                    <div className="lg:hidden fixed inset-0 z-50 bg-white flex flex-col">
                      <div className="flex items-center justify-between p-3 border-b">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setMobileView('chat')}
                          className="flex items-center gap-2"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span className="text-sm">Back to Chat</span>
                        </Button>
                        <h2 className="font-semibold text-sm">Customer Details</h2>
                        <div className="w-20"></div> {/* Spacer for centering */}
                      </div>
                      <div className="flex-1 overflow-y-auto">
                        <CustomerPanel 
                          customerName={selectedCustomer.name}
                          phone={selectedCustomer.waId}
                          orderCount={orderCount}
                          ordersLoading={ordersLoading}
                          onClose={() => setMobileView('chat')}
                          customerId={selectedCustomer.id}
                          centerId={null}
                        />
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* Empty state - Desktop and Mobile */}
          {!selectedCustomer && (
            <div className="flex-1 flex items-center justify-center p-6 bg-gradient-to-br from-white via-slate-50 to-gray-100">
              <div className="text-center">
                <div className="mb-6 relative">
                  <div className="absolute inset-0 bg-teal-500/10 rounded-full blur-3xl"></div>
                  <div className="relative bg-gradient-to-br from-teal-50 to-cyan-50 p-8 rounded-full inline-block shadow-lg">
                    <svg className="h-20 w-20 sm:h-24 sm:w-24 text-teal-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">No conversation selected</h3>
                <p className="text-sm sm:text-base text-gray-500 max-w-sm mx-auto">Select a conversation from the list to start chatting with your customers</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
