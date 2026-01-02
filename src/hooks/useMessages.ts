import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface Message {
  id: string;
  message_id: string;
  from_wa_id: string;
  to_wa_id: string;
  type: string;
  body: string;
  timestamp: string;
  customer_id: string;
  agent_id?: string;
  agent_name?: string;
  sender_type?: string;
  agent_role?: string;
}

export function useMessages(waId: string | undefined, peer?: string | null) {
  const queryClient = useQueryClient();

  const { data: messages, isLoading, error, refetch } = useQuery({
    queryKey: ['messages', waId, peer],
    queryFn: async () => {
      // Build URL with optional peer parameter
      let url = `/message/chat/${waId}`;
      if (peer) {
        url += `?peer=${peer}`;
      }
      const response = await api.get(url);
      const newMessages = response.data;
      
      if (newMessages && newMessages.length > 0) {
        // Get the latest message
        const latestMessage = newMessages[newMessages.length - 1];
        
        // Update the customers list to reflect the new message
        queryClient.setQueryData(['customers'], (oldData: any) => {
          if (!oldData) return oldData;
          
          // Find the customer with this wa_id
          const customerIndex = oldData.findIndex((c: any) => c.wa_id === waId);
          if (customerIndex === -1) return oldData;

          // Create a new array with the updated customer
          const newData = [...oldData];
          newData[customerIndex] = {
            ...newData[customerIndex],
            last_message: {
              body: latestMessage.body,
              timestamp: latestMessage.timestamp
            }
          };

          // Move the customer to the top
          const customer = newData.splice(customerIndex, 1)[0];
          return [customer, ...newData];
        });
      }
      
      return newMessages;
    },
    enabled: !!waId,
    // Refetch when peer changes to ensure we get messages for the correct business number
    refetchOnMount: true,
    staleTime: 0, // Always consider data stale so it refetches when peer changes
  });

  return { messages, isLoading, error, refetch };
} 