import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { toast } from 'react-hot-toast';
import { ScrollArea } from '@/components/ui/scroll-area.tsx';

interface Template {
  template_name: string;
  template_body: any;
  template_vars: Record<string, string>;
}

interface TemplateDialogProps {
  waId: string;
  customerId: string;
  name: string;
  email: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function TemplateDialog({
                                         customerId,
                                         open,
                                         onOpenChange,
                                       }: TemplateDialogProps) {
  const [tab, setTab] = useState<'input' | 'preview'>('input');
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  useEffect(() => {
    if (open) {
      fetchTemplates();
    }
  }, [open]);

  const fetchTemplates = async () => {
    try {
      const res = await fetch('https://whatsapp.olivaclinic.com/templates/', {
        headers: {
          Accept: 'application/json',
        },
      });
      const data = await res.json();
      setTemplates(data);
    } catch (error) {
      toast.error('Failed to load templates');
    }
  };

  const handleSend = async () => {
    if (!selectedTemplate || !customerId) return;

    setLoading(true);
    try {
      const url = `https://whatsapp.olivaclinic.com/templates/${customerId}/${selectedTemplate.template_name}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: '', // backend expects empty body
      });

      if (res.ok) {
        toast.success('Template sent!');
        onOpenChange(false);
        setSelectedTemplate(null);
        setTab('input');
      } else {
        throw new Error();
      }
    } catch (error) {
      toast.error('Failed to send template');
    } finally {
      setLoading(false);
    }
  };

  const handleTemplateSelect = (name: string) => {
    const selected = templates.find((tpl) => tpl.template_name === name) || null;
    setSelectedTemplate(selected);
  };

  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Feedback Template</DialogTitle>
          </DialogHeader>
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger value="input">Input</TabsTrigger>
              <TabsTrigger value="preview" disabled>Preview</TabsTrigger>
            </TabsList>

            <TabsContent value="input">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Choose Template
                  </label>
                  <select
                      className="w-full border rounded p-2 text-sm bg-white"
                      value={selectedTemplate?.template_name || ''}
                      onChange={(e) => handleTemplateSelect(e.target.value)}
                  >
                    <option value="">-- Select a template --</option>
                    {templates.map((tpl) => (
                        <option key={tpl.template_name} value={tpl.template_name}>
                          {tpl.template_name}
                        </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <Button onClick={handleSend} disabled={!selectedTemplate || loading}>
                    {loading ? 'Sending...' : 'Send'}
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="preview">
              <ScrollArea className="bg-gray-50 p-4 rounded border text-sm max-h-[400px]">
                <p>Preview currently disabled</p>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
  );
}
