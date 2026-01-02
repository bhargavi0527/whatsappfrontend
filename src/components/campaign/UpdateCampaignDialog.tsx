import React, { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api.ts';
import { Input } from '@/components/ui/input.tsx';
import { Textarea } from '@/components/ui/textarea.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Label } from '@/components/ui/label.tsx';
import { Checkbox } from '@/components/ui/checkbox.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.tsx';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table.tsx';
import { toast } from 'sonner';

interface UpdateCampaignDialogProps {
  campaign: any;
  clients: Array<{ id: string; name: string; wa_id: string }>;
  onClose: () => void;
  onUpdated: (campaign: any) => void;
}

export default function UpdateCampaignDialog({ campaign, clients, onClose, onUpdated }: UpdateCampaignDialogProps) {
  const [name, setName] = useState(campaign.name || '');
  const [description, setDescription] = useState(campaign.description || '');
  const [selectedClientIds, setSelectedClientIds] = useState<Set<string>>(new Set((campaign.customers || []).map((c: any) => c.id)));
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  // Theme
  const logoColor = '#00b2b8';
  const logoColorHover = '#00949a';

  // Template params editor (for template type only)
  const isTemplate = campaign.type === 'template';
  const [language, setLanguage] = useState(campaign.content?.language || 'en_US');
  const [headerMediaId, setHeaderMediaId] = useState<string>('');
  const [bodyParam, setBodyParam] = useState<string>('');

  // Ensure we have full campaign details (customers, full content) before editing
  useEffect(() => {
    let cancelled = false;
    const maybeFetch = async () => {
      const missingCustomers = !Array.isArray(campaign.customers) || campaign.customers.length === 0;
      const missingComponents = !campaign.content || !Array.isArray(campaign.content.components);
      if (!missingCustomers && !missingComponents) {
        return;
      }
      setLoading(true);
      try {
        const res = await api.get(`/campaign/${campaign.id}`);
        const full = res.data || {};
        if (cancelled) return;
        // Update fields from full
        setName(full.name || '');
        setDescription(full.description || '');
        setSelectedClientIds(new Set((full.customers || []).map((c: any) => c.id)));
        if (isTemplate) {
          setLanguage(full.content?.language || language);
          const comps = full.content?.components || [];
          const header = comps.find((c: any) => (c.type || '').toUpperCase() === 'HEADER');
          const body = comps.find((c: any) => (c.type || '').toUpperCase() === 'BODY');
          const mediaId = header?.parameters?.[0]?.image?.id || '';
          setHeaderMediaId(mediaId || '');
          const bodyText = body?.parameters?.[0]?.text || '';
          setBodyParam(bodyText || '');
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    maybeFetch();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.id]);

  useEffect(() => {
    if (!isTemplate) return;
    // Prefill from provided campaign object as a baseline
    const comps = campaign.content?.components || [];
    const header = comps.find((c: any) => (c.type || '').toUpperCase() === 'HEADER');
    const body = comps.find((c: any) => (c.type || '').toUpperCase() === 'BODY');
    const mediaId = header?.parameters?.[0]?.image?.id || '';
    if (mediaId) setHeaderMediaId(mediaId);
    const bodyText = body?.parameters?.[0]?.text || '';
    if (bodyText) setBodyParam(bodyText);
  }, [campaign, isTemplate]);

  const toggleClient = (id: string) => {
    setSelectedClientIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: any = {
        name,
        description,
        customer_ids: Array.from(selectedClientIds),
        type: campaign.type,
        campaign_cost_type: campaign.campaign_cost_type,
      };
      if (isTemplate) {
        payload.content = {
          name: campaign.content?.name || campaign.content?.template_name,
          language,
          components: [
            headerMediaId
              ? {
                  type: 'header',
                  parameters: [
                    {
                      type: 'image',
                      image: { id: headerMediaId },
                    },
                  ],
                }
              : undefined,
            {
              type: 'body',
              parameters: bodyParam ? [{ type: 'text', text: bodyParam }] : [],
            },
          ].filter(Boolean),
        };
      } else {
        payload.content = campaign.content;
      }
      // Log payload for troubleshooting
      console.debug('Updating campaign', campaign.id, payload);
      const res = await api.put(`/campaign/${campaign.id}`, payload);
      toast.success('Campaign updated');
      onUpdated(res.data);
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.message || 'Failed to update campaign';
      toast.error(String(msg));
    } finally {
      setSaving(false);
    }
  };

  const selectedCount = selectedClientIds.size;

  return (
    <div className="space-y-4">
      {loading && <div className="text-sm text-gray-500">Loading campaign details…</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>Description</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>

      {isTemplate && (
        <div className="space-y-3 p-3 border rounded border-[#e0f7fa]">
          <div className="font-medium text-[#00b2b8]">Template Parameters</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label>Language</Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Select language" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="en_US">en_US</SelectItem>
                  <SelectItem value="en_GB">en_GB</SelectItem>
                  <SelectItem value="hi">hi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Header Media ID (image)</Label>
              <Input value={headerMediaId} onChange={(e) => setHeaderMediaId(e.target.value)} placeholder="e.g. 683068504157835" />
            </div>
            <div className="md:col-span-2">
              <Label>Body Text Param</Label>
              <Input value={bodyParam} onChange={(e) => setBodyParam(e.target.value)} placeholder="e.g. client" />
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="font-medium text-[#00b2b8]">Select Customers ({selectedCount})</div>
        <div className="max-h-[240px] overflow-y-auto border rounded border-[#e0f7fa]">
          <Table>
            <TableBody>
              {clients.map((cl) => (
                <TableRow key={cl.id} className={selectedClientIds.has(cl.id) ? 'bg-[#e0f7fa]' : ''}>
                  <TableCell>
                    <Checkbox checked={selectedClientIds.has(cl.id)} onCheckedChange={() => toggleClient(cl.id)} />
                  </TableCell>
                  <TableCell>{cl.name}</TableCell>
                  <TableCell>{cl.wa_id}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button
          onClick={handleSave}
          disabled={saving}
          style={{ background: logoColor, color: 'white' }}
          className="hover:bg-[#00949a]"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
      <style>{`
        .shadcn-input:focus {
          border-color: ${logoColor} !important;
          box-shadow: 0 0 0 1px ${logoColor} !important;
        }
      `}</style>
    </div>
  );
}

