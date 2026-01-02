import axios from 'axios';

const BASE_URL = 'https://whatsapp.olivaclinic.com'
// Create axios instance with default config
export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized - token might be expired
    if (error.response?.status === 401) {
      console.warn('API 401 Unauthorized - Token may be expired. Please log in again.');
      // Optionally redirect to login or refresh token
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/') {
        // Only redirect if not already on login page
        localStorage.removeItem('access_token');
        // Don't auto-redirect, let user handle it
      }
    }
    
    // Log errors for debugging
    if (error.response) {
      console.error('API Error Response:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        url: error.config?.url,
      });
    } else if (error.request) {
      console.error('API Error Request:', error.request);
    } else {
      console.error('API Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Auth related API calls
export const authApi = {
  login: async (username: string, password: string) => {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);
    formData.append('grant_type', 'password');
    formData.append('scope', '');
    formData.append('client_id', 'adipisicing cupidatat');
    formData.append('client_secret', 'sunt conseq');

    const response = await api.post('/token', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get('/user/me');
    return response.data;
  },

  signup: async (userData: SignUpData): Promise<SignUpResponse> => {
    const response = await api.post('/user/', userData);
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('access_token');
  },
};

// Types
export interface SignUpData {
  username: string;
  password: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
}

export interface SignUpResponse {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
}

// User management API calls
export interface CreateUserData {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  role: string;
  password: string;
}

export interface UserResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  role: string;
  created_at: string;
  updated_at: string;
}

export const userApi = {
  createUser: async (userData: CreateUserData): Promise<UserResponse> => {
    try {
      const response = await api.post('/user/', userData);
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
      throw new Error('Failed to create user');
    }
  },

  getUsers: async (params?: { skip?: number; limit?: number; search?: string; organization_id?: string }): Promise<{ items: UserResponse[]; total: number; skip: number; limit: number }> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.skip !== undefined) queryParams.append('skip', params.skip.toString());
      if (params?.limit !== undefined) queryParams.append('limit', params.limit.toString());
      if (params?.search) queryParams.append('search', params.search);
      if (params?.organization_id) queryParams.append('organization_id', params.organization_id);
      
      const queryString = queryParams.toString();
      const url = queryString ? `/user/?${queryString}` : '/user/';
      const response = await api.get(url);
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
      throw new Error('Failed to fetch users');
    }
  }
};

// Template management API calls
export interface Template {
  template_body: {
    name: string;
    language: { code: string };
    components: any[];
  };
  template_vars: Record<string, string>;
  template_name: string;
}

