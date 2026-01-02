
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Edit, Trash2, BarChart3 } from "lucide-react";

interface WhatsAppTemplate {
  id: string;
  name: string;
  category: string;
  language: string;
  status: 'approved' | 'pending' | 'rejected';
  content: string;
  usage: number;
  performance: {
    sent: number;
    delivered: number;
    read: number;
    replied: number;
  };
}

const templates: WhatsAppTemplate[] = [
  {
    id: '1',
    name: 'order_confirmation',
    category: 'Transactional',
    language: 'en',
    status: 'approved',
    content: 'Hello {{customer_name}}, your order #{{order_id}} has been confirmed. Expected delivery: {{delivery_date}}.',
    usage: 1247,
    performance: { sent: 1247, delivered: 1195, read: 1089, replied: 234 }
  },
  {
    id: '2',
    name: 'delivery_update',
    category: 'Transactional',
    language: 'en',
    status: 'approved',
    content: 'Your order #{{order_id}} is out for delivery. Track: {{tracking_link}}',
    usage: 892,
    performance: { sent: 892, delivered: 856, read: 723, replied: 156 }
  }
];

export function TemplateManager() {
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">WhatsApp Template Manager</h2>
        <Button className="bg-green-500 hover:bg-green-600">
          <Plus className="w-4 h-4 mr-2" />
          New Template
        </Button>
      </div>

      <Tabs defaultValue="templates" className="space-y-6">
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="templates">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Template List */}
            <Card>
              <CardHeader>
                <CardTitle>Template Library</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {templates.map(template => (
                    <div
                      key={template.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors hover:bg-gray-50 ${
                        selectedTemplate?.id === template.id ? 'ring-2 ring-green-500 bg-green-50' : ''
                      }`}
                      onClick={() => setSelectedTemplate(template)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{template.name}</h4>
                        <Badge className={getStatusColor(template.status)}>
                          {template.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{template.category} • {template.language}</p>
                      <p className="text-xs text-gray-500 truncate">{template.content}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-500">{template.usage} uses</span>
                        <div className="flex space-x-1">
                          <Button size="sm" variant="ghost" className="p-1 h-auto">
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="ghost" className="p-1 h-auto text-red-600">
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Template Editor */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedTemplate ? (isEditing ? 'Edit Template' : 'Template Details') : 'Select a Template'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedTemplate ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Template Name</Label>
                      <Input
                        id="name"
                        value={selectedTemplate.name}
                        disabled={!isEditing}
                      />
                    </div>
                    <div>
                      <Label htmlFor="category">Category</Label>
                      <Input
                        id="category"
                        value={selectedTemplate.category}
                        disabled={!isEditing}
                      />
                    </div>
                    <div>
                      <Label htmlFor="content">Template Content</Label>
                      <Textarea
                        id="content"
                        value={selectedTemplate.content}
                        disabled={!isEditing}
                        rows={4}
                      />
                    </div>
                    <div className="flex space-x-2">
                      {isEditing ? (
                        <>
                          <Button size="sm" className="bg-green-500 hover:bg-green-600">
                            Save Changes
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setIsEditing(false)}>
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" onClick={() => setIsEditing(true)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit Template
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500">Select a template to view or edit details</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {templates.map(template => (
              <Card key={template.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">{template.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Sent:</span>
                      <span className="font-medium">{template.performance.sent}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Delivered:</span>
                      <span className="font-medium">{template.performance.delivered}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Read:</span>
                      <span className="font-medium">{template.performance.read}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Replied:</span>
                      <span className="font-medium">{template.performance.replied}</span>
                    </div>
                    <div className="pt-2">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Read Rate</span>
                        <span>{Math.round((template.performance.read / template.performance.delivered) * 100)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${(template.performance.read / template.performance.delivered) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
