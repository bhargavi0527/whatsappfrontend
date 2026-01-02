import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

export interface UserData {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  role: string;
  avatar?: string;
  created_at: string;
  updated_at: string;
}

export function useUser(userId: string) {
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/user/${userId}`);
        setUser(response.data);
        setError(null);
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to fetch user data');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchUser();
    }
  }, [userId]);

  const updateUser = async (data: Partial<UserData>) => {
    try {
      setLoading(true);
      const response = await api.put(`/user/${userId}`, data);
      setUser(response.data);
      setError(null);
      return response.data;
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update user');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    loading,
    error,
    updateUser,
  };
} 