export const templatesApi = {
  getTemplates: async (): Promise<Template[]> => {
    try {
      const response = await api.get('/templates/');
      return response.data;
    } catch (error: any) {
      throw new Error('Failed to fetch templates');
    }
  },
  deleteTemplate: async (template_name: string): Promise<any> => {
    try {
      const response = await api.delete(`/templates/`, {
        params: { template_name },
        headers: { accept: 'application/json' },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete template');
    }
  },
};

// Routing management API calls
export interface RoutingMaterial {
  id: number;
  materialName: string;
  user?: string;
  team?: string;
}

export const routingApi = {
  getRouting: async (): Promise<RoutingMaterial[]> => {
    try {
      const response = await api.get('/automation/routing');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch routing');
    }
  },
  createRouting: async (data: Partial<RoutingMaterial>): Promise<RoutingMaterial> => {
    try {
      const response = await api.post('/automation/routing', data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to create routing');
    }
  },
  updateRouting: async (id: number, data: Partial<RoutingMaterial>): Promise<RoutingMaterial> => {
    try {
      const response = await api.put(`/automation/routing/${id}`, data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update routing');
    }
  },
  deleteRouting: async (id: number): Promise<void> => {
    try {
      await api.delete(`/automation/routing/${id}`);
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete routing');
    }
  },
};

// Reply Material management API calls
export interface ReplyMaterial {
  id: number;
  type: string;
  title: string;
  content: string;
  preview: string;
}

export const replyMaterialApi = {
  getMaterials: async (): Promise<ReplyMaterial[]> => {
    try {
      const response = await api.get('/automation/materials');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch reply materials');
    }
  },
  createMaterial: async (data: Omit<ReplyMaterial, 'id'>): Promise<ReplyMaterial> => {
    try {
      const response = await api.post('/automation/materials', data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to create reply material');
    }
  },
  updateMaterial: async (id: number, data: Partial<ReplyMaterial>): Promise<ReplyMaterial> => {
    try {
      const response = await api.put(`/automation/materials/${id}`, data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update reply material');
    }
  },
  deleteMaterial: async (id: number): Promise<void> => {
    try {
      await api.delete(`/automation/materials/${id}`);
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete reply material');
    }
  },
};

// Keyword Actions API
export interface Keyword {
  id: string;
  matching_type: string;
  trigger_count: number;
  terms: { id?: string; value: string }[];
  replies: { id?: string; material_id: string }[];
}

export const keywordApi = {
  getKeywords: async (): Promise<Keyword[]> => {
    const response = await api.get('/automation/keywords');
    return response.data;
  },
  createKeyword: async (data: Omit<Keyword, 'id' | 'trigger_count'>): Promise<Keyword> => {
    const response = await api.post('/automation/keywords', data);
    return response.data;
  },
  updateKeyword: async (id: string, data: Partial<Keyword>): Promise<Keyword> => {
    const response = await api.put(`/automation/keywords/${id}`, data);
    return response.data;
  },
  deleteKeyword: async (id: string): Promise<void> => {
    await api.delete(`/automation/keywords/${id}`);
  },
};

// Keyword Reply Association API
export interface KeywordReply {
  id?: string;
  keyword_id: string;
  material_id: string;
}

export const keywordReplyApi = {
  // Get all keyword-reply associations (optional, if backend supports it)
  getKeywordReplies: async (): Promise<KeywordReply[]> => {
    const response = await api.get('/automation/keyword-replies');
    return response.data;
  },
  // Add associations (bulk or single)
  addKeywordReplies: async (keyword_id: string, material_ids: string[]): Promise<any> => {
    // Backend expects: { keyword_id, material_ids: [id, ...] }
    const response = await api.post('/automation/keyword-replies', { keyword_id, material_ids });
    return response.data;
  },
  // Remove a single association
  deleteKeywordReply: async (id: string): Promise<void> => {
    await api.delete(`/automation/keyword-replies/${id}`);
  },
};

// Quick replies API
export interface QuickReply {
  id: string;
  title: string;
  content: string;
  category?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuickReplyListResponse {
  items: QuickReply[];
  total: number;
}

export const quickReplyApi = {
  list: async (category?: string): Promise<QuickReplyListResponse> => {
    const response = await api.get('/quick-replies/', {
      params: category ? { category } : undefined,
    });
    return response.data;
  },
  create: async (payload: { title: string; content: string; category?: string | null }): Promise<QuickReply> => {
    const response = await api.post('/quick-replies/', payload);
    return response.data;
  },
  delete: async (id: string): Promise<void> => {
    await api.delete(`/quick-replies/${id}`);
  },
};

// Media upload API
export const mediaApi = {
  uploadMedia: async (file: File): Promise<{ id: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/media/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to upload media');
    }
  },
};

// Campaign Reports API
export interface CampaignReport {
  id: string;
  name: string;
  description: string;
  type: string;
  created_at: string;
  created_by: string;
  total_recipients: number;
  success_count: number;
  failure_count: number;
  pending_count: number;
  success_rate: number;
  failure_rate: number;
  pending_rate: number;
  total_cost: number;
  last_triggered: string;
  template_name?: string;
}

export interface CampaignReportsParams {
  from_date?: string;
  to_date?: string;
  type?: string;
  campaign_id?: string;
  search?: string;
}

export const campaignReportsApi = {
  getReports: async (params: CampaignReportsParams = {}): Promise<CampaignReport[]> => {
    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const response = await api.get(`/campaign/reports?${queryParams.toString()}`);
      return response.data || [];
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch campaign reports');
    }
  },

  exportReports: async (params: CampaignReportsParams = {}): Promise<Blob> => {
    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value) queryParams.append(key, value);
      });

      const response = await api.get(`/campaign/reports/export?${queryParams.toString()}`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to export campaign reports');
    }
  },
};

// Flow Logs API
export interface FlowLog {
  id: string;
  created_at: string;
  flow_type: string;
  name: string | null;
  step: string | null;
  status_code: number | null;
  wa_id: string | null;
  description: string | null;
  response_json: string | null;
  log_type?: string; // Optional: "flow" or "message" to distinguish log sources
}

export interface FlowLogsParams {
  flow_type?: string;
  wa_id?: string;
  step?: string;
  status_code?: number;
  date_from?: string;
  date_to?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface FlowLogsResponse {
  success: boolean;
  total: number;
  page: number;
  limit: number;
  data: FlowLog[];
}

export interface LeadCountSummary {
  total_leads: number;
  unique_customers: number;
}

export interface LeadCountsResponse {
  success: boolean;
  overall: LeadCountSummary;
  treatment: LeadCountSummary;
  lead_appointment: LeadCountSummary;
}

export interface CompletionCounts {
  success: boolean;
  treatment: {
    total: number;
    completed: number;
    followups: number;
    pending: number;
  };
  lead_appointment: {
    total: number;
    completed: number;
    followups: number;
    pending: number;
  };
}

export interface LeadStatistics {
  success: boolean;
  total_leads_pushed: number;  // Exact count of leads pushed to Zoho
  duplicates: number;
  errors: number;
  followups: number;
  completed: number;
  leads_generated: number;  // followups + completed
}

export const flowLogsApi = {
  getLogs: async (params: FlowLogsParams = {}): Promise<FlowLogsResponse> => {
    try {
      const queryParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });

      const response = await api.get(`/api/flow-logs?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch flow logs');
    }
  },

  getCompletionCounts: async (dateFrom?: string, dateTo?: string): Promise<CompletionCounts> => {
    try {
      const queryParams = new URLSearchParams();
      if (dateFrom) queryParams.append('date_from', dateFrom);
      if (dateTo) queryParams.append('date_to', dateTo);

      const response = await api.get(`/api/flow-logs/completion-counts?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch completion counts');
    }
  },

  getLeadCounts: async (params: { date_from?: string; date_to?: string } = {}): Promise<LeadCountsResponse> => {
    try {
      const response = await api.get('/api/flow-logs/lead-counts', { params });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
      throw new Error('Failed to fetch lead counts');
    }
  },

  exportPushedLeads: async (params: { flow_type?: string; date_from?: string; date_to?: string } = {}): Promise<Blob> => {
    try {
      const response = await api.get('/api/flow-logs/export-pushed-leads', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          throw new Error(parsed.detail || 'Failed to export pushed leads');
        } catch {
          throw new Error('Failed to export pushed leads');
        }
      }
      throw new Error(error.message || 'Failed to export pushed leads');
    }
  },

  exportNonPushedLeads: async (params: { flow_type?: string; date_from?: string; date_to?: string } = {}): Promise<Blob> => {
    try {
      const response = await api.get('/api/flow-logs/export-non-pushed-leads', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          throw new Error(parsed.detail || 'Failed to export non-pushed leads');
        } catch {
          throw new Error('Failed to export non-pushed leads');
        }
      }
      throw new Error(error.message || 'Failed to export non-pushed leads');
    }
  },

  exportChatsWithoutPush: async (params: { date_from?: string; date_to?: string } = {}): Promise<Blob> => {
    try {
      const response = await api.get('/api/flow-logs/export-chats-without-push', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          throw new Error(parsed.detail || 'Failed to export chats without push');
        } catch {
          throw new Error('Failed to export chats without push');
        }
      }
      throw new Error(error.message || 'Failed to export chats without push');
    }
  },

  exportAllLeads: async (params: { flow_type?: string; date_from?: string; date_to?: string } = {}): Promise<Blob> => {
    try {
      const response = await api.get('/api/flow-logs/export-all-leads', {
        params,
        responseType: 'blob',
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          throw new Error(parsed.detail || 'Failed to export all leads');
        } catch {
          throw new Error('Failed to export all leads');
        }
      }
      throw new Error(error.message || 'Failed to export all leads');
    }
  },

  getLeadStatistics: async (params: { date_from?: string; date_to?: string } = {}): Promise<LeadStatistics> => {
    try {
      const response = await api.get('/api/flow-logs/lead-statistics', { params });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
      throw new Error('Failed to fetch lead statistics');
    }
  },

  getLastStep: async (waId: string, flowType: string = 'lead_appointment'): Promise<{ success: boolean; last_step: string | null; step_name?: string; reached_at?: string; customer_name?: string }> => {
    try {
      const response = await api.get(`/api/flow-logs/last-step/${waId}`, { params: { flow_type: flowType } });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      }
      throw new Error('Failed to fetch last step');
    }
  },
}; 

