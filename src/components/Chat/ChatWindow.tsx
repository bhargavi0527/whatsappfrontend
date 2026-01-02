import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {Card, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import LatLngDisplay from "./Location";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  MessageSquare,
  Send,
  Smile,
  Paperclip,
  Menu,
  Bot,
  Image,
  File,
  Upload,
  MapPin,
  MessageCircle,
  Users,
  Calendar,
  BarChart2,
  FileText,
  ShoppingBag,
  PencilLine,
  Check,
  X,
  IndianRupee,
  UserPlus,
  UserMinus,
  ChevronDown
} from 'lucide-react';
import { useMessages } from '@/hooks/useMessages';
import { api } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from '../ui/textarea';
import axios from "axios";
import WhatsAppSender from "@/components/Chat/input-box.tsx";
import { toast } from 'react-hot-toast';
import ImageViewer from "@/components/Chat/ImageViewer.tsx";
import VideoViewer from "@/components/Chat/VideoViewer.tsx";
import AudioPlayer from "@/components/Chat/AudioPlayer.tsx";
import TemplateViewer from './TemplateViewer';
import { useQueryClient } from '@tanstack/react-query';

// --- NEW LEAFLET IMPORTS AND CONFIG ---
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Type-safe and modern fix for default marker icons in Leaflet
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});
// --- END NEW LEAFLET IMPORTS AND CONFIG ---


interface OrderItem {
  product_retailer_id: string;
  quantity: number;
  item_price: number;
  currency: string;
}

interface Order {
  catalog_id: string;
  text: string;
  products: OrderItem[];
}

interface Message {
  id: string;
  message_id: string;
  from_wa_id: string;
  to_wa_id: string;
  type: string;
  body: string;
  timestamp: string;
  customer_id: string;
  status?: 'sent' | 'delivered' | 'read';
  order?: Order;
  // ✅ ADDED LOCATION PROPERTIES
  latitude?: number;
  longitude?: number;
  location_name?: string;
  location_address?: string;
  // ✅ ADDED MEDIA PROPERTIES
  media_id?: string;
  media_url?: string; // For video messages
  filename?: string;
  mime_type?: string;
  caption?: string;
  // ✅ ADDED FOR INTERACTIVE MESSAGES
  interactive_type?: string;
  interactive_data?: any;
  // ✅ ADDED FOR ORDERS
  catalog_id?: string | null;
  products?: OrderItem[];
  agent_id?: string;
  agent_name?: string;
  sender_type?: string;
  agent_role?: string;
}

const normalizeBodyForKey = (body?: string) =>
  (body ?? '')
    .replace(/\s+/g, ' ')
    .trim();

const buildDeterministicMessageId = ({
  messageId,
  fallbackId,
  from,
  to,
  timestamp,
  type,
  body,
}: {
  messageId?: string;
  fallbackId?: string;
  from?: string;
  to?: string;
  timestamp?: string;
  type?: string;
  body?: string;
}) => {
  if (messageId && messageId.length > 0) {
    return messageId;
  }

  const keySource = [
    from ?? '',
    to ?? '',
    timestamp ?? '',
    type ?? '',
    normalizeBodyForKey(body),
  ].join('|');

  const hasMeaningfulData = keySource.replace(/\|/g, '').length > 0;
  if (hasMeaningfulData) {
    return keySource;
  }

  return fallbackId || crypto.randomUUID();
};

const getMessageKey = (msg: Message) =>
  buildDeterministicMessageId({
    messageId: msg.message_id,
    fallbackId: msg.id,
    from: msg.from_wa_id,
    to: msg.to_wa_id,
    timestamp: msg.timestamp,
    type: msg.type,
    body: msg.body,
  });
// [
//   {
//     "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
//     "catalog_id": "string",
//     "timestamp": "2025-06-18T06:18:46.481Z",
//     "items": [
//       {
//         "product_retailer_id": "string",
//         "quantity": 0,
//         "item_price": 0,
//         "currency": "string"
//       }
//     ]
//   }
// ]
interface ChatWindowProps {
  customerId: string,
  customerName: string;
  waId: string;
  peer?: string;
  onToggleCustomerPanel: () => void;
  onUpdateCustomerName?: (newName: string) => void;
  onNewMessage?: (waId: string) => void;
  currentUser?: {
    id?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    username?: string;
    name?: string;
    role?: string;
  } | null;
}

