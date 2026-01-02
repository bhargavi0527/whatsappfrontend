# WhatsApp Message Sending Guide

This guide explains how to send WhatsApp messages from the frontend using the new message sending utilities.

## Overview

The frontend now includes a comprehensive message sending system that supports all message types:
- Text messages
- Media messages (images, videos, documents)
- Template messages
- Flow messages (WhatsApp Flows)
- Location messages
- Interactive messages (catalogues)

## Quick Start

### 1. Using the Utility Function

Import the utility function:

```typescript
import { sendWhatsAppMessage, sendFlowMessage, sendTextMessage, sendTemplateMessage } from '@/lib/messageSender';
```

### 2. Sending a Flow Message (Example from your curl command)

```typescript
import { sendFlowMessage } from '@/lib/messageSender';

// Example: Send a flow message matching your curl command
await sendFlowMessage(
  '917617613030', // peer (business number)
  '918309866859', // wa_id (recipient)
  'string', // flow_id
  {
    body: 'stringasdfg',
    flow_cta: 'Provide Address',
    flow_token: 'string',
    flow_payload: { /* your payload object */ }
  }
);
```

### 3. Sending a Text Message

```typescript
import { sendTextMessage } from '@/lib/messageSender';

await sendTextMessage(
  '917617613030', // peer
  '918309866859', // wa_id
  'Hello, this is a test message' // body
);
```

### 4. Sending a Template Message

```typescript
import { sendTemplateMessage } from '@/lib/messageSender';

await sendTemplateMessage(
  '917617613030', // peer
  '918309866859', // wa_id
  'template_name', // template_name
  {
    language: 'en_US',
    template_params: 'param1,param2,param3',
    template_header_params: 0,
    template_body_expected: 3,
    template_media_id: 'optional_media_id'
  }
);
```

### 5. Using the Full sendWhatsAppMessage Function

For complete control over all fields:

```typescript
import { sendWhatsAppMessage } from '@/lib/messageSender';

await sendWhatsAppMessage({
  peer: '917617613030',
  wa_id: '918309866859',
  type: 'flow', // or 'text', 'template', 'image', 'video', 'document', 'location', 'interactive'
  body: 'stringasdfg',
  flow_id: 'string',
  flow_cta: 'Provide Address',
  flow_token: 'string',
  flow_payload_json: JSON.stringify({ key: 'value' }),
  // ... other optional fields
});
```

## UI Components

### Flow Dialog

The Flow Dialog component is now integrated into the chat input box. To use it:

1. Click the paperclip icon in the chat input
2. Select "Flow" from the dropdown menu
3. Fill in the required fields:
   - Flow ID (required)
   - Message Body (optional)
   - Flow CTA Button Text (default: "Provide Address")
   - Flow Token (optional)
   - Flow Payload JSON (optional)

### Using Flow Dialog Programmatically

```typescript
import FlowDialog from '@/components/Chat/FlowDialog';

<FlowDialog
  open={isOpen}
  onOpenChange={setIsOpen}
  waId="918309866859"
  peer="917617613030"
  onFlowSent={() => {
    // Callback when flow is sent successfully
    console.log('Flow sent!');
  }}
/>
```

## Complete Example: Matching Your Curl Command

Here's how to replicate your exact curl command in TypeScript:

```typescript
import { sendWhatsAppMessage } from '@/lib/messageSender';

const result = await sendWhatsAppMessage({
  peer: '917617613030',
  wa_id: '918309866859',
  type: 'flow', // Note: your curl shows type=text, but it should be 'flow' for flow messages
  body: 'stringasdfg',
  flow_id: 'string',
  flow_cta: 'Provide Address',
  flow_token: 'string',
  flow_payload_json: 'string', // or JSON.stringify({...})
  language: 'en_US',
  // Optional template fields (not needed for flow, but included in your curl)
  template_auto_fix: false,
  template_params: 'string',
  template_header_params: 0,
  template_body_expected: 0,
  template_enforce_count: false,
  template_name: 'string',
  template_media_id: 'string',
  // Optional location fields (not needed for flow, but included in your curl)
  location_address: 'string',
  latitude: 'string',
  longitude: 'string',
  location_name: 'string',
});

console.log('Message sent:', result);
```

## Error Handling

All functions throw errors that you should catch:

```typescript
try {
  await sendFlowMessage(peer, waId, flowId, options);
  toast.success('Flow sent successfully!');
} catch (error: any) {
  console.error('Error sending flow:', error);
  toast.error(error.message || 'Failed to send flow message');
}
```

## Available Business Numbers (Peers)

Based on your backend configuration:
- `917617613030`
- `918297882978`
- `917729992376`

Make sure to use the correct peer number for the business account you want to send from.

## Notes

1. **Peer is Required**: The `peer` parameter (business number) is required for all message types. It determines which WhatsApp Business account the message is sent from.

2. **Flow Messages**: When sending flow messages, the `type` should be `'flow'`, not `'text'`. The backend will handle converting it to an interactive message with flow type.

3. **Flow Payload**: The `flow_payload_json` should be a JSON string. You can use `JSON.stringify()` to convert an object to a string.

4. **Template Parameters**: Template parameters can be provided as a comma-separated string or in CSV format.

5. **File Uploads**: For media messages, pass the File object directly to the `file` parameter.

## Integration with Existing Components

The message sending utilities are already integrated into:
- `input-box.tsx` - Main chat input component with Flow dialog
- `ChatWindow.tsx` - Can be updated to use the new utilities

You can use these utilities anywhere in your frontend code where you need to send WhatsApp messages.