// Flow routing & builder API
export interface BusinessFlowRoute {
  id: string;
  phone_number_id: string;
  display_number: string;
  display_digits?: string | null;
  flow_key: string;
  flow_name: string;
  description?: string | null;
  priority: number;
  is_enabled: boolean;
  is_live_now?: boolean;
  auto_window_active?: boolean;
  auto_enable_from?: string | null;
  auto_enable_to?: string | null;
  auto_enable_from_ist?: string | null;
  auto_enable_to_ist?: string | null;
  created_at?: string | null;
  created_at_ist?: string | null;
  updated_at?: string | null;
  updated_at_ist?: string | null;
}

export interface FlowRoutesResponse {
  success: boolean;
  data: BusinessFlowRoute[];
  counts: {
    total: number;
    enabled: number;
    disabled: number;
  };
}

export interface FlowRouteUpdatePayload {
  is_enabled?: boolean;
  auto_enable_from?: string | null;
  auto_enable_to?: string | null;
  clear_schedule?: boolean;
}

interface FlowDefinitionPayload {
  name: string;
  definition: Record<string, unknown>;
}

const FLOW_BUILDER_STORAGE_KEY = 'flow:builder:remote';

export const flowsApi = {
  listRoutes: async (): Promise<FlowRoutesResponse> => {
    const response = await api.get('/flow/routes');
    return response.data;
  },
  updateRoute: async (flowId: string, payload: FlowRouteUpdatePayload): Promise<BusinessFlowRoute> => {
    const response = await api.patch(`/flow/routes/${flowId}`, payload);
    return response.data?.data ?? response.data;
  },
  toggleRoute: async (flowId: string, isEnabled: boolean): Promise<BusinessFlowRoute> => {
    return flowsApi.updateRoute(flowId, { is_enabled: isEnabled });
  },
  save: async (payload: FlowDefinitionPayload): Promise<{ success: boolean }> => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(FLOW_BUILDER_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch (error) {
      console.warn('flowsApi.save local storage fallback failed', error);
    }
    return { success: true };
  },
  get: async (_name: string): Promise<FlowDefinitionPayload | null> => {
    if (typeof window === 'undefined') {
      return null;
    }
    try {
      const stored = localStorage.getItem(FLOW_BUILDER_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.warn('flowsApi.get local storage fallback failed', error);
      return null;
    }
  },
};

// Campaign Management API with pagination
export interface CampaignJobStats {
  total: number;
  success: number;
  failure: number;
  pending: number;
}

export interface CampaignJobStatus {
  target_id: string;
  phone_number: string;
  status: 'success' | 'failure' | 'pending';
  error_message?: string | null;
}

export interface CampaignJob {
  id: string;
  campaign_id: string;
  created_at: string;
  last_attempted_by?: string;
  last_triggered_time?: string;
  statuses?: CampaignJobStatus[];
  stats?: CampaignJobStats;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  type: string;
  content: any;
  customer_ids: string[];
  created_at: string;
  updated_at?: string;
  created_by: string;
  updated_by?: string;
  total_recipients?: number;
  recipients_count?: number;
  campaign_cost_type?: string;
  total_cost?: number;
  customers?: any[];
  recipients?: any[];
  customers_count?: number;
  jobs?: CampaignJob[];
}

export interface PaginatedCampaignResponse {
  items: Campaign[];
  total: number;
  skip: number;
  limit: number;
}

export interface CampaignParams {
  skip?: number;
  limit?: number;
  search?: string;
  organization_id?: string;
}

export interface CampaignRecipient {
  id: string;
  campaign_id: string;
  customer_id: string;
  wa_id: string;
  name: string;
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
  created_at: string;
  updated_at?: string;
}

export interface CampaignLog {
  id: string;
  campaign_id: string;
  job_id: string;
  recipient_id: string;
  wa_id: string;
  status: 'success' | 'failure' | 'pending';
  error_message?: string;
  created_at: string;
  updated_at?: string;
}

export interface PaginatedCampaignRecipientsResponse {
  items: CampaignRecipient[];
  total: number;
  skip: number;
  limit: number;
}

export interface PaginatedCampaignLogsResponse {
  items: CampaignLog[];
  total: number;
  skip: number;
  limit: number;
}

export const campaignApi = {
  // List campaigns with pagination and search
  getCampaigns: async (params: CampaignParams = {}): Promise<PaginatedCampaignResponse> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.skip !== undefined) queryParams.append('skip', params.skip.toString());
      if (params.limit !== undefined) queryParams.append('limit', params.limit.toString());
      if (params.search) queryParams.append('search', params.search);
      if (params.organization_id) queryParams.append('organization_id', params.organization_id);

      const response = await api.get(`/campaign/list?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch campaigns');
    }
  },

  // Get campaign recipients with pagination and status filter
  getCampaignRecipients: async (
    campaignId: string, 
    params: { skip?: number; limit?: number; status?: string } = {}
  ): Promise<PaginatedCampaignRecipientsResponse> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.skip !== undefined) queryParams.append('skip', params.skip.toString());
      if (params.limit !== undefined) queryParams.append('limit', params.limit.toString());
      if (params.status) queryParams.append('status', params.status);

      const response = await api.get(`/campaign/${campaignId}/recipients?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch campaign recipients');
    }
  },

  // Get campaign logs with pagination and status filter
  getCampaignLogs: async (
    campaignId: string,
    params: { skip?: number; limit?: number; status?: string } = {}
  ): Promise<PaginatedCampaignLogsResponse> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.skip !== undefined) queryParams.append('skip', params.skip.toString());
      if (params.limit !== undefined) queryParams.append('limit', params.limit.toString());
      if (params.status) queryParams.append('status', params.status);

      const response = await api.get(`/campaign/${campaignId}/logs?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch campaign logs');
    }
  },

  // Create campaign
  createCampaign: async (campaignData: Omit<Campaign, 'id' | 'created_at' | 'updated_at'>): Promise<Campaign> => {
    try {
      const response = await api.post('/campaign/', campaignData);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to create campaign');
    }
  },

  // Update campaign
  updateCampaign: async (id: string, campaignData: Partial<Campaign>): Promise<Campaign> => {
    try {
      const response = await api.put(`/campaign/${id}`, campaignData);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update campaign');
    }
  },

  // Delete campaign
  deleteCampaign: async (id: string): Promise<void> => {
    try {
      await api.delete(`/campaign/${id}`);
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete campaign');
    }
  },

  // Run campaign
  runCampaign: async (id: string): Promise<void> => {
    try {
      await api.post(`/campaign/run/${id}`);
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to run campaign');
    }
  },

  // Get single campaign
  getCampaign: async (id: string): Promise<Campaign> => {
    try {
      const response = await api.get(`/campaign/${id}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch campaign');
    }
  },
};

