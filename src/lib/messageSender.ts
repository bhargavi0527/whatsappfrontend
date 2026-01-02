import { api } from './api';

/**
 * Interface for sending WhatsApp messages with all supported fields
 */
export interface SendMessageParams {
  // Required fields
  peer: string; // Business number (e.g., "917617613030")
  wa_id: string; // Recipient WhatsApp ID (e.g., "918309866859")
  type: 'text' | 'image' | 'document' | 'video' | 'interactive' | 'location' | 'template' | 'flow';

  // Common optional fields
  body?: string;
  file?: File;
  language?: string; // Default: "en_US"

  // Location fields
  latitude?: string;
  longitude?: string;
  location_name?: string;
  location_address?: string;

  // Template fields
  template_name?: string;
  template_params?: string; // Comma-separated or CSV format
  template_auto_fix?: boolean;
  template_header_params?: number;
  template_body_expected?: number;
  template_enforce_count?: boolean;
  template_media_id?: string;

  // Flow fields
  flow_id?: string;
  flow_cta?: string; // Default: "Provide Address"
  flow_token?: string;
  flow_payload_json?: string; // JSON string for flow action payload
}

/**
 * Sends a WhatsApp message with all supported fields
 * This function handles all message types including text, media, templates, flows, and locations
 * 
 * @param params - Message parameters
 * @returns Promise with the API response
 */
export async function sendWhatsAppMessage(params: SendMessageParams) {
  const formData = new FormData();

  // Required fields
  formData.append('peer', params.peer);
  formData.append('wa_id', params.wa_id);
  formData.append('type', params.type);

  // Common fields
  if (params.body) {
    formData.append('body', params.body);
  }

  if (params.file) {
    formData.append('file', params.file);
  }

  if (params.language) {
    formData.append('language', params.language);
  }

  // Location fields
  if (params.latitude) {
    formData.append('latitude', params.latitude);
  }

  if (params.longitude) {
    formData.append('longitude', params.longitude);
  }

  if (params.location_name) {
    formData.append('location_name', params.location_name);
  }

  if (params.location_address) {
    formData.append('location_address', params.location_address);
  }

  // Template fields
  if (params.template_name) {
    formData.append('template_name', params.template_name);
  }

  if (params.template_params) {
    formData.append('template_params', params.template_params);
  }

  if (params.template_auto_fix !== undefined) {
    formData.append('template_auto_fix', String(params.template_auto_fix));
  }

  if (params.template_header_params !== undefined) {
    formData.append('template_header_params', String(params.template_header_params));
  }

  if (params.template_body_expected !== undefined) {
    formData.append('template_body_expected', String(params.template_body_expected));
  }

  if (params.template_enforce_count !== undefined) {
    formData.append('template_enforce_count', String(params.template_enforce_count));
  }

  if (params.template_media_id) {
    formData.append('template_media_id', params.template_media_id);
  }

  // Flow fields
  if (params.flow_id) {
    formData.append('flow_id', params.flow_id);
  }

  if (params.flow_cta) {
    formData.append('flow_cta', params.flow_cta);
  }

  if (params.flow_token) {
    formData.append('flow_token', params.flow_token);
  }

  if (params.flow_payload_json) {
    formData.append('flow_payload_json', params.flow_payload_json);
  }

  try {
    const response = await api.post('/secret/send-message', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  } catch (error: any) {
    const errorMessage = error?.response?.data?.detail || error?.response?.data?.error || error?.message || 'Failed to send message';
    throw new Error(errorMessage);
  }
}

/**
 * Helper function to send a flow message
 * This is a convenience wrapper around sendWhatsAppMessage for flow messages
 */
export async function sendFlowMessage(
  peer: string,
  wa_id: string,
  flow_id: string,
  options?: {
    body?: string;
    flow_cta?: string;
    flow_token?: string;
    flow_payload?: Record<string, any>; // Will be converted to JSON string
  }
) {
  return sendWhatsAppMessage({
    peer,
    wa_id,
    type: 'flow',
    flow_id,
    body: options?.body,
    flow_cta: options?.flow_cta || 'Provide Address',
    flow_token: options?.flow_token,
    flow_payload_json: options?.flow_payload ? JSON.stringify(options.flow_payload) : undefined,
  });
}

/**
 * Helper function to send a text message
 */
export async function sendTextMessage(
  peer: string,
  wa_id: string,
  body: string
) {
  return sendWhatsAppMessage({
    peer,
    wa_id,
    type: 'text',
    body,
  });
}

/**
 * Helper function to send a template message
 */
export async function sendTemplateMessage(
  peer: string,
  wa_id: string,
  template_name: string,
  options?: {
    language?: string;
    template_params?: string;
    template_header_params?: number;
    template_body_expected?: number;
    template_media_id?: string;
  }
) {
  return sendWhatsAppMessage({
    peer,
    wa_id,
    type: 'template',
    template_name,
    language: options?.language || 'en_US',
    template_params: options?.template_params,
    template_header_params: options?.template_header_params,
    template_body_expected: options?.template_body_expected,
    template_media_id: options?.template_media_id,
    template_auto_fix: true,
    template_enforce_count: true,
  });
}

