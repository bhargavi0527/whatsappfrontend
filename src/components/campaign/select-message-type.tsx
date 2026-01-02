import React, { useEffect, useMemo, useState, useRef } from 'react';
import axios from 'axios';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, Search, Eye, EyeOff } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

type TemplateComponent = {
    type?: string;
    text?: string;
    format?: string;
    format_type?: string;
    header_type?: string;
};

type MetaTemplate = {
    name: string;
    category?: string;
    status?: string;
    components?: TemplateComponent[];
    language?: string;
};

interface TemplateMeta {
    templateName?: string;
    category?: string | null;
    requiredColumns: string[];
    bodyExpected?: number;
    headerExpected?: number;
    headerType?: 'TEXT' | 'IMAGE' | 'DOCUMENT' | 'VIDEO' | null;
    hasButtons?: boolean;
    buttonType?: 'URL' | 'QUICK_REPLY' | 'PHONE_NUMBER' | null;
    buttonIndex?: string;
}

interface ContentTabProps {
    onContentChange: (payload: any) => void;
    onTemplateMetaChange?: (meta: TemplateMeta) => void;
}

const templateEndpoint = 'https://whatsapp.olivaclinic.com/templates/meta';

const getComponent = (template: MetaTemplate, key: 'HEADER' | 'BODY' | 'FOOTER' | 'BUTTONS') => {
    return template.components?.find((comp) => comp.type?.toUpperCase() === key);
};

const extractPlaceholders = (text?: string): string[] => {
    if (!text) return [];
    return text.match(/\{\{[^}]+\}\}/g) || [];
};