// Analytics API endpoints
export interface DashboardData {
  customers: {
    today: number;
    week: number;
    month: number;
    total: number;
  };
  leads: {
    today: number;
    week: number;
    month: number;
    total: number;
  };
  campaigns: {
    today: number;
    week: number;
    month: number;
    total: number;
  };
  orders: {
    today: number;
    week: number;
    month: number;
    total: number;
  };
  messages: {
    today: number;
    week: number;
    month: number;
    total: number;
  };
}

export interface LeadAnalytics {
  total_leads: number;
  source_breakdown: {
    Facebook: number;
    WhatsApp: number;
    'Business Listing': number;
  };
  city_breakdown: Array<{ city: string; count: number }>;
  concern_breakdown: Array<{ concern: string; count: number }>;
  daily_trend: Array<{ date: string; count: number }>;
  hourly_distribution: Array<{ hour: number; count: number }>;
}

export interface CampaignAnalytics {
  total_campaigns: number;
  active_campaigns: number;
  completed_campaigns: number;
  total_recipients: number;
  success_rate: number;
  failure_rate: number;
  total_cost: number;
  campaign_performance: Array<{
    campaign_name: string;
    recipients: number;
    success_rate: number;
    cost: number;
  }>;
}

export interface FlowAnalytics {
  treatment_flow: {
    total: number;
    completed: number;
    followups: number;
    pending: number;
    completion_rate: number;
    step_breakdown: Array<{
      step: string;
      count: number;
      dropoff_rate: number;
    }>;
  };
  lead_appointment_flow: {
    total: number;
    completed: number;
    followups: number;
    pending: number;
    completion_rate: number;
    step_breakdown: Array<{
      step: string;
      count: number;
      dropoff_rate: number;
    }>;
  };
}

