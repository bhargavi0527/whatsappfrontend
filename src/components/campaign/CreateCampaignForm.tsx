import React, { useEffect, useMemo, useState } from 'react';
import { AppLayout } from '../Layout/AppLayout.tsx';
import { api } from '@/lib/api.ts';
import { Checkbox } from '@/components/ui/checkbox.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Input } from '@/components/ui/input.tsx';
import { toast } from 'sonner';
import { Table, TableBody, TableRow, TableCell, TableHead, TableHeader } from '@/components/ui/table.tsx';
import { Textarea } from '@/components/ui/textarea.tsx';
import { Label } from "@/components/ui/label.tsx";
import ContentTab from "@/components/campaign/select-message-type.tsx";
import { ArrowLeft, ArrowRight, Save, X, Loader2, Upload, Download, Users, Calendar, UserCheck, FileSpreadsheet, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";

interface Client {
  id: string;
  wa_id: string;
  name: string;
}

interface CreateCampaignFormProps {
  onClose?: () => void;
  onCreated?: () => void;
  mode?: 'dialog' | 'page';
}

interface CostType {
  price: number;
  type: string;
}

const logoColor = '#00b2b8';

const stepLabels = ['Campaign Details', 'Select Recipients', 'Review & Save'];
const stepKeys: ('info' | 'clients' | 'content')[] = ['info', 'clients', 'content'];

interface SelectAllToggleProps {
  label: string;
  total: number;
  selected: number;
  onToggle: () => void;
}

const SelectAllToggle: React.FC<SelectAllToggleProps> = ({ label, total, selected, onToggle }) => {
  const allSelected = total > 0 && selected === total;
  return (
    <Button
      type="button"
      variant={allSelected ? "default" : "outline"}
      size="sm"
      disabled={total === 0}
      onClick={onToggle}
      className={allSelected ? "bg-[#00b2b8] hover:bg-[#00949a]" : ""}
    >
      {allSelected ? <Check className="w-4 h-4 mr-1" /> : null}
      {allSelected ? `Deselect All` : `Select All`}
      <span className="ml-2 px-2 py-0.5 bg-gray-100 rounded-full text-xs font-medium text-gray-700">
        {selected}/{total}
      </span>
    </Button>
  );
};

type UploadedRecipient = {
  phone_number: string;
  name?: string;
  data: Record<string, string>;
};

type TemplateMeta = {
  templateName: string;
  category?: string | null;
  bodyExpected: number;
  headerExpected: number;
  requiredColumns: string[];
  headerType: 'TEXT' | 'IMAGE' | 'DOCUMENT' | 'VIDEO' | null;
  hasButtons?: boolean;
  buttonType?: 'URL' | 'QUICK_REPLY' | 'PHONE_NUMBER' | null;
  buttonIndex?: string;
};

const recipientTabs = [
  { id: 'excel', label: 'Excel Upload', icon: FileSpreadsheet },
  { id: 'clients', label: 'CRM Clients', icon: Users },
  { id: 'appointments', label: 'Appointments', icon: Calendar },
  { id: 'leads', label: 'Leads', icon: UserCheck },
];

const CreateCampaignForm: React.FC<CreateCampaignFormProps> = ({ onClose, onCreated, mode = 'dialog' }) => {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [campaignStep, setCampaignStep] = useState<'info' | 'clients' | 'content'>('info');
  const [campaignName, setCampaignName] = useState('');
  const [campaignDescription, setCampaignDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [contentPayload, setContentPayload] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);
  const [selectedAppointments, setSelectedAppointments] = useState<Set<string>>(new Set());
  const [appointmentsSearch, setAppointmentsSearch] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('excel');
  const [appointmentsFromDate, setAppointmentsFromDate] = useState('');
  const [appointmentsToDate, setAppointmentsToDate] = useState('');
  const [walkins, setWalkins] = useState<any[]>([]);
  const [walkinsLoading, setWalkinsLoading] = useState(false);
  const [walkinsError, setWalkinsError] = useState<string | null>(null);
  const [selectedWalkins, setSelectedWalkins] = useState<Set<string>>(new Set());
  const [walkinsFromDate, setWalkinsFromDate] = useState('');
  const [walkinsToDate, setWalkinsToDate] = useState('');
  const navigate = useNavigate();
  const [centers, setCenters] = useState<{ center_id: string; center_name: string }[]>([]);
  const [centersLoading, setCentersLoading] = useState(false);
  const [centersError, setCentersError] = useState<string | null>(null);
  const [selectedCenter, setSelectedCenter] = useState<string | null>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());
  const [leadsFromDate, setLeadsFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [leadsToDate, setLeadsToDate] = useState(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });
  const [uploadedRecipients, setUploadedRecipients] = useState<UploadedRecipient[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [excelColumns, setExcelColumns] = useState<string[]>(['phone_number']);
  const [parsingExcel, setParsingExcel] = useState(false);
  const [currentTemplateName, setCurrentTemplateName] = useState<string>('template');
  const [templateMeta, setTemplateMeta] = useState<TemplateMeta>({
    templateName: 'template',
    category: null,
    bodyExpected: 0,
    headerExpected: 0,
    requiredColumns: ['phone_number'],
    headerType: null,
    hasButtons: false,
    buttonType: null,
    buttonIndex: "1",
  });
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  // Fetch leads
  useEffect(() => {
    if (campaignStep !== 'clients' || activeSubTab !== 'leads') return;
    if (leadsLoading) return;
    setLeadsLoading(true);
    setLeadsError(null);
    api.get(`/client/leads?from_datetime=${leadsFromDate}&to_datetime=${leadsToDate}`)
      .then(res => setLeads(res.data || []))
      .catch(() => setLeadsError('Failed to load leads'))
      .finally(() => setLeadsLoading(false));
  }, [campaignStep, activeSubTab, leadsFromDate, leadsToDate]);

  const toggleLead = (phone: string) => {
    setSelectedLeads(prev => {
      const newSet = new Set(prev);
      newSet.has(phone) ? newSet.delete(phone) : newSet.add(phone);
      return newSet;
    });
  };

  useEffect(() => {
    const fetchClients = async () => {
      try {
        const res = await api.get('/customer/?skip=0&limit=100&include_flow_step=true&flow_type=treatment');
        setClients(res.data.items || []);
      } catch {
        toast.error('Failed to load clients');
      }
    };
    fetchClients();
  }, []);

  // Fetch centers
  useEffect(() => {
    if (campaignStep !== 'clients' || activeSubTab !== 'appointments') return;
    if (centers.length > 0 || centersLoading) return;
    setCentersLoading(true);
    setCentersError(null);
    api.get('/zenoti/center-names')
      .then(res => setCenters(res.data.centers || []))
      .catch(() => setCentersError('Failed to load centers'))
      .finally(() => setCentersLoading(false));
  }, [campaignStep, activeSubTab]);

  // Set default dates for appointments
  useEffect(() => {
    if (campaignStep !== 'clients' || activeSubTab !== 'appointments') return;
    if (!selectedCenter) return;
    if (!appointmentsFromDate && !appointmentsToDate) {
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      setAppointmentsFromDate(yesterday.toISOString().slice(0, 10));
      setAppointmentsToDate(tomorrow.toISOString().slice(0, 10));
    }
  }, [campaignStep, activeSubTab, selectedCenter]);

  // Fetch appointments
  useEffect(() => {
    if (campaignStep !== 'clients' || activeSubTab !== 'appointments') return;
    if (!selectedCenter || !appointmentsFromDate || !appointmentsToDate) return;
    setAppointmentsLoading(true);
    setAppointmentsError(null);
    const fetchAppointments = async () => {
      try {
        let allAppointments: any[] = [];
        if (selectedCenter === 'all') {
          const results = await Promise.all(
            centers.map(center =>
              api.get(`/client/appointments?center_id=${center.center_id}&start_date=${appointmentsFromDate}&end_date=${appointmentsToDate}`)
            )
          );
          allAppointments = results.flatMap(res => res.data || []);
        } else {
          const res = await api.get(`/client/appointments?center_id=${selectedCenter}&start_date=${appointmentsFromDate}&end_date=${appointmentsToDate}`);
          allAppointments = res.data || [];
        }
        setAppointments(allAppointments);
      } catch {
        setAppointmentsError('Failed to load appointments');
      } finally {
        setAppointmentsLoading(false);
      }
    };
    fetchAppointments();
  }, [campaignStep, activeSubTab, selectedCenter, centers, appointmentsFromDate, appointmentsToDate]);

  const toggleClient = (id: string) => {
    setSelectedClients(prev => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  const toggleAppointment = (id: string) => {
    setSelectedAppointments(prev => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  // Parse Excel/CSV
  const handleUploadFile = async (file: File) => {
    setUploadError(null);
    setUploadedFileName(file.name);
    setParsingExcel(true);
    try {
      const ext = file.name.toLowerCase().split('.').pop() || '';
      const arrayBuffer = await file.arrayBuffer();
      const normalizePhone = (value: any) => (String(value || '').match(/\d+/g) || []).join('');

      const parseRows = (rows: any[]) => {
        const recipients: UploadedRecipient[] = [];
        for (const row of rows) {
          if (!row || typeof row !== 'object') continue;
          const keys = Object.keys(row);
          if (keys.length === 0) continue;
          const phoneKey =
            keys.find(k => k.toLowerCase() === 'phone_number') ||
            keys.find(k => /(phone|mobile|wa|whatsapp|contact|number|msisdn)/.test(k.toLowerCase()));
          if (!phoneKey) continue;
          const phoneNumber = normalizePhone(row[phoneKey]);
          if (!phoneNumber || phoneNumber.length < 8) continue;
          const data: Record<string, string> = {};
          keys.forEach(k => {
            if (k === phoneKey) return;
            const value = row[k];
            data[k] = value !== null && value !== undefined ? String(value).trim() : '';
          });
          recipients.push({
            phone_number: phoneNumber,
            name: row['name'] || row['Name'] || '',
            data,
          });
        }
        return recipients;
      };

      if (ext === 'csv') {
        const text = new TextDecoder().decode(arrayBuffer);
        const lines = text.split(/\r?\n/).filter(Boolean);
        if (lines.length === 0) {
          setUploadError('CSV file is empty');
          return;
        }
        const header = lines[0].split(/[;,\t]/).map(h => h.trim());
        const rows = lines.slice(1).map(line => {
          const cells = line.split(/[;,\t]/);
          const obj: Record<string, string> = {};
          header.forEach((h, idx) => {
            obj[h] = cells[idx]?.trim() ?? '';
          });
          return obj;
        });
        const recipients = parseRows(rows);
        if (recipients.length === 0) {
          setUploadError('No valid rows found. Ensure phone_number column exists.');
          setUploadedRecipients([]);
        } else {
          setUploadedRecipients(recipients);
        }
        return;
      }

      const XLSX = await import('xlsx').catch(() => null as any);
      if (!XLSX) {
        setUploadError('Excel parsing library not available. Please upload a CSV instead.');
        return;
      }
      let recipients: UploadedRecipient[] = [];
      const wb = XLSX.read(arrayBuffer, { type: 'array' });
      wb.SheetNames.forEach(name => {
        const ws = wb.Sheets[name];
        const json = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false }) as any[];
        const parsed = parseRows(json);
        recipients = recipients.concat(parsed);
      });
      if (recipients.length === 0) {
        setUploadError('No valid rows found. Ensure phone_number column exists.');
      }
      setUploadedRecipients(recipients);
    } catch (e) {
      setUploadError('Failed to parse file. Please check the format.');
      setUploadedRecipients([]);
    } finally {
      setParsingExcel(false);
    }
  };

  const handleDownloadExcelTemplate = async () => {
    try {
      const XLSX = await import('xlsx');
      const ws = XLSX.utils.aoa_to_sheet([excelColumns]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Recipients');
      const safeName = currentTemplateName?.replace(/\s+/g, '_').toLowerCase() || 'template';
      XLSX.writeFile(wb, `campaign_${safeName}_recipients.xlsx`);
      toast.success('Template downloaded');
    } catch (err) {
      toast.error('Failed to generate template');
    }
  };

  const clearUploadedRecipients = () => {
    setUploadedRecipients([]);
    setUploadedFileName('');
    setUploadError(null);
  };

  const [costTypes, setCostTypes] = useState<CostType[]>([]);
  const [selectedCostType, setSelectedCostType] = useState<string>('');

  useEffect(() => {
    const fetchCostTypes = async () => {
      try {
        const res = await api.get('/cost/');
        setCostTypes(res.data);
        if (res.data.length > 0 && !selectedCostType) {
          setSelectedCostType(res.data[0].type);
        }
      } catch {
        setCostTypes([]);
      }
    };
    fetchCostTypes();
  }, [selectedCostType]);

  useEffect(() => {
    if (!costTypes.length) return;
    const normalizedCategory = templateMeta.category?.toLowerCase() || '';
    let desiredType: string | undefined;
    if (normalizedCategory.includes('utility')) {
      desiredType = costTypes.find((ct) => ct.type.toLowerCase().includes('utility'))?.type;
    } else if (normalizedCategory.includes('marketing')) {
      desiredType = costTypes.find((ct) => ct.type.toLowerCase().includes('marketing'))?.type;
    }
    if (!desiredType && !selectedCostType && costTypes[0]) {
      desiredType = costTypes[0].type;
    }
    if (desiredType && desiredType !== selectedCostType) {
      setSelectedCostType(desiredType);
    }
  }, [templateMeta.category, costTypes, selectedCostType]);

  const clientWaIds = useMemo(
    () => Array.from(selectedClients).map((id) => clients.find((c) => c.id === id)?.wa_id).filter((wa): wa is string => Boolean(wa)),
    [selectedClients, clients]
  );

  const appointmentWaIds = useMemo(
    () => Array.from(selectedAppointments).map((apptId) => appointments.find((a) => a.appointment_id === apptId)?.guest?.mobile?.display_number).filter((wa): wa is string => Boolean(wa)),
    [selectedAppointments, appointments]
  );

  const leadWaIds = useMemo(() => Array.from(selectedLeads), [selectedLeads]);
  const uploadedWaIds = useMemo(() => uploadedRecipients.map((rec) => rec.phone_number).filter(Boolean), [uploadedRecipients]);

  const totalRecipients = useMemo(() => {
    const normalize = (value: string) => value.replace(/\D/g, '');
    const unique = new Set<string>();
    [...clientWaIds, ...appointmentWaIds, ...leadWaIds, ...uploadedWaIds].forEach((wa) => {
      const normalized = normalize(wa);
      if (normalized.length >= 8) unique.add(normalized);
    });
    return unique.size;
  }, [clientWaIds, appointmentWaIds, leadWaIds, uploadedWaIds]);

  const selectedCost = costTypes.find((ct) => ct.type === selectedCostType);
  const estimatedCost = selectedCost ? +(selectedCost.price * totalRecipients).toFixed(2) : 0;

  const canCreateCampaign = !creating && !!contentPayload && totalRecipients > 0 && !!campaignName;

  const handleSubmitCampaign = async () => {
    setConfirmDialogOpen(false);
    if (!canCreateCampaign) {
      toast.error('Please fill all required fields');
      return;
    }
    setCreating(true);
    try {
      if (contentPayload.type === 'template') {
        const personalizedPayloads = uploadedRecipients.map(rec => {
          const bodyParams = templateMeta.bodyExpected > 0
            ? Array.from({ length: templateMeta.bodyExpected }, (_, idx) => {
                const key = `body_var_${idx + 1}`;
                const value = rec.data[key];
                return value ? String(value).trim() : '';
              })
            : [];

          let headerParams: string[] | undefined;
          if (templateMeta.headerType === 'TEXT' && templateMeta.headerExpected > 0) {
            headerParams = Array.from({ length: templateMeta.headerExpected }, (_, idx) => {
              const key = `header_var_${idx + 1}`;
              const value = rec.data[key];
              return value ? String(value).trim() : '';
            });
          }

          let headerMediaId: string | undefined;
          if (templateMeta.headerType === 'IMAGE') {
            const mediaId = rec.data['header_media_id'];
            headerMediaId = mediaId ? String(mediaId).trim() : undefined;
          }

          let buttonParams: string[] | undefined;
          const buttonParamsValue = rec.data['button_params'];
          if (buttonParamsValue) {
            if (typeof buttonParamsValue === 'string' && buttonParamsValue.includes(',')) {
              buttonParams = buttonParamsValue.split(',').map(p => p.trim()).filter(Boolean);
            } else {
              buttonParams = [String(buttonParamsValue).trim()].filter(Boolean);
            }
          } else {
            const buttonParamKeys = Object.keys(rec.data).filter(k => k.startsWith('button_param_'));
            if (buttonParamKeys.length > 0) {
              buttonParams = buttonParamKeys
                .sort((a, b) => {
                  const numA = parseInt(a.replace('button_param_', '')) || 0;
                  const numB = parseInt(b.replace('button_param_', '')) || 0;
                  return numA - numB;
                })
                .map(key => String(rec.data[key]).trim())
                .filter(Boolean);
            }
          }

          const buttonIndex = rec.data['button_index'] ? String(rec.data['button_index']).trim() : (templateMeta.buttonIndex || "1");

          let buttonSubType = "url";
          if (templateMeta.buttonType === 'QUICK_REPLY') {
            buttonSubType = "quick_reply";
          } else if (templateMeta.buttonType === 'PHONE_NUMBER') {
            buttonSubType = "phone_number";
          } else if (rec.data['button_sub_type']) {
            buttonSubType = String(rec.data['button_sub_type']).trim();
          }

          const payload: any = { wa_id: rec.phone_number };
          if (rec.name && rec.name.trim()) payload.name = rec.name.trim();
          payload.body_params = bodyParams;
          if (headerParams !== undefined && headerParams.length > 0) payload.header_text_params = headerParams;
          if (headerMediaId !== undefined && headerMediaId.trim()) payload.header_media_id = headerMediaId.trim();
          if (templateMeta.hasButtons) {
            payload.button_params = buttonParams && buttonParams.length > 0 ? buttonParams : [];
            payload.button_index = buttonIndex;
            payload.button_sub_type = buttonSubType;
          } else if (buttonParams !== undefined && buttonParams.length > 0) {
            payload.button_params = buttonParams;
            payload.button_index = buttonIndex;
            payload.button_sub_type = buttonSubType;
          }
          return payload;
        });

        const normalize = (wa: string) => wa.replace(/\D/g, '');
        const customerWaIds = Array.from(new Set([...clientWaIds, ...appointmentWaIds, ...leadWaIds].map(normalize))).filter((v) => v.length >= 8);
        const isExcelCampaign = personalizedPayloads.length > 0;

        if (!isExcelCampaign && customerWaIds.length === 0) {
          toast.error('Please select at least one recipient or upload an Excel file');
          setCreating(false);
          return;
        }

        const useSaved = contentPayload?.content?.use_saved_params === true;
        const headerType = contentPayload?.content?.header_type;
        const unsupportedHeaderType = contentPayload?.content?.unsupported_header_type === true;

        if (unsupportedHeaderType) {
          toast.error('This template uses a non-supported header type.');
          setCreating(false);
          return;
        }

        const payload: any = {
          template_name: contentPayload?.content?.template_name,
          language: contentPayload?.content?.language || 'en_US',
          customer_wa_ids: isExcelCampaign ? [] : customerWaIds,
          campaign_name: campaignName,
          campaign_description: campaignDescription,
          campaign_cost_type: selectedCostType || 'whatsapp_template',
        };

        if (isExcelCampaign) {
          payload.personalized_recipients = personalizedPayloads;
          payload.body_expected = templateMeta.bodyExpected ?? contentPayload?.content?.body_expected ?? 0;
          payload.header_text_expected = templateMeta.headerExpected ?? contentPayload?.content?.header_text_expected ?? 0;
          payload.enforce_count = true;
        } else if (!useSaved) {
          payload.body_expected = templateMeta.bodyExpected ?? contentPayload?.content?.body_expected ?? 0;
          payload.header_text_expected = templateMeta.headerExpected ?? contentPayload?.content?.header_text_expected ?? 0;
          payload.header_text_params = contentPayload?.content?.header_text_params || [];
          if (headerType === 'IMAGE') {
            payload.header_media_id = contentPayload?.content?.header_media_id;
          }
          payload.body_params = contentPayload?.content?.body_params || [];
          payload.enforce_count = contentPayload?.content?.enforce_count ?? true;
        }

        await api.post('/campaign/template/save', payload);
        toast.success('Campaign saved successfully!', {
          duration: 5000,
          description: 'Go to Campaigns page to run it when ready.'
        });
      } else {
        if ((contentPayload.type === 'image' || contentPayload.type === 'document') && !contentPayload.content?.id) {
          toast.error('Please upload the media first');
          setCreating(false);
          return;
        }

        const createRes = await api.post('/campaign/', {
          name: campaignName,
          description: campaignDescription,
          customer_ids: Array.from(selectedClients),
          content: contentPayload.content,
          type: contentPayload.type,
          campaign_cost_type: selectedCostType,
        });

        const createdCampaignId = createRes?.data?.id || createRes?.data?.campaign_id;
        if (createdCampaignId) {
          try {
            await api.post(`/campaign/run/${createdCampaignId}`);
          } catch { }
        }
        toast.success('Campaign created successfully!');
      }

      if (onCreated) onCreated();
      if (mode === 'page') {
        navigate('/clients');
      } else if (onClose) {
        onClose();
      }
      // Reset form
      setCampaignStep('info');
      setCampaignName('');
      setCampaignDescription('');
      setSelectedClients(new Set());
      setSelectedAppointments(new Set());
      setSelectedLeads(new Set());
      setUploadedRecipients([]);
      setUploadedFileName('');
      setContentPayload(null);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.detail || err?.response?.data?.error || err?.message || 'Failed to create campaign';
      toast.error(`Failed: ${errorMessage}`);
    } finally {
      setCreating(false);
    }
  };

  const handleClose = () => {
    if (mode === 'page') {
      navigate('/clients');
    } else if (onClose) {
      onClose();
    }
  };

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.wa_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAppointments = appointments.filter(app => {
    const guest = app.guest || {};
    const name = `${guest.first_name || ''} ${guest.last_name || ''}`.toLowerCase();
    const phone = (guest.mobile?.display_number || '').toLowerCase();
    if (!guest.mobile?.display_number) return false;
    return name.includes(appointmentsSearch.toLowerCase()) || phone.includes(appointmentsSearch.toLowerCase());
  });

  const leadsWithPhone = leads.filter(lead => lead.Phone);
  const currentStepIndex = stepKeys.indexOf(campaignStep);

  const formContent = (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#00b2b8] to-[#008b8f] flex items-center justify-center shadow-lg">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Create Campaign</h1>
              <p className="text-xs text-gray-500">Set up your WhatsApp campaign</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={handleClose} className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Progress Steps */}
        <div className="mb-6 bg-white rounded-xl p-4 shadow-sm border">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-5 left-[10%] right-[10%] h-1 bg-gray-200 rounded-full -z-10" />
            <div
              className="absolute top-5 left-[10%] h-1 bg-gradient-to-r from-[#00b2b8] to-[#00d4db] rounded-full transition-all duration-500 -z-10"
              style={{ width: `${(currentStepIndex / (stepLabels.length - 1)) * 80}%` }}
            />
            {stepLabels.map((label, idx) => (
              <div key={label} className="flex flex-col items-center relative z-10 flex-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 shadow-md ${
                    idx < currentStepIndex
                      ? 'bg-gradient-to-br from-[#00b2b8] to-[#008b8f] text-white'
                      : idx === currentStepIndex
                        ? 'bg-gradient-to-br from-[#00b2b8] to-[#00d4db] text-white ring-4 ring-[#00b2b8]/20'
                        : 'bg-white text-gray-400 border-2 border-gray-200'
                  }`}
                >
                  {idx < currentStepIndex ? <Check className="w-5 h-5" /> : idx + 1}
                </div>
                <span className={`mt-2 text-xs font-semibold ${idx <= currentStepIndex ? 'text-[#00b2b8]' : 'text-gray-400'}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <Card className="shadow-sm border rounded-xl overflow-hidden">
          <CardContent className="p-5">
            {/* Step 1: Campaign Details */}
            {campaignStep === 'info' && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="campaignName" className="text-sm font-semibold text-gray-700">
                      Campaign Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="campaignName"
                      placeholder="Enter campaign name"
                      value={campaignName}
                      onChange={e => setCampaignName(e.target.value)}
                      className="h-11 text-sm border-gray-200 focus:border-[#00b2b8] focus:ring-[#00b2b8]/20 rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-semibold text-gray-700">Description</Label>
                    <Input
                      id="description"
                      placeholder="Brief description (optional)"
                      value={campaignDescription}
                      onChange={e => setCampaignDescription(e.target.value)}
                      className="h-11 text-sm border-gray-200 focus:border-[#00b2b8] focus:ring-[#00b2b8]/20 rounded-lg"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <Label className="text-sm font-semibold text-gray-700 mb-3 block">Select Template</Label>
                  <ContentTab
                    onContentChange={setContentPayload}
                    onTemplateMetaChange={({ requiredColumns, templateName, bodyExpected, headerExpected, headerType, hasButtons, buttonType, buttonIndex, category }) => {
                      const cols = requiredColumns?.length ? requiredColumns : ['phone_number'];
                      setExcelColumns(cols);
                      setCurrentTemplateName(templateName || 'template');
                      setTemplateMeta({
                        templateName: templateName || 'template',
                        category: category ?? null,
                        bodyExpected: bodyExpected ?? 0,
                        headerExpected: headerExpected ?? 0,
                        requiredColumns: cols,
                        headerType: headerType ?? null,
                        hasButtons: hasButtons ?? false,
                        buttonType: buttonType ?? null,
                        buttonIndex: buttonIndex ?? "1",
                      });
                    }}
                  />
                </div>

                <div className="flex justify-end pt-4">
                  <Button
                    onClick={() => setCampaignStep("clients")}
                    className="bg-gradient-to-r from-[#00b2b8] to-[#00949a] hover:from-[#00949a] hover:to-[#007a7f] text-white px-8 h-11 text-sm font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                  >
                    Continue <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 2: Select Recipients */}
            {campaignStep === 'clients' && (
              <div className="space-y-5">
                {/* Recipient Source Tabs */}
                <div className="flex gap-2 p-1.5 bg-gray-100 rounded-xl">
                  {recipientTabs.map(tab => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveSubTab(tab.id)}
                        className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                          activeSubTab === tab.id
                            ? 'bg-white text-[#00b2b8] shadow-md border border-[#00b2b8]/20'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${activeSubTab === tab.id ? 'text-[#00b2b8]' : ''}`} />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Excel Upload Tab */}
                {activeSubTab === 'excel' && (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        variant="outline"
                        onClick={handleDownloadExcelTemplate}
                        className="flex-1 h-9 text-xs border-dashed"
                      >
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                        Download Template
                      </Button>

                      <label className="flex-1">
                        <input
                          type="file"
                          accept=".csv,.xlsx,.xls"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files && e.target.files[0];
                            if (f) handleUploadFile(f);
                          }}
                        />
                        <div className="flex items-center justify-center h-9 px-3 rounded border-2 border-dashed border-[#00b2b8]/50 bg-[#00b2b8]/5 text-[#00b2b8] cursor-pointer hover:bg-[#00b2b8]/10 transition-colors text-xs">
                          {parsingExcel ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5 mr-1.5" />
                          )}
                          {uploadedFileName ? 'Replace File' : 'Upload Excel / CSV'}
                        </div>
                      </label>
                    </div>

                    {uploadedFileName && (
                      <div className="flex items-center justify-between p-2 bg-green-50 border border-green-100 rounded">
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="w-4 h-4 text-green-600" />
                          <div>
                            <p className="text-xs font-medium text-green-800">{uploadedFileName}</p>
                            <p className="text-xs text-green-600">{uploadedRecipients.length} recipients</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="sm" onClick={clearUploadedRecipients} className="text-green-700 h-7 text-xs">
                          Remove
                        </Button>
                      </div>
                    )}

                    {uploadError && (
                      <div className="p-2 bg-red-50 border border-red-100 rounded text-red-700 text-xs">
                        {uploadError}
                      </div>
                    )}

                    {uploadedRecipients.length > 0 && (
                      <div className="border rounded-lg overflow-hidden">
                        <div className="max-h-[300px] overflow-y-auto">
                          <Table>
                            <TableHeader className="bg-gray-50 sticky top-0">
                              <TableRow>
                                <TableHead className="font-semibold">Phone Number</TableHead>
                                {templateMeta.bodyExpected > 0 && <TableHead className="font-semibold">Body Variables</TableHead>}
                                {templateMeta.headerType === 'TEXT' && templateMeta.headerExpected > 0 && <TableHead className="font-semibold">Header Variables</TableHead>}
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {uploadedRecipients.slice(0, 10).map(rec => (
                                <TableRow key={rec.phone_number}>
                                  <TableCell className="font-mono text-sm">{rec.phone_number}</TableCell>
                                  {templateMeta.bodyExpected > 0 && (
                                    <TableCell className="text-sm text-gray-600">
                                      {Array.from({ length: templateMeta.bodyExpected }, (_, idx) => rec.data[`body_var_${idx + 1}`] || '-').join(', ')}
                                    </TableCell>
                                  )}
                                  {templateMeta.headerType === 'TEXT' && templateMeta.headerExpected > 0 && (
                                    <TableCell className="text-sm text-gray-600">
                                      {Array.from({ length: templateMeta.headerExpected }, (_, idx) => rec.data[`header_var_${idx + 1}`] || '-').join(', ')}
                                    </TableCell>
                                  )}
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                        {uploadedRecipients.length > 10 && (
                          <div className="bg-gray-50 px-4 py-2 text-sm text-gray-500 text-center border-t">
                            Showing 10 of {uploadedRecipients.length} recipients
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* CRM Clients Tab */}
                {activeSubTab === 'clients' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Input
                        placeholder="Search by name or phone number..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="flex-1 h-11"
                      />
                      <SelectAllToggle
                        label="Clients"
                        total={filteredClients.length}
                        selected={filteredClients.filter(c => selectedClients.has(c.id)).length}
                        onToggle={() => {
                          const next = new Set(selectedClients);
                          const allSelected = filteredClients.every(c => next.has(c.id));
                          filteredClients.forEach(c => {
                            if (allSelected) next.delete(c.id);
                            else next.add(c.id);
                          });
                          setSelectedClients(next);
                        }}
                      />
                    </div>

                    <div className="border rounded-lg overflow-hidden">
                      <div className="max-h-[350px] overflow-y-auto">
                        <Table>
                          <TableHeader className="bg-gray-50 sticky top-0">
                            <TableRow>
                              <TableHead className="w-12"></TableHead>
                              <TableHead className="font-semibold">Name</TableHead>
                              <TableHead className="font-semibold">Phone Number</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredClients.map(client => (
                              <TableRow
                                key={client.id}
                                className={`cursor-pointer transition-colors ${selectedClients.has(client.id) ? 'bg-[#00b2b8]/5' : 'hover:bg-gray-50'}`}
                                onClick={() => toggleClient(client.id)}
                              >
                                <TableCell>
                                  <Checkbox checked={selectedClients.has(client.id)} />
                                </TableCell>
                                <TableCell className="font-medium">{client.name}</TableCell>
                                <TableCell className="text-gray-600">{client.wa_id || '-'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Appointments Tab */}
                {activeSubTab === 'appointments' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <Select value={selectedCenter || ''} onValueChange={setSelectedCenter}>
                        <SelectTrigger className="h-11">
                          <SelectValue placeholder="Select center..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Centers</SelectItem>
                          {centers.map(center => (
                            <SelectItem key={center.center_id} value={center.center_id}>{center.center_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type="date"
                        value={appointmentsFromDate}
                        onChange={e => setAppointmentsFromDate(e.target.value)}
                        className="h-11"
                      />
                      <Input
                        type="date"
                        value={appointmentsToDate}
                        onChange={e => setAppointmentsToDate(e.target.value)}
                        className="h-11"
                      />
                      <SelectAllToggle
                        label=""
                        total={filteredAppointments.length}
                        selected={filteredAppointments.filter(app => selectedAppointments.has(app.appointment_id)).length}
                        onToggle={() => {
                          const next = new Set(selectedAppointments);
                          const allSelected = filteredAppointments.every(app => next.has(app.appointment_id));
                          filteredAppointments.forEach(app => {
                            if (allSelected) next.delete(app.appointment_id);
                            else next.add(app.appointment_id);
                          });
                          setSelectedAppointments(next);
                        }}
                      />
                    </div>

                    {!selectedCenter ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                        <Calendar className="w-12 h-12 mb-3 opacity-50" />
                        <p>Select a center to view appointments</p>
                      </div>
                    ) : appointmentsLoading ? (
                      <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-[#00b2b8]" />
                      </div>
                    ) : filteredAppointments.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                        <Calendar className="w-12 h-12 mb-3 opacity-50" />
                        <p>No appointments found for selected filters</p>
                      </div>
                    ) : (
                      <div className="border rounded-lg overflow-hidden">
                        <div className="max-h-[350px] overflow-y-auto">
                          <Table>
                            <TableHeader className="bg-gray-50 sticky top-0">
                              <TableRow>
                                <TableHead className="w-12"></TableHead>
                                <TableHead className="font-semibold">Name</TableHead>
                                <TableHead className="font-semibold">Phone Number</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {filteredAppointments.map(app => (
                                <TableRow
                                  key={app.appointment_id}
                                  className={`cursor-pointer transition-colors ${selectedAppointments.has(app.appointment_id) ? 'bg-[#00b2b8]/5' : 'hover:bg-gray-50'}`}
                                  onClick={() => toggleAppointment(app.appointment_id)}
                                >
                                  <TableCell>
                                    <Checkbox checked={selectedAppointments.has(app.appointment_id)} />
                                  </TableCell>
                                  <TableCell className="font-medium">{app.guest ? `${app.guest.first_name} ${app.guest.last_name}` : '-'}</TableCell>
                                  <TableCell className="text-gray-600">{app.guest?.mobile?.display_number || '-'}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Leads Tab */}
                {activeSubTab === 'leads' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="flex items-center gap-2">
                        <Label className="text-sm whitespace-nowrap">From:</Label>
                        <Input
                          type="date"
                          value={leadsFromDate}
                          onChange={e => setLeadsFromDate(e.target.value)}
                          className="h-11"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="text-sm whitespace-nowrap">To:</Label>
                        <Input
                          type="date"
                          value={leadsToDate}
                          onChange={e => setLeadsToDate(e.target.value)}
                          className="h-11"
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <SelectAllToggle
                          label="Leads"
                          total={leadsWithPhone.length}
                          selected={leadsWithPhone.filter(lead => selectedLeads.has(lead.Phone)).length}
                          onToggle={() => {
                            const next = new Set(selectedLeads);
                            const allSelected = leadsWithPhone.every(lead => next.has(lead.Phone));
                            leadsWithPhone.forEach(lead => {
                              if (!lead.Phone) return;
                              if (allSelected) next.delete(lead.Phone);
                              else next.add(lead.Phone);
                            });
                            setSelectedLeads(next);
                          }}
                        />
                      </div>
                    </div>

                    {leadsLoading ? (
                      <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-[#00b2b8]" />
                      </div>
                    ) : leadsWithPhone.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                        <UserCheck className="w-12 h-12 mb-3 opacity-50" />
                        <p>No leads found for selected date range</p>
                      </div>
                    ) : (
                      <div className="border rounded-lg overflow-hidden">
                        <div className="max-h-[350px] overflow-y-auto">
                          <Table>
                            <TableHeader className="bg-gray-50 sticky top-0">
                              <TableRow>
                                <TableHead className="w-12"></TableHead>
                                <TableHead className="font-semibold">Name</TableHead>
                                <TableHead className="font-semibold">Phone</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {leadsWithPhone.map(lead => (
                                <TableRow
                                  key={lead.Phone}
                                  className={`cursor-pointer transition-colors ${selectedLeads.has(lead.Phone) ? 'bg-[#00b2b8]/5' : 'hover:bg-gray-50'}`}
                                  onClick={() => toggleLead(lead.Phone)}
                                >
                                  <TableCell>
                                    <Checkbox checked={selectedLeads.has(lead.Phone)} />
                                  </TableCell>
                                  <TableCell className="font-medium">{lead.Last_Name || lead.name || '-'}</TableCell>
                                  <TableCell className="text-gray-600">{lead.Phone}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Navigation */}
                <div className="flex justify-between pt-5 border-t border-gray-100">
                  <Button variant="outline" onClick={() => setCampaignStep('info')} className="h-11 px-6 rounded-lg font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-50">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                  <Button
                    disabled={totalRecipients === 0}
                    onClick={() => setCampaignStep('content')}
                    className="bg-gradient-to-r from-[#00b2b8] to-[#00949a] hover:from-[#00949a] hover:to-[#007a7f] text-white h-11 px-8 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                  >
                    Continue <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Review & Save */}
            {campaignStep === 'content' && (
              <div className="space-y-5">
                {/* Summary Cards */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-[#00b2b8]/10 to-[#00b2b8]/5 rounded-xl p-4 border border-[#00b2b8]/20 shadow-sm">
                    <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Recipients</p>
                    <p className="text-2xl font-bold text-[#00b2b8]">{totalRecipients.toLocaleString()}</p>
                  </div>
                  <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-4 border border-emerald-200 shadow-sm">
                    <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Cost Type</p>
                    <p className="text-sm font-bold text-emerald-700">{selectedCostType?.toUpperCase() || '—'}</p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl p-4 border border-purple-200 shadow-sm">
                    <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Est. Cost</p>
                    <p className="text-2xl font-bold text-purple-700">₹{estimatedCost.toLocaleString()}</p>
                  </div>
                </div>

                {/* Campaign Summary */}
                <div className="bg-gray-50 rounded-xl p-4 border">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500 text-xs uppercase font-semibold">Campaign Name</span>
                      <p className="font-semibold text-gray-900 mt-1">{campaignName}</p>
                    </div>
                    <div>
                      <span className="text-gray-500 text-xs uppercase font-semibold">Template</span>
                      <p className="font-semibold text-gray-900 mt-1">{templateMeta.templateName}</p>
                    </div>
                    {campaignDescription && (
                      <div className="col-span-2">
                        <span className="text-gray-500 text-xs uppercase font-semibold">Description</span>
                        <p className="font-medium text-gray-900 mt-1">{campaignDescription}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Info Notice */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 flex gap-3 items-start">
                  <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center flex-shrink-0 text-xs font-bold">i</div>
                  <p className="text-sm text-blue-800 font-medium">Messages will NOT be sent until you click "Run" from the Campaigns page.</p>
                </div>

                {/* Navigation */}
                <div className="flex justify-between pt-4 border-t border-gray-100">
                  <Button variant="outline" onClick={() => setCampaignStep('clients')} className="h-11 px-6 rounded-lg font-semibold text-gray-600 hover:text-gray-900">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                  <Button
                    onClick={() => canCreateCampaign && setConfirmDialogOpen(true)}
                    disabled={!canCreateCampaign || creating}
                    className="bg-gradient-to-r from-[#00b2b8] to-[#00949a] hover:from-[#00949a] hover:to-[#007a7f] text-white h-11 px-8 rounded-lg font-semibold shadow-md hover:shadow-lg transition-all duration-200"
                  >
                    {creating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        Save Campaign
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confirmation Dialog */}
        <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
          <AlertDialogContent className="max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>Save this campaign?</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-3">
                  <p>
                    This will save the campaign with <strong>{totalRecipients.toLocaleString()}</strong> recipients.
                  </p>
                  <p>
                    Estimated cost when run: <strong className="text-[#00b2b8]">₹{estimatedCost.toFixed(2)}</strong>
                  </p>
                  <p className="text-[#00b2b8] font-medium">
                    Messages will NOT be sent until you click "Run" from the Campaigns page.
                  </p>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleSubmitCampaign}
                className="bg-[#00b2b8] hover:bg-[#00949a] text-white"
                disabled={creating}
              >
                {creating ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </span>
                ) : (
                  'Yes, Save Campaign'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );

  if (mode === 'page') {
    return <AppLayout>{formContent}</AppLayout>;
  }
  return formContent;
};

export default CreateCampaignForm;