export default function ContentTab({ onContentChange, onTemplateMetaChange }: ContentTabProps) {
    const [templates, setTemplates] = useState<MetaTemplate[]>([]);
    const [loadingTemplates, setLoadingTemplates] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedTemplateName, setSelectedTemplateName] = useState('');
    const [templateLanguage, setTemplateLanguage] = useState('en_US');
    const [templateBodyExpected, setTemplateBodyExpected] = useState(0);
    const [templateHeaderTextExpected, setTemplateHeaderTextExpected] = useState(0);
    const [templateHeaderType, setTemplateHeaderType] = useState<'TEXT' | 'IMAGE' | 'DOCUMENT' | 'VIDEO' | null>(null);
    
    // Use refs to store latest callbacks to avoid infinite loops
    const onContentChangeRef = useRef(onContentChange);
    const onTemplateMetaChangeRef = useRef(onTemplateMetaChange);
    
    // Update refs when callbacks change
    useEffect(() => {
        onContentChangeRef.current = onContentChange;
        onTemplateMetaChangeRef.current = onTemplateMetaChange;
    }, [onContentChange, onTemplateMetaChange]);

    useEffect(() => {
        let ignore = false;
        setLoadingTemplates(true);
        axios
            .get(templateEndpoint, { headers: { accept: 'application/json' } })
            .then((res) => {
                if (!ignore) setTemplates(res.data?.data || []);
            })
            .catch((err) => toast({ title: 'Failed to fetch templates', description: err.message, variant: 'destructive' }))
            .finally(() => {
                if (!ignore) setLoadingTemplates(false);
            });
        return () => {
            ignore = true;
        };
    }, []);

    const filteredTemplates = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return templates;
        return templates.filter((tpl) => {
            const header = getComponent(tpl, 'HEADER')?.text || '';
            const body = getComponent(tpl, 'BODY')?.text || '';
            return (
                tpl.name.toLowerCase().includes(q) ||
                tpl.category?.toLowerCase().includes(q) ||
                header.toLowerCase().includes(q) ||
                body.toLowerCase().includes(q)
            );
        });
    }, [templates, search]);

    const selectedTemplate = useMemo(() => templates.find((tpl) => tpl.name === selectedTemplateName) || null, [templates, selectedTemplateName]);

    useEffect(() => {
        if (!selectedTemplate) {
            setTemplateBodyExpected(0);
            setTemplateHeaderTextExpected(0);
            setTemplateHeaderType(null);
            onContentChangeRef.current(null);
            onTemplateMetaChangeRef.current?.({
                templateName: undefined,
                category: null,
                requiredColumns: ['phone_number'],
                bodyExpected: 0,
                headerExpected: 0,
                headerType: null
            });
            return;
        }
        const bodyComp = getComponent(selectedTemplate, 'BODY');
        const headerComp = getComponent(selectedTemplate, 'HEADER');
        const bodyText = bodyComp?.text || '';
        const headerText = headerComp?.text || '';
        const headerFormat = headerComp?.format || headerComp?.format_type || headerComp?.header_type || null;
        const normalizedHeaderType =
            headerFormat && ['TEXT', 'IMAGE', 'DOCUMENT', 'VIDEO'].includes(String(headerFormat).toUpperCase())
                ? (String(headerFormat).toUpperCase() as 'TEXT' | 'IMAGE' | 'DOCUMENT' | 'VIDEO')
                : null;

        const bodyExpected = extractPlaceholders(bodyText).length;
        const headerExpected = normalizedHeaderType === 'TEXT' ? extractPlaceholders(headerText).length : 0;

        setTemplateBodyExpected(bodyExpected);
        setTemplateHeaderTextExpected(headerExpected);
        setTemplateHeaderType(normalizedHeaderType);
        const requiredColumns = ['phone_number'];
        if (bodyExpected > 0) {
            for (let i = 0; i < bodyExpected; i++) {
                requiredColumns.push(`body_var_${i + 1}`);
            }
        }
        if (normalizedHeaderType === 'TEXT' && headerExpected > 0) {
            for (let i = 0; i < headerExpected; i++) {
                requiredColumns.push(`header_var_${i + 1}`);
            }
        } else if (normalizedHeaderType === 'IMAGE') {
            requiredColumns.push('header_media_id');
        }
        
        // Check for buttons component
        const buttonsComp = getComponent(selectedTemplate, 'BUTTONS');
        const hasButtons = !!buttonsComp;
        let buttonType: 'URL' | 'QUICK_REPLY' | 'PHONE_NUMBER' | null = null;
        let buttonIndex: string = "1";
        
        if (hasButtons) {
            // Always add button_params when template has BUTTONS component
            // The simplified API may not return full button details, but WhatsApp requires params for URL buttons
            if (!requiredColumns.includes("button_params")) {
                requiredColumns.push("button_params");
            }
        }
        
        if (hasButtons && buttonsComp && (buttonsComp as any).buttons) {
            // Find first URL button (most common for dynamic parameters)
            const urlButton = (buttonsComp as any).buttons.find((btn: any) => btn.type === 'URL');
            if (urlButton) {
                buttonType = 'URL';
                // Check if URL has placeholders (dynamic parameters)
                const urlText = urlButton.url || '';
                if (urlText.includes('{{')) {
                    // Button has dynamic parameters, we'll need button_params
                    requiredColumns.push('button_params');
                }
            } else {
                // Check for other button types
                const quickReplyButton = (buttonsComp as any).buttons.find((btn: any) => btn.type === 'QUICK_REPLY');
                const phoneButton = (buttonsComp as any).buttons.find((btn: any) => btn.type === 'PHONE_NUMBER');
                if (quickReplyButton) {
                    buttonType = 'QUICK_REPLY';
                } else if (phoneButton) {
                    buttonType = 'PHONE_NUMBER';
                }
            }
        }
        
        onTemplateMetaChangeRef.current?.({
            templateName: selectedTemplate.name,
            category: selectedTemplate.category || null,
            requiredColumns,
            bodyExpected,
            headerExpected,
            headerType: normalizedHeaderType,
            hasButtons,
            buttonType,
            buttonIndex,
        });
    }, [selectedTemplate]); // Removed onContentChange and onTemplateMetaChange from dependencies

    useEffect(() => {
        if (!selectedTemplate) {
            onContentChangeRef.current(null);
            return;
        }
        const payload = {
            type: 'template',
            content: {
                      template_name: selectedTemplate.name,
                      language: templateLanguage,
                      use_saved_params: true,
                      header_type: templateHeaderType,
                      unsupported_header_type: !!(templateHeaderType && templateHeaderType !== 'TEXT' && templateHeaderType !== 'IMAGE'),
                      body_expected: templateBodyExpected,
                      header_text_expected: templateHeaderTextExpected,
                  },
        };
        onContentChangeRef.current(payload);
    }, [
        selectedTemplate,
        templateLanguage,
        templateHeaderType,
        templateBodyExpected,
        templateHeaderTextExpected,
        // Removed onContentChange from dependencies to prevent infinite loops
    ]);

    const [expandedTemplate, setExpandedTemplate] = useState<string | null>(null);

    const toggleExpand = (templateName: string) => {
        setExpandedTemplate(prev => prev === templateName ? null : templateName);
    };

    return (
        <div className="space-y-3">
            <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                    className="pl-8 h-8 text-xs"
                    placeholder="Search templates..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            <div className="border rounded overflow-hidden">
                {loadingTemplates ? (
                    <div className="flex items-center justify-center text-gray-500 py-8 text-xs">
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading templates...
                    </div>
                ) : filteredTemplates.length === 0 ? (
                    <div className="text-center text-gray-500 py-8 text-xs">No templates found</div>
                ) : (
                    <div className="max-h-[300px] overflow-y-auto">
                        <Table>
                            <TableHeader className="bg-[#e0f7fa] sticky top-0 z-10">
                                <TableRow className="border-b border-gray-200">
                                    <TableHead className="text-xs font-semibold py-2.5 px-3 w-12 text-center border-r border-gray-200">S.No</TableHead>
                                    <TableHead className="text-xs font-semibold py-2.5 px-3 border-r border-gray-200">Template Name</TableHead>
                                    <TableHead className="text-xs font-semibold py-2.5 px-3 w-28 border-r border-gray-200">Category</TableHead>
                                    <TableHead className="text-xs font-semibold py-2.5 px-3 w-24 border-r border-gray-200">Status</TableHead>
                                    <TableHead className="text-xs font-semibold py-2.5 px-3 w-16 text-center">View</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredTemplates.map((tpl, index) => {
                                    const isSelected = tpl.name === selectedTemplateName;
                                    const isExpanded = expandedTemplate === tpl.name;
                                    const body = getComponent(tpl, 'BODY');
                                    return (
                                        <React.Fragment key={tpl.name}>
                                            <TableRow
                                                className={`cursor-pointer transition-all duration-200 border-b border-gray-100 ${isSelected ? 'bg-[#00b2b8]/10 border-l-2 border-l-[#00b2b8]' : 'hover:bg-gray-50'}`}
                                                onClick={() => setSelectedTemplateName(tpl.name)}
                                            >
                                                <TableCell className="py-2.5 px-3 text-center border-r border-gray-100">
                                                    <span className="text-xs font-medium text-gray-500">{index + 1}</span>
                                                </TableCell>
                                                <TableCell className="py-2.5 px-3 border-r border-gray-100">
                                                    <span className={`text-sm font-medium ${isSelected ? 'text-[#00b2b8]' : 'text-gray-800'}`}>
                                                        {tpl.name}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="py-2.5 px-3 border-r border-gray-100">
                                                    <Badge variant="outline" className="text-[11px] px-2 py-0.5 font-medium">
                                                        {tpl.category || '-'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="py-2.5 px-3 border-r border-gray-100">
                                                    <Badge
                                                        variant="secondary"
                                                        className={`text-[11px] px-2 py-0.5 font-medium ${
                                                            tpl.status === 'APPROVED'
                                                                ? 'bg-emerald-100 text-emerald-700'
                                                                : tpl.status === 'PENDING'
                                                                    ? 'bg-amber-100 text-amber-700'
                                                                    : 'bg-gray-100 text-gray-600'
                                                        }`}
                                                    >
                                                        {tpl.status || '-'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="py-2.5 px-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            toggleExpand(tpl.name);
                                                        }}
                                                        className={`p-1.5 rounded-full transition-all duration-200 ${isExpanded ? 'bg-[#00b2b8] text-white' : 'hover:bg-gray-100 text-gray-500 hover:text-[#00b2b8]'}`}
                                                        title={isExpanded ? 'Hide message' : 'View message'}
                                                    >
                                                        {isExpanded ? (
                                                            <EyeOff className="w-4 h-4" />
                                                        ) : (
                                                            <Eye className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                </TableCell>
                                            </TableRow>
                                            {isExpanded && body?.text && (
                                                <TableRow className="bg-gradient-to-r from-[#00b2b8]/5 to-transparent">
                                                    <TableCell colSpan={5} className="py-3 px-4">
                                                        <div className="text-sm text-gray-700 whitespace-pre-wrap bg-white p-3 rounded-lg border border-[#00b2b8]/20 shadow-sm max-h-40 overflow-y-auto">
                                                            {body.text}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </div>
        </div>
    );
}