export interface OrderAnalytics {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
  payment_methods: Array<{ method: string; count: number; amount: number }>;
  daily_revenue: Array<{ date: string; revenue: number; orders: number }>;
}

export interface MessageAnalytics {
  total_messages: number;
  incoming_messages: number;
  outgoing_messages: number;
  average_response_time: number;
  daily_messages: Array<{ date: string; incoming: number; outgoing: number }>;
  peak_hours: Array<{ hour: number; count: number }>;
}

export interface AgentAnalytics {
  total_agents: number;
  active_agents: number;
  agent_performance: Array<{
    agent_name: string;
    chats_handled: number;
    average_response_time: number;
    resolution_time: number;
    customer_satisfaction: number;
  }>;
}

export interface FunnelAnalytics {
  total_leads: number;
  steps: Array<{
    step_name: string;
    count: number;
    conversion_rate: number;
    dropoff_rate: number;
  }>;
  overall_conversion_rate: number;
}

export const analyticsApi = {
  // Dashboard overview with all key metrics
  getDashboard: async (params: { date_from?: string; date_to?: string } = {}): Promise<DashboardData> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/dashboard?${queryParams.toString()}`);
      const payload = response.data || {};
      const summary = payload.summary || payload;

      const normalize = (section: any) => ({
        today: Number(section?.today ?? 0),
        week: Number((section?.week ?? section?.this_week) ?? 0),
        month: Number((section?.month ?? section?.this_month) ?? 0),
        total: Number(section?.total ?? 0),
      });

      return {
        customers: normalize(summary.customers),
        leads: normalize(summary.leads),
        campaigns: normalize(summary.campaigns),
        orders: normalize(summary.orders),
        messages: normalize(summary.messages),
      };
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch dashboard data');
    }
  },

  // Customer analytics
  getCustomers: async (params: { date_from?: string; date_to?: string } = {}): Promise<any> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/customers?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch customer analytics');
    }
  },

  // Lead analytics
  getLeads: async (params: { date_from?: string; date_to?: string } = {}): Promise<LeadAnalytics> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/leads?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch lead analytics');
    }
  },

  // Campaign analytics
  getCampaigns: async (params: { date_from?: string; date_to?: string } = {}): Promise<CampaignAnalytics> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/campaigns?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch campaign analytics');
    }
  },

  // Flow analytics
  getFlows: async (params: { date_from?: string; date_to?: string } = {}): Promise<FlowAnalytics> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/flows?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch flow analytics');
    }
  },

  // Order analytics
  getOrders: async (params: { date_from?: string; date_to?: string } = {}): Promise<OrderAnalytics> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/orders?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch order analytics');
    }
  },

  // Message analytics
  getMessages: async (params: { date_from?: string; date_to?: string } = {}): Promise<MessageAnalytics> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/messages?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch message analytics');
    }
  },

  // Agent analytics
  getAgents: async (params: { date_from?: string; date_to?: string } = {}): Promise<AgentAnalytics> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/agents?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch agent analytics');
    }
  },

  // Funnel analytics
  getFunnel: async (params: { flow_type?: string; date_from?: string; date_to?: string } = {}): Promise<FunnelAnalytics> => {
    try {
      const queryParams = new URLSearchParams();
      if (params.flow_type) queryParams.append('flow_type', params.flow_type);
      if (params.date_from) queryParams.append('date_from', params.date_from);
      if (params.date_to) queryParams.append('date_to', params.date_to);

      const response = await api.get(`/api/analytics/funnel?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch funnel analytics');
    }
  },
};