export function ChatWindow({customerId, customerName, waId, peer, onToggleCustomerPanel, onUpdateCustomerName, onNewMessage, currentUser }:ChatWindowProps) {
  const [newMessage, setNewMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(customerName);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { messages, isLoading, refetch } = useMessages(waId, peer);
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const [customerDetails, setCustomerDetails] = useState<any>(null);
  const [assignDropdownOpen, setAssignDropdownOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const queryClient = useQueryClient();
  const agentDisplayName = useMemo(() => {
    if (!currentUser) return '';
    const parts = [currentUser.first_name, currentUser.last_name].filter(
      (part): part is string => Boolean(part)
    );
    if (parts.length > 0) {
      return parts.join(' ');
    }
    return currentUser.name || currentUser.username || currentUser.email || '';
  }, [currentUser]);

  const formatRoleLabel = (role?: string) => {
    if (!role) return 'Agent';
    const lower = role.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  };

  const resolveAgentLabel = (message: Message): string | null => {
    let displayName: string | null = message.agent_name || null;
    let roleLabel: string | undefined = message.agent_role || undefined;

    if (
      !displayName &&
      message.sender_type === 'agent' &&
      message.agent_id &&
      currentUser?.id &&
      message.agent_id === currentUser.id &&
      agentDisplayName
    ) {
      displayName = agentDisplayName;
      roleLabel = currentUser?.role || roleLabel;
    }

    if (!displayName) {
      return null;
    }

    const resolvedRole = formatRoleLabel(roleLabel);
    return `${resolvedRole}: ${displayName}`;
  };


  // Clear local messages when switching to a different chat OR when peer (business number) changes
  // Use a ref to track the previous values to avoid clearing on temporary undefined states
  const prevChatRef = useRef<{ waId: string | undefined; customerId: string | undefined; peer: string | undefined }>({ 
    waId: undefined, 
    customerId: undefined, 
    peer: undefined 
  });
  
  useEffect(() => {
    // Only clear if both waId and customerId are defined AND they've actually changed
    if (waId && customerId) {
      const prevChat = prevChatRef.current;
      // Clear if we're switching to a different chat OR if peer (business number) changed
      if (prevChat.waId && prevChat.customerId && 
          (prevChat.waId !== waId || prevChat.customerId !== customerId || prevChat.peer !== peer)) {
        setLocalMessages([]);
        // Force refetch messages when peer changes
        if (prevChat.peer !== peer && prevChat.waId === waId && prevChat.customerId === customerId) {
          refetch();
        }
      }
      prevChatRef.current = { waId, customerId, peer };
    } else if (!waId && !customerId && prevChatRef.current.waId && prevChatRef.current.customerId) {
      // Only clear if we're going from a valid chat to no chat
      setLocalMessages([]);
      prevChatRef.current = { waId: undefined, customerId: undefined, peer: undefined };
    }
  }, [waId, customerId, peer, refetch]);

  // WebSocket connections for real-time messages
  useEffect(() => {
    if (!waId) return;
    
    const chatWs = new WebSocket('wss://whatsapp.olivaclinic.com/ws/channel');

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        // Strictly filter by current waId - only process messages for this specific chat
        const isForCurrentChat = (data.from === waId || data.to === waId);
        if (isForCurrentChat) {
          // Extract body - prefer data.body, then data.message, then meta.template_name for templates
          let messageBody = data.body || '';
          if (!messageBody && typeof data.message === 'string') {
            messageBody = data.message;
          } else if (!messageBody && data.message?.body) {
            messageBody = data.message.body;
          }
          // For template messages, use template_name from meta if available
          if (data.type === 'template' && data.meta?.template_name && !messageBody.includes('Template')) {
            messageBody = data.meta.template_name;
          }
          
          const deterministicId = buildDeterministicMessageId({
            messageId: data.message_id,
            from: data.from,
            to: data.to,
            timestamp: data.timestamp,
            type: data.type,
            body: messageBody,
          });

          const message: Message = {
            id: deterministicId,
            message_id: deterministicId,
            from_wa_id: data.from,
            to_wa_id: data.to,
            type: data.type || 'text',
            body: messageBody || '',
            timestamp: data.timestamp,
            customer_id: customerId,
            catalog_id: data.catalog_id || null,
            products: data.products || [],
            // ✅ ADDED NEW LOCATION DATA FROM WEBSOCKET
            latitude: data.latitude,
            longitude: data.longitude,
            location_name: data.location_name,
            location_address: data.location_address,
            // ✅ ADDED MEDIA FIELDS FROM WEBSOCKET
            // Ensure media_id is preserved as string (handle both string and number)
            media_id: data.media_id ? String(data.media_id) : undefined,
            media_url: data.media_url, // For video messages
            filename: data.filename,
            mime_type: data.mime_type,
            caption: data.caption,
            // ✅ ADDED INTERACTIVE FIELDS
            interactive_type: data.interactive_type || data.meta?.kind,
            interactive_data: data.interactive_data || data.meta,
            agent_id: data.agent_id,
            sender_type: data.sender_type,
            agent_name: data.agent_name,
            agent_role: data.agent_role,
          }
          
          // Debug logging for media messages
          if ((data.type === 'image' || data.type === 'video') && data.media_id) {
            console.log('[ChatWindow] WebSocket media message received:', {
              type: data.type,
              media_id: data.media_id,
              from: data.from,
              to: data.to,
              isForCurrentChat: isForCurrentChat
            });
          }
          setLocalMessages(prevState => {
          // Enhanced duplicate detection to prevent messages appearing multiple times
          // Use a Map for O(1) lookup performance
          const existingMessageIds = new Set<string>();
          prevState.forEach(msg => {
            const msgId = getMessageKey(msg);
            if (msgId) {
              existingMessageIds.add(msgId);
            }
          });
          
          const newMsgId = getMessageKey(message);
          
          // 1. Exact message_id match (most reliable) - check Set first for performance
          if (newMsgId && existingMessageIds.has(newMsgId)) {
            return prevState; // Return early if duplicate found
          }
          
          // 2. For all message types: check body + from + timestamp within 5 seconds
          // Note: We check 'from' only, not 'to', because 'to' field might differ in duplicates
          // (e.g., one broadcast has to=wa_id, another has to=different_value, but same message)
          const isDuplicate = prevState.some(msg => {
            const sameFrom = msg.from_wa_id === message.from_wa_id;
            const sameType = msg.type === message.type;
            const sameBody = msg.body === message.body;
            
            if (sameFrom && sameType && sameBody) {
              // Check if timestamps are very close (within 5 seconds)
              const timeDiff = Math.abs(new Date(msg.timestamp).getTime() - new Date(message.timestamp).getTime());
              if (timeDiff < 5000) { // 5 seconds window
                return true;
              }
            }
            
            // 3. For interactive messages: check body + from + timestamp with longer window
            // Interactive messages (Yes/No, city selection, follow-up) should use 30 min window
            if (message.type === 'interactive' && msg.type === 'interactive' && sameFrom) {
              const timeDiff = Math.abs(new Date(msg.timestamp).getTime() - new Date(message.timestamp).getTime());
              if (timeDiff < 1800000 && msg.body === message.body && msg.body.trim().length > 0) { // 30 minutes
                console.log('[ChatWindow] WS duplicate interactive detected:', {
                  body: message.body,
                  timeDiff: timeDiff / 1000 + 's'
                });
                return true;
              }
            }
            
            // 4. For text messages: check if same content appears multiple times within 10 seconds
            // This is a fallback for cases where message_id might be missing
            if (message.type === 'text' && msg.type === 'text' && sameFrom) {
              const timeDiff = Math.abs(new Date(msg.timestamp).getTime() - new Date(message.timestamp).getTime());
              if (timeDiff < 10000 && msg.body === message.body && msg.body.trim().length > 0) {
                return true;
              }
            }
            
            // 5. For media messages (image/video): check media_id + from + timestamp
            if ((message.type === 'image' || message.type === 'video') && 
                (msg.type === 'image' || msg.type === 'video') && 
                sameFrom && message.media_id && msg.media_id) {
              if (message.media_id === msg.media_id) {
                const timeDiff = Math.abs(new Date(msg.timestamp).getTime() - new Date(message.timestamp).getTime());
                if (timeDiff < 5000) {
                  return true;
                }
              }
            }
            
            return false;
          });
            if (isDuplicate) {
              console.log('[ChatWindow] Duplicate message detected and skipped:', {
                message_id: message.message_id,
                body: message.body?.substring(0, 50),
                type: message.type
              });
              return prevState;
            }
            // Notify parent if message is from customer (not agent)
            if (onNewMessage && data.from === waId) {
              onNewMessage(waId);
            }
            return [...prevState, message].sort((a, b) =>
                new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            );
          });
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
      console.log('Chat WebSocket connection established');
    };

    return () => {
      chatWs.close();
    };
  }, [waId, onNewMessage, customerId]);

  useEffect(() => {
    // Only process messages if we have a valid waId and customerId
    // Don't clear messages if they're temporarily undefined - preserve existing messages
    if (!waId || !customerId) {
      // Only clear if we have no messages or if messages are from a different customer
      // This prevents clearing during temporary state updates
      setLocalMessages(prevState => {
        if (prevState.length === 0) {
          return [];
        }
        // Keep existing messages if waId/customerId are temporarily undefined
        // They will be filtered/updated when values return
        return prevState;
      });
      return;
    }

    if (messages && Array.isArray(messages)) {
      // Filter messages to only include those for the current chat and peer (business number)
      const filteredMessages = messages.filter((msg: any) => {
        const msgFrom = msg.from_wa_id || '';
        const msgTo = msg.to_wa_id || '';
        // Only include messages where current waId is either sender or receiver
        const matchesWaId = msgFrom === waId || msgTo === waId;
        
        // If peer is specified, also filter by peer (business number)
        if (peer && matchesWaId) {
          // Message should involve the peer (business number) - either as sender or receiver
          return msgFrom === peer || msgTo === peer;
        }
        
        return matchesWaId;
      });

      const fetchOrders = async () => {
        try {
          const response = await axios.get(
              `https://whatsapp.olivaclinic.com/orders/customer/${customerId}`,
              {
                headers: {
                  Accept: 'application/json',
                },
              }
          );
          const orders = response.data || [];
          // Add orders with unique IDs
          orders.forEach((item) => {
            const orderMessage: Message = {
              id: item.id?.toString() || crypto.randomUUID(),
              message_id: item.id?.toString() || crypto.randomUUID(),
              from_wa_id: waId,
              to_wa_id: "917729992376",
              type: "order",
              timestamp: item.timestamp,
              customer_id: customerId,
              body: "Order",
              products: item.items || [],
            }
            setLocalMessages(prevState => {
              // Only add orders for current customer
              if (prevState.length > 0 && prevState[0].customer_id !== customerId) {
                return prevState; // Don't add if messages are from different customer
              }
              
              // Check for duplicates before adding using message_id or timestamp
              const isDuplicate = prevState.some(msg => {
                const msgKey = getMessageKey(msg);
                const orderKey = getMessageKey(orderMessage);
                return (msgKey && orderKey && msgKey === orderKey) ||
                  (msg.timestamp === orderMessage.timestamp &&
                   msg.from_wa_id === orderMessage.from_wa_id &&
                   msg.type === 'order');
              });
              if (isDuplicate) return prevState;

              // Add new message and sort by timestamp
              const updatedMessages = [...prevState, orderMessage].sort((a, b) =>
                  new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
              );

              return updatedMessages;
            });
          });
        } catch (error) {
          console.error('Error fetching orders:', error);
        }
      };

      fetchOrders();

      // Process filtered messages for current chat only
      setLocalMessages(prevState => {
        // If prevState has messages from a different customer, clear it first
        if (prevState.length > 0) {
          const firstMsg = prevState[0];
          const prevCustomerId = firstMsg.customer_id;
          if (prevCustomerId && prevCustomerId !== customerId) {
            // Clear messages from different customer
            prevState = [];
          }
        }

        // Create a map of existing messages by message_id for quick lookup (handle both string and number IDs)
        // Also create a map for interactive messages by body+timestamp to catch duplicates
        const existingMessagesMap = new Map<string, Message>();
        const interactiveMessagesMap = new Map<string, Message>(); // Key: body_timestamp_from_to
        prevState.forEach(msg => {
          const key = getMessageKey(msg);
          if (key) {
            existingMessagesMap.set(key, msg);
          }
          // For interactive messages, also index by body+timestamp+from+to to catch duplicates
          if (msg.type === 'interactive' && msg.body) {
            const interactiveKey = `${msg.body}_${msg.timestamp}_${msg.from_wa_id}_${msg.to_wa_id}`;
            interactiveMessagesMap.set(interactiveKey, msg);
          }
        });

        // Normalize and add all messages from API (already filtered for current chat)
        const normalizedApiMessages: Message[] = [];
        filteredMessages.forEach((apiMsg: any) => {
          // Double-check: ensure message is for current chat
          const msgFrom = apiMsg.from_wa_id || '';
          const msgTo = apiMsg.to_wa_id || '';
          if (msgFrom !== waId && msgTo !== waId) {
            return; // Skip messages not for current chat
          }

          // Normalize message ID - handle both string and number
          const apiMessageId = apiMsg.message_id || '';
          const apiId = apiMsg.id?.toString() || '';
          const apiBody = apiMsg.body || '';
          const apiTimestamp = apiMsg.timestamp || '';
          const apiType = apiMsg.type || 'text';
          
          const stableId = buildDeterministicMessageId({
            messageId: apiMessageId,
            fallbackId: apiId,
            from: msgFrom,
            to: msgTo,
            timestamp: apiTimestamp,
            type: apiType,
            body: apiBody,
          });
          
          // Enhanced duplicate detection - check by message_id first
          let exists = existingMessagesMap.has(stableId);

          // If not found by message_id, check by content + timestamp for all message types
          if (!exists) {
            // Check all existing messages for duplicates
            for (const existingMsg of prevState) {
              const sameFrom = existingMsg.from_wa_id === msgFrom;
              const sameTo = existingMsg.to_wa_id === msgTo;
              const sameType = existingMsg.type === apiType;
              const sameBody = existingMsg.body === apiBody;

              // If all fields match, check timestamp proximity
              if (sameFrom && sameTo && sameType && sameBody) {
                const timeDiff = Math.abs(new Date(existingMsg.timestamp).getTime() - new Date(apiTimestamp).getTime());
                if (timeDiff < 5000) { // 5 seconds window
                  exists = true;
                  break;
                }
              }

              // For interactive messages (button_reply, list_reply): use much longer window
              // These are user responses like Yes/No, city selection, follow-up choices
              // Same body content from same user within 30 minutes is likely a duplicate
              if (apiType === 'interactive' && existingMsg.type === 'interactive' && sameFrom && sameBody && apiBody.trim().length > 0) {
                const timeDiff = Math.abs(new Date(existingMsg.timestamp).getTime() - new Date(apiTimestamp).getTime());
                if (timeDiff < 1800000) { // 30 minutes window for interactive messages
                  exists = true;
                  console.log('[ChatWindow] Duplicate interactive message detected:', {
                    body: apiBody,
                    existingTimestamp: existingMsg.timestamp,
                    newTimestamp: apiTimestamp,
                    timeDiff: timeDiff / 1000 + 's'
                  });
                  break;
                }
              }

              // For text messages, also check if same content appears within 10 seconds
              if (apiType === 'text' && existingMsg.type === 'text' && sameFrom && sameTo) {
                const timeDiff = Math.abs(new Date(existingMsg.timestamp).getTime() - new Date(apiTimestamp).getTime());
                if (timeDiff < 10000 && apiBody.trim().length > 0 && existingMsg.body === apiBody) {
                  exists = true;
                  break;
                }
              }
            }
          }
          
          if (!exists) {
            // Ensure all fields are properly mapped - handle missing/null values gracefully
            const normalizedId = stableId || crypto.randomUUID();
            const normalizedMessage: Message = {
              id: normalizedId,
              message_id: normalizedId,
              from_wa_id: apiMsg.from_wa_id || '',
              to_wa_id: apiMsg.to_wa_id || '',
              type: apiType,
              // Handle empty/null body - use type-specific defaults
              body: apiMsg.body !== null && apiMsg.body !== undefined 
                ? apiMsg.body 
                : (apiMsg.type === 'template' ? 'Template' : apiMsg.type === 'interactive' ? 'Interactive Message' : apiMsg.type === 'image' ? '[Image]' : apiMsg.type === 'video' ? '[Video]' : ''),
              timestamp: apiTimestamp,
              customer_id: apiMsg.customer_id || customerId,
              status: apiMsg.status,
              latitude: apiMsg.latitude,
              longitude: apiMsg.longitude,
              location_name: apiMsg.location_name,
              location_address: apiMsg.location_address,
              // Ensure media_id is preserved as string (handle both string and number)
              media_id: apiMsg.media_id ? String(apiMsg.media_id) : undefined,
              media_url: apiMsg.media_url, // For video messages from API
              filename: apiMsg.filename,
              mime_type: apiMsg.mime_type,
              caption: apiMsg.caption,
              interactive_type: apiMsg.interactive_type,
              interactive_data: apiMsg.interactive_data,
              sender_type: apiMsg.sender_type,
              agent_id: apiMsg.agent_id,
              agent_name: apiMsg.agent_name,
              agent_role: apiMsg.agent_role,
            };
            
            // Debug logging for media messages from API
            if ((apiMsg.type === 'image' || apiMsg.type === 'video') && apiMsg.media_id) {
              console.log('[ChatWindow] API media message normalized:', {
                type: apiMsg.type,
                media_id: apiMsg.media_id,
                from: apiMsg.from_wa_id,
                to: apiMsg.to_wa_id,
                hasMediaId: !!normalizedMessage.media_id
              });
            }
            
            normalizedApiMessages.push(normalizedMessage);
          }
        });

        // If this is the initial load (prevState is empty), use API messages directly
        // Otherwise, merge with existing messages and deduplicate
        let allMessages: Message[];
        if (prevState.length === 0) {
          allMessages = normalizedApiMessages;
        } else {
          // Merge and deduplicate by message_id
          const messageMap = new Map<string, Message>();
          
          // First, add all existing messages
          prevState.forEach(msg => {
            const key = getMessageKey(msg);
            if (key) {
              messageMap.set(key, msg);
            } else {
              // If no message_id, use a composite key to avoid duplicates
              const compositeKey = `${msg.from_wa_id}_${msg.to_wa_id}_${msg.timestamp}_${msg.type}_${msg.body?.substring(0, 20)}`;
              if (!messageMap.has(compositeKey)) {
                messageMap.set(compositeKey, msg);
              }
            }
          });
          
          // Then, add API messages (will overwrite duplicates with same message_id)
          // Prefer API messages as they have more complete data
          normalizedApiMessages.forEach(msg => {
            const key = getMessageKey(msg);
            if (key) {
              // Always use API message as it's more up-to-date and has complete fields
              messageMap.set(key, msg);
            } else {
              // If no message_id, use a composite key to avoid duplicates
              const compositeKey = `${msg.from_wa_id}_${msg.to_wa_id}_${msg.timestamp}_${msg.type}_${msg.body?.substring(0, 20)}`;
              if (!messageMap.has(compositeKey)) {
                messageMap.set(compositeKey, msg);
              }
            }
          });
          
          allMessages = Array.from(messageMap.values());
        }
        
        // Sort by timestamp
        allMessages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

        return allMessages;
      });
    } else if (messages === null || (Array.isArray(messages) && messages.length === 0)) {
      // If messages is explicitly null or empty array, preserve existing messages
      // Don't clear - messages might be temporarily unavailable but will return
      setLocalMessages(prevState => {
        // Only clear if messages are from different customer
        if (prevState.length > 0) {
          const firstMsg = prevState[0];
          if (firstMsg.customer_id && firstMsg.customer_id !== customerId) {
            return []; // Clear messages from different customer
          }
        }
        // Preserve existing messages - don't clear on empty API response
        return prevState;
      });
    }
  }, [messages, customerId, waId]);

  // Fetch customer details
  useEffect(() => {
    if (customerId) {
      api.get(`/customer/${customerId}`)
          .then(res => setCustomerDetails(res.data))
          .catch(() => setCustomerDetails(null));
    }
  }, [customerId]);

  // Fetch users for assignment (and for showing assigned user)
  const fetchUsers = async () => {
    const res = await api.get('/user/');
    const data = res.data;
    const list = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
    setUsers(list);
  };

  // Fetch users on mount (for showing assigned user)
  useEffect(() => {
    fetchUsers();
  }, []);

  // Assign user
  const handleAssignUser = async (userId) => {
    setAssignLoading(true);
    try {
      await api.post(`/customer/${customerId}`, { user_id: userId });
      setAssignDropdownOpen(false);
      // Refetch customer details
      const res = await api.get(`/customer/${customerId}`);
      setCustomerDetails(res.data);
      // Update local cache for client list
      queryClient.setQueryData(['clients'], (oldData: any) => {
        if (!oldData || !Array.isArray(oldData?.items)) return oldData;
        return {
          ...oldData,
          items: oldData.items.map((client: any) =>
            client.id === customerId ? { ...client, user_id: userId } : client
          ),
        };
      });
    } catch (err) {
      toast.error('Failed to assign user');
    } finally {
      setAssignLoading(false);
    }
  };
  // Unassign user
  const handleUnassignUser = async () => {
    setAssignLoading(true);
    try {
      await api.post(`/customer/${customerId}`, { user_id: null });
      // Refetch customer details
      const res = await api.get(`/customer/${customerId}`);
      setCustomerDetails(res.data);
      // Update local cache for client list
      queryClient.setQueryData(['clients'], (oldData: any) => {
        if (!oldData || !Array.isArray(oldData?.items)) return oldData;
        return {
          ...oldData,
          items: oldData.items.map((client: any) =>
            client.id === customerId ? { ...client, user_id: undefined } : client
          ),
        };
      });
    } catch (err) {
      toast.error('Failed to unassign user');
    } finally {
      setAssignLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [localMessages]);

  const formatMessageDate = (timestamp: string) => {
    const hasTZ = /[zZ]|[+\-]\d{2}:?\d{2}$/.test(timestamp);
    const normalized = hasTZ ? timestamp : `${timestamp}Z`;
    const messageDate = new Date(normalized);
    const now = new Date();

    const timeZone = 'Asia/Kolkata';

    // Helper to get YYYY-MM-DD string in a specific timezone
    const formatYMD = (date: Date) =>
      new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(date);

    // Helper to get time string in a specific timezone
    const formatTime = (date: Date) =>
      new Intl.DateTimeFormat('en-IN', {
        timeZone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(date);

    const messageDay = formatYMD(messageDate);
    const todayDay = formatYMD(now);
    const yesterdayDay = formatYMD(new Date(now.getTime() - 24 * 60 * 60 * 1000));

    const time = formatTime(messageDate);

    if (messageDay === todayDay) {
      return `Today, ${time}`;
    } else if (messageDay === yesterdayDay) {
      return `Yesterday, ${time}`;
    }

    const dateLabel = new Intl.DateTimeFormat('en-IN', {
      timeZone,
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(messageDate);

    return `${dateLabel}, ${time}`;
  };

  const formatMessageTime = (timestamp: string) => {
    const hasTZ = /[zZ]|[+\-]\d{2}:?\d{2}$/.test(timestamp);
    const normalized = hasTZ ? timestamp : `${timestamp}Z`;
    const date = new Date(normalized);
    const timeZone = 'Asia/Kolkata';

    return new Intl.DateTimeFormat('en-IN', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).format(date);
  };

  const handleSendMessage = async () => {
    if (newMessage.trim() || selectedFile) {
      try {
        setIsSending(true);
        // Build form data with peer (business number) if available
        const formData = new FormData();
        formData.append('wa_id', waId);
        formData.append('type', 'text');
        formData.append('body', newMessage);
        if (peer) {
          formData.append('peer', peer);
        }
        
        const response = await api.post('/secret/send-message', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (response.data.status === 'success') {
          // Add the sent message to the local state immediately
          const newMsg: Message = {
            id: response.data.message_id || crypto.randomUUID(),
            message_id: response.data.message_id || crypto.randomUUID(),
            from_wa_id: peer || "917729992376", // Use peer if available
            to_wa_id: waId,
            type: 'text',
            body: newMessage,
            timestamp: new Date().toISOString(),
            customer_id: customerId,
            status: 'sent'
          };

          setLocalMessages(prev => {
            // Check for duplicates
            const isDuplicate = prev.some(msg => 
              msg.message_id === newMsg.message_id || 
              (msg.timestamp === newMsg.timestamp && 
               msg.from_wa_id === newMsg.from_wa_id && 
               msg.body === newMsg.body)
            );
            if (isDuplicate) return prev;
            
            const updatedMessages = [...prev, newMsg].sort((a, b) =>
                new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            );
            return updatedMessages;
          });


          setNewMessage('');
          setSelectedFile(null);
          scrollToBottom();
        }
      } catch (error) {
        console.error('Error sending message:', error);
      } finally {
        setIsSending(false);
        setNewMessage('');
      }
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file extension
      const allowedExtensions = ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.csv', '.ppt', '.pptx'];
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

      if (!allowedExtensions.includes(fileExtension)) {
        alert('Please select a valid document file. Allowed formats: PDF, DOC, DOCX, XLS, XLSX, TXT, CSV, PPT, PPTX');
        return;
      }

      // Check file size (max 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.size > maxSize) {
        alert('File size should not exceed 10MB');
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('wa_id', waId);
        if (peer) {
          formData.append('peer', peer);
        }

        const response = await api.post('/message/send-image', formData);
        if (response.data.status === 'success') {
          // Add the image message to local messages
          const newMsg: Message = {
            id: response.data.message_id || crypto.randomUUID(),
            message_id: response.data.message_id || crypto.randomUUID(),
            from_wa_id: "917729992376",
            to_wa_id: waId,
            type: 'image',
            body: response.data.image_url,
            media_id: response.data.media_id,
            timestamp: new Date().toISOString(),
            customer_id: customerId,
            status: 'sent'
          };

          setLocalMessages(prev => {
            const isDuplicate = prev.some(msg => 
              msg.message_id === newMsg.message_id || 
              (msg.timestamp === newMsg.timestamp && 
               msg.from_wa_id === newMsg.from_wa_id && 
               msg.type === newMsg.type)
            );
            if (isDuplicate) return prev;
            return [...prev, newMsg].sort((a, b) =>
              new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            );
          });
          await refetch();
        }
      } catch (error) {
        console.error('Error sending image:', error);
      }
    }
  };

  const handleVideoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file size (WhatsApp max is 16MB)
      if (file.size > 16 * 1024 * 1024) {
        alert('Video size should not exceed 16MB');
        return;
      }
      
      // Check file type
      if (!file.type.startsWith('video/')) {
        alert('Please select a video file');
        return;
      }

      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('wa_id', waId);
        formData.append('type', 'video');
        if (newMessage.trim()) {
          formData.append('body', newMessage.trim());
        }
        if (peer) {
          formData.append('peer', peer);
        }

        const response = await api.post('/secret/send-message', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        
        if (response.data.status === 'success') {
          // Add the video message to local messages
          const newMsg: Message = {
            id: response.data.message_id || crypto.randomUUID(),
            message_id: response.data.message_id || crypto.randomUUID(),
            from_wa_id: "917729992376",
            to_wa_id: waId,
            type: 'video',
            body: newMessage.trim() || '[Video]',
            media_id: response.data.media_id, // This should be set from backend response
            mime_type: response.data.mime_type || 'video/mp4',
            filename: response.data.filename,
            caption: newMessage.trim() || undefined,
            timestamp: new Date().toISOString(),
            customer_id: customerId,
            status: 'sent'
          };
          
          console.log('[ChatWindow] System video sent:', {
            message_id: newMsg.message_id,
            media_id: newMsg.media_id,
            type: newMsg.type
          });

          setLocalMessages(prev => {
            const isDuplicate = prev.some(msg => 
              msg.message_id === newMsg.message_id || 
              (msg.timestamp === newMsg.timestamp && 
               msg.from_wa_id === newMsg.from_wa_id && 
               msg.type === newMsg.type)
            );
            if (isDuplicate) return prev;
            return [...prev, newMsg].sort((a, b) =>
              new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            );
          });
          setNewMessage('');
          await refetch();
        }
      } catch (error) {
        console.error('Error sending video:', error);
        alert('Failed to send video. Please try again.');
      }
    }
  };

  const handleTemplateSelect = (template: string) => {
    setNewMessage(template);
  };

  // Optimistically show a sent template message in the chat UI
  const handleTemplateSent = (templateName: string) => {
    const newMsg: Message = {
      id: crypto.randomUUID(),
      message_id: crypto.randomUUID(),
      from_wa_id: "917729992376",
      to_wa_id: waId,
      type: 'template',
      body: templateName,
      timestamp: new Date().toISOString(),
      customer_id: customerId,
      status: 'sent'
    };
    setLocalMessages(prev => {
      const isDuplicate = prev.some(msg => 
        msg.message_id === newMsg.message_id || 
        (msg.timestamp === newMsg.timestamp && 
         msg.from_wa_id === newMsg.from_wa_id && 
         msg.type === newMsg.type &&
         msg.body === newMsg.body)
      );
      if (isDuplicate) return prev;
      
      const updated = [...prev, newMsg].sort((a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      return updated;
    });
    scrollToBottom();
  };

  const handleCatalogueSelect = () => {
    // TODO: Implement catalogue selection
    console.log('Opening catalogue...');
  };

  const handleLocationShare = () => {
    // TODO: Implement location sharing
    console.log('Sharing location...');
  };

  // const handleContactShare = () => {
  //   // TODO: Implement contact sharing
  //   console.log('Sharing contact...');
  // };

  // const handlePollCreate = () => {
  //   // TODO: Implement poll creation
  //   console.log('Creating poll...');
  // };

  // const handleEventCreate = () => {
  //   // TODO: Implement event creation
  //   console.log('Creating event...');
  // };

  // const handleAIReply = async () => {
  //   // TODO: Implement AI reply generation
  //   console.log('Generating AI reply...');
  // };

  const handleNameEdit = () => {
    setIsEditingName(true);
  };

  const handleNameSave = async () => {
    if (editedName.trim() && editedName !== customerName) {
      try {
        // Update UI immediately for better UX
        onUpdateCustomerName?.(editedName.trim());

        // Make API call to update customer name
        const response = await api.put(`/customer/${customerId}`, {
          name: editedName.trim()
        });

        if (!response?.data) {
          // If the API call fails, revert the name
          onUpdateCustomerName?.(customerName);
          setEditedName(customerName);
          toast.error('Failed to update contact name. Please try again.');
        }
      } catch (error) {
        console.error('Error updating contact name:', error);
        // Revert the name on error
        onUpdateCustomerName?.(customerName);
        setEditedName(customerName);
        toast.error('Failed to update contact name. Please try again.');
      }
    }
    setIsEditingName(false);
  };

  const handleNameCancel = () => {
    setEditedName(customerName);
    setIsEditingName(false);
  };

  // Update editedName when customerName changes
  useEffect(() => {
    setEditedName(customerName);
  }, [customerName]);

  const MessageStatus = ({ status, isFromMe }: { status?: 'sent' | 'delivered' | 'read', isFromMe: boolean }) => {
    if (!status || !isFromMe) return null;

    return (
        <span className="ml-1">
        {status === 'sent' && (
            <svg className="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
            </svg>
        )}
          {status === 'delivered' && (
              <svg className="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" transform="translate(0, 4)" />
              </svg>
          )}
          {status === 'read' && (
              <svg className="w-4 h-4 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" transform="translate(0, 4)" />
              </svg>
          )}
      </span>
    );
  };

  const OrderMessage = ({ order }) => {
    const items = Array.isArray(order?.products)
      ? order.products
      : Array.isArray(order?.items)
        ? order.items
        : [];
    const totalAmount = items.reduce((sum, item) => sum + ((item?.item_price || 0) * (item?.quantity || 0)), 0);
    return (
        <div className="bg-white rounded-lg border border-gray-200 p-4 w-full max-w-md">
          <div className="flex items-center gap-2 mb-3">
            <ShoppingBag className="h-5 w-5 text-[#00b2bb]" />
            <h3 className="font-semibold text-gray-900">Order Details</h3>
          </div>

          <div className="space-y-3">
            {items.map((item, index) => (
                <div key={index} className="flex justify-between items-center text-sm">
                  <div>
                    <p className="font-medium text-gray-900">Product ID: {item.product_retailer_id}</p>
                    <p className="text-gray-500">Quantity: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">
                      <IndianRupee className="inline-block h-4 w-4" />
                      {((item?.item_price || 0) * (item?.quantity || 0)).toLocaleString()}
                    </p>
                    <p className="text-gray-500">per item: ₹{(item?.item_price || 0).toLocaleString()}</p>
                  </div>
                </div>
            ))}

            <div className="border-t border-gray-200 pt-3 mt-3">
              <div className="flex justify-between items-center">
                <p className="font-semibold text-gray-900">Total Amount</p>
                <p className="font-semibold text-[#00b2bb]">
                  <IndianRupee className="inline-block h-4 w-4" />
                  {totalAmount.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>
    );
  };

  return (
      <div className="flex flex-col h-full bg-gray-50 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-white border-b border-gray-200">
          <div className="flex items-center gap-3">
            <Button
                variant="ghost"
                size="icon"
                onClick={onToggleCustomerPanel}
                className="md:hidden"
            >
              <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-5 h-5"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </Button>
            <div className="flex flex-col">
              {isEditingName ? (
                  <div className="flex items-center gap-2">
                    <Input
                        value={editedName}
                        onChange={(e) => setEditedName(e.target.value)}
                        className="h-8 w-48"
                        autoFocus
                    />
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleNameSave}
                        className="h-8 w-8"
                    >
                      <Check className="h-4 w-4 text-green-600" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={handleNameCancel}
                        className="h-8 w-8"
                    >
                      <X className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
              ) : (
                  <div className="flex flex-col">
                    <h2 className="text-base font-semibold text-gray-900">{customerName}</h2>
                    <p className="text-xs text-gray-500">{waId}</p>
                  </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!isEditingName && (
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleNameEdit}
                    className="h-8 w-8 bg-[#e6fafd] text-[#00b2bb] hover:bg-[#0ea5e9] hover:text-white rounded-full transition"
                >
                  <PencilLine className="h-4 w-4" />
                </Button>
            )}
            {customerDetails && (
                <div className="relative flex items-center gap-2 overflow-visible">
                  {/* Assign/Unassign User Dropdown */}
                  <Button
                      size="sm"
                      variant="outline"
                      className="text-[#00b2bb] border-[#00b2bb] hover:bg-[#e6fafd] flex items-center min-w-[120px] justify-between"
                      onClick={() => { setAssignDropdownOpen(v => !v); fetchUsers(); }}
                      disabled={assignLoading}
                  >
                    {customerDetails.user_id ? (() => {
                      const assignedUser = users.find(u => u.id === customerDetails.user_id);
                      return assignedUser ? `${assignedUser.first_name} ${assignedUser.last_name}` : 'Assigned';
                    })() : 'Assign'}
                    <ChevronDown className="w-4 h-4 ml-1" />
                  </Button>
                  {assignDropdownOpen && (
                      <div className="absolute z-50 left-0 top-full bg-white border border-gray-200 rounded shadow-lg py-2 w-56">
                        <button
                            onClick={() => handleAssignUser(null)}
                            className="w-full text-left px-4 py-2 text-sm hover:bg-[#e6fafd] text-red-600"
                        >
                          No user (Unassigned)
                        </button>
                        {assignLoading ? (
                            <div className="px-4 py-2 text-sm text-gray-400">Assigning...</div>
                        ) : users.length === 0 ? (
                            <div className="px-4 py-2 text-sm text-gray-400">Loading users...</div>
                        ) : (
                            users.map(user => (
                                <button
                                    key={user.id}
                                    onClick={() => handleAssignUser(user.id)}
                                    className="w-full text-left px-4 py-2 text-sm hover:bg-[#e6fafd]"
                                >
                                  {user.first_name} {user.last_name}
                                </button>
                            ))
                        )}
                      </div>
                  )}

                  {/* Customer Status Dropdown */}
                  {customerDetails.customer_status && (
                      <select
                          className={
                            `px-3 py-1 rounded-full text-xs font-semibold shadow cursor-pointer border-none appearance-none focus:outline-none transition
                    ${customerDetails.customer_status === 'pending' ? 'bg-yellow-100 text-yellow-800' : ''}
                    ${customerDetails.customer_status === 'resolved' ? 'bg-green-100 text-green-800' : ''}
                    ${customerDetails.customer_status === 'open' ? 'bg-blue-100 text-blue-800' : ''}`
                          }
                          style={{ minWidth: 90, maxWidth: 120 }}
                          value={customerDetails.customer_status}
                          onChange={async (e) => {
                            const newStatus = e.target.value;
                            try {
                              await api.patch(`/customer/customers/${customerId}/status`, { status: newStatus });
                              setCustomerDetails((prev) => ({ ...prev, customer_status: newStatus }));
                              toast.success('Status updated');
                            } catch (err) {
                              toast.error('Failed to update status');
                            }
                          }}
                      >
                        <option value="pending">Pending</option>
                        <option value="resolved">Resolved</option>
                        <option value="open">Open</option>
                      </select>
                  )}
                </div>
            )}
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-2" style={{ scrollbarWidth: 'thin' }}>
          {isLoading && localMessages.length === 0 ? (
              <div className="flex justify-center items-center h-full">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              </div>
          ) : localMessages.length === 0 && !isLoading ? (
              <div className="flex justify-center items-center h-full text-gray-500">
                No messages yet
              </div>
          ) : (
              <div className="space-y-2">
                {localMessages.map((message, index) => {
                  const isFromCustomer = message.from_wa_id === waId;
                  const showDate = index === 0 ||
                      new Date(message.timestamp).toDateString() !==
                      new Date(localMessages[index - 1].timestamp).toDateString();
                  // Use message_id + index as key to ensure uniqueness even if message_id is duplicated
                  // This prevents React key warnings while maintaining proper reconciliation
                  const messageKey = message.message_id 
                    ? `${message.message_id}_${index}` 
                    : message.id 
                      ? `${message.id}_${index}`
                      : `msg-${index}-${message.timestamp}`;

                  return (
                      <div key={messageKey} className="space-y-1">
                        {showDate && (
                            <div className="flex justify-center py-2">
                      <span className="text-xs text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                        {formatMessageDate(message.timestamp)}
                      </span>
                            </div>
                        )}
                        <div className={`flex ${isFromCustomer ? 'justify-start' : 'justify-end'} px-1`}>
                          <div
                              className={`max-w-[75%] rounded-lg p-3 ${
                                  isFromCustomer
                                      ? 'bg-white border border-gray-200'
                                      : 'bg-[#e6fafd]'
                              }`}
                          >
                            {/* Order Messages */}
                            {message.type === 'order' && <OrderMessage order={message} />}
                            
                            {/* Text Messages */}
                            {message.type === 'text' && (
                              <p className="text-sm text-gray-900 whitespace-pre-wrap">{message.body || ''}</p>
                            )}
                            
                            {/* Document Messages */}
                            {message.type === 'document' && (
                              <Card className="flex gap-2 items-center">
                                <File className="ml-5"/>
                                <a href={`https://whatsapp.olivaclinic.com/secret/download/${message.media_id}`} target="_blank" rel="noopener noreferrer">
                                  <CardHeader>
                                    <CardTitle className="text-sm">{message.filename || 'Document'}</CardTitle>
                                    <CardDescription className="text-xs">{message.mime_type || 'File'}</CardDescription>
                                    {message.caption && (
                                      <CardDescription className="text-xs mt-1">{message.caption}</CardDescription>
                                    )}
                                  </CardHeader>
                                </a>
                              </Card>
                            )}

                            {/* Image Messages - Show for both customer and system */}
                            {message.type === 'image' && (() => {
                              // Debug logging for images
                              if (!message.media_id) {
                                console.warn('[ChatWindow] Image message without media_id:', {
                                  message_id: message.message_id,
                                  type: message.type,
                                  from: message.from_wa_id,
                                  to: message.to_wa_id,
                                  hasMediaId: !!message.media_id,
                                  media_id: message.media_id
                                });
                              }
                              return message.media_id ? (
                                <div>
                                  <ImageViewer messageId={message.media_id} body={message.body || message.caption}/>
                                  {message.caption && message.caption !== message.body && (
                                    <p className="text-sm text-gray-900 mt-2">{message.caption}</p>
                                  )}
                                </div>
                              ) : (
                                <div className="text-sm text-gray-600 italic">
                                  📷 Image - {message.body || 'Media message'}
                                  <p className="text-xs text-gray-500 mt-1">Media ID not available</p>
                                </div>
                              );
                            })()}

                            {/* Video Messages - Show for both customer and system */}
                            {message.type === 'video' && (() => {
                              // Debug logging for videos
                              if (!message.media_id) {
                                console.warn('[ChatWindow] Video message without media_id:', {
                                  message_id: message.message_id,
                                  type: message.type,
                                  from: message.from_wa_id,
                                  to: message.to_wa_id,
                                  hasMediaId: !!message.media_id,
                                  media_id: message.media_id
                                });
                              }
                              return message.media_id ? (
                                <div>
                                  <VideoViewer 
                                    messageId={message.media_id} 
                                    mediaUrl={message.media_url}
                                    body={message.body || message.caption}
                                  />
                                  {message.caption && message.caption !== message.body && (
                                    <p className="text-sm text-gray-900 mt-2">{message.caption}</p>
                                  )}
                                </div>
                              ) : (
                                <div className="text-sm text-gray-600 italic">
                                  🎥 Video - {message.body || 'Media message'}
                                  <p className="text-xs text-gray-500 mt-1">Media ID not available</p>
                                </div>
                              );
                            })()}
                            
                            {/* Template Messages - Show from both customer and system side */}
                            {message.type === 'template' && (
                              <div className="flex flex-col gap-1">
                                <p className="text-sm text-gray-900 whitespace-pre-wrap">{message.body || 'Template message'}</p>
                                {!isFromCustomer && (
                                  <span className="text-xs text-gray-500">📋 Template sent</span>
                                )}
                              </div>
                            )}
                            
                            {/* Interactive Messages - Enhanced rendering */}
                            {message.type === 'interactive' && (
                              <div className="flex flex-col gap-2">
                                {message.interactive_type === 'button_reply' || message.interactive_type === 'list_reply' ? (
                                  // Customer's button/list reply
                                  <div className="flex items-center gap-2">
                                    <Check className="h-4 w-4 text-green-600" />
                                    <span className="text-sm font-medium text-gray-900">{message.body || 'Interactive Reply'}</span>
                                    {message.interactive_type && (
                                      <span className="text-xs text-gray-500">({message.interactive_type})</span>
                                    )}
                                  </div>
                                ) : isFromCustomer ? (
                                  // Customer's interactive reply (button/list selection) - fallback
                                  <div className="flex items-center gap-2">
                                    <Check className="h-4 w-4 text-green-600" />
                                    <span className="text-sm font-medium text-gray-900">{message.body || 'Selected'}</span>
                                  </div>
                                ) : (
                                  // System's interactive message (buttons/list sent to customer)
                                  <div className="flex flex-col gap-2">
                                    <div className="flex items-center gap-2">
                                      <MessageCircle className="h-4 w-4 text-[#00b2bb]" />
                                      <span className="text-sm font-medium text-gray-900">Interactive Message</span>
                                    </div>
                                    {message.body && (
                                      <div className="ml-6">
                                        <p className="text-sm text-gray-700 font-medium mb-1">{message.body}</p>
                                        {/* Show button options if available in meta */}
                                        {message.interactive_data?.options && (
                                          <div className="flex flex-wrap gap-2 mt-2">
                                            {message.interactive_data.options.map((option: string, idx: number) => (
                                              <span key={idx} className="px-3 py-1 bg-gray-100 rounded-full text-xs text-gray-700">
                                                {option}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Location Messages */}
                            {message.type === 'location' && message.latitude && message.longitude && (
                                <Card className="w-full max-w-sm overflow-hidden p-0">
                                  <LatLngDisplay lat={message.latitude} lng={message.longitude} />
                                  <CardHeader className="p-3">
                                    <CardTitle className="text-sm">{message.location_name || 'Shared Location'}</CardTitle>
                                    <CardDescription className="text-xs">{message.location_address || 'Location shared'}</CardDescription>
                                  </CardHeader>
                                </Card>
                            )}

                            {/* Audio Messages */}
                            {message.type === 'audio' && message.media_id && (
                                <AudioPlayer 
                                    mediaId={message.media_id} 
                                    isFromCustomer={isFromCustomer}
                                />
                            )}

                            {/* Fallback for unknown message types */}
                            {!['order', 'text', 'document', 'image', 'video', 'audio', 'template', 'interactive', 'location'].includes(message.type) && (
                              <div className="text-sm text-gray-600">
                                <p className="font-medium">Message type: {message.type}</p>
                                {message.body && <p className="mt-1">{message.body}</p>}
                              </div>
                            )}

                            {!isFromCustomer && (() => {
                              const agentLabel = resolveAgentLabel(message);
                              if (!agentLabel) {
                                return null;
                              }
                              return (
                                <p className="text-[11px] text-gray-500 mt-2 text-right">
                                  {agentLabel}
                                </p>
                              );
                            })()}
                            <div className="flex items-center justify-end gap-1 mt-1">
                              <p className="text-xs text-gray-500">
                                {formatMessageTime(message.timestamp)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                  );
                })}
              </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <WhatsAppSender 
          clientId={customerId} 
          waId={waId} 
          clientName={customerName} 
          peer={peer}
          onTemplateSent={handleTemplateSent}
          onMediaSent={() => {
            // Refetch messages when media is sent to ensure it appears immediately
            setTimeout(() => refetch(), 500);
          }}
        />
      </div>
  );
}