// Organizations API
export interface Organization {
  id: string;
  name: string;
  code?: string;
  slug?: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateOrganizationData {
  name: string;
  code?: string;
  slug?: string;
  description?: string;
  is_active?: boolean;
}

export interface UpdateOrganizationData {
  name?: string;
  code?: string;
  slug?: string;
  description?: string;
  is_active?: boolean;
}

export const organizationApi = {
  getOrganizations: async (params?: { 
    skip?: number; 
    limit?: number; 
    search?: string; 
    is_active?: boolean;
    from_date?: string;
    to_date?: string;
  }): Promise<{ items: Organization[]; total: number }> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.skip !== undefined) queryParams.append('skip', params.skip.toString());
      if (params?.limit !== undefined) queryParams.append('limit', params.limit.toString());
      if (params?.search) queryParams.append('search', params.search);
      if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());
      if (params?.from_date) queryParams.append('from_date', params.from_date);
      if (params?.to_date) queryParams.append('to_date', params.to_date);

      const queryString = queryParams.toString();
      const url = queryString ? `/organizations/?${queryString}` : '/organizations/';
      const response = await api.get(url);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch organizations');
    }
  },

  exportOrganizationsCSV: async (params?: {
    search?: string;
    is_active?: boolean;
    from_date?: string;
    to_date?: string;
  }): Promise<Blob> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.search) queryParams.append('search', params.search);
      if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());
      if (params?.from_date) queryParams.append('from_date', params.from_date);
      if (params?.to_date) queryParams.append('to_date', params.to_date);

      const response = await api.get(`/organizations/export/csv?${queryParams.toString()}`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to export organizations');
    }
  },

  getOrganization: async (id: string): Promise<Organization> => {
    try {
      const response = await api.get(`/organizations/${id}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch organization');
    }
  },

  createOrganization: async (data: CreateOrganizationData): Promise<Organization> => {
    try {
      const response = await api.post('/organizations/', data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to create organization');
    }
  },

  updateOrganization: async (id: string, data: UpdateOrganizationData): Promise<Organization> => {
    try {
      const response = await api.patch(`/organizations/${id}`, data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update organization');
    }
  },

  deleteOrganization: async (id: string): Promise<void> => {
    try {
      await api.delete(`/organizations/${id}`);
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete organization');
    }
  },
};

// Roles API
export interface Role {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateRoleData {
  name: string;
  display_name: string;
  description?: string;
  is_active?: boolean;
}

export interface UpdateRoleData {
  display_name?: string;
  description?: string;
  is_active?: boolean;
}

export interface Permission {
  id: string;
  name: string;
  display_name: string;
  module?: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RolePermission {
  permission_id: string;
  can_read: boolean;
  can_write: boolean;
}

export interface PermissionWithAccess {
  permission_id: string;
  permission: Permission;
  can_read: boolean;
  can_write: boolean;
  role_permission_id?: string;
}

export interface RolePermissionsResponse {
  role: Role;
  permissions: PermissionWithAccess[];
}

export interface UpdateRolePermissionsData {
  permissions: RolePermission[];
}

export const roleApi = {
  getRoles: async (params?: { skip?: number; limit?: number; search?: string; is_active?: boolean }): Promise<{ items: Role[]; total: number }> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.skip !== undefined) queryParams.append('skip', params.skip.toString());
      if (params?.limit !== undefined) queryParams.append('limit', params.limit.toString());
      if (params?.search) queryParams.append('search', params.search);
      if (params?.is_active !== undefined) queryParams.append('is_active', params.is_active.toString());

      const response = await api.get(`/roles/?${queryParams.toString()}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch roles');
    }
  },

  getRole: async (id: string): Promise<Role> => {
    try {
      const response = await api.get(`/roles/${id}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch role');
    }
  },

  createRole: async (data: CreateRoleData): Promise<Role> => {
    try {
      const response = await api.post('/roles/', data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to create role');
    }
  },

  updateRole: async (id: string, data: UpdateRoleData): Promise<Role> => {
    try {
      const response = await api.patch(`/roles/${id}`, data);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update role');
    }
  },

  deleteRole: async (id: string): Promise<void> => {
    try {
      await api.delete(`/roles/${id}`);
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete role');
    }
  },

  getRolePermissions: async (roleId: string): Promise<RolePermissionsResponse> => {
    try {
      const response = await api.get(`/roles/${roleId}/permissions/with-all`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch role permissions');
    }
  },

  updateRolePermissions: async (roleId: string, data: UpdateRolePermissionsData): Promise<void> => {
    try {
      await api.put(`/roles/${roleId}/permissions`, data);
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update role permissions');
    }
  },

  getAllPermissions: async (): Promise<Permission[]> => {
    try {
      const response = await api.get('/roles/permissions/all');
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to fetch permissions');
    }
  },
};