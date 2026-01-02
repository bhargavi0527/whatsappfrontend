
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, MessageSquare } from "lucide-react";

interface Template {
  id: string;
  title: string;
  content: string;
  category: string;
  usage: number;
}

const templates: Template[] = [
  {
    id: '1',
    title: 'Welcome Message',
    content: 'Hi! Thank you for contacting us. How can we help you today?',
    category: 'Greeting',
    usage: 89
  },
  {
    id: '2',
    title: 'Order Status',
    content: 'Let me check your order status. Could you please provide your order number?',
    category: 'Support',
    usage: 67
  },
  {
    id: '3',
    title: 'Technical Issue',
    content: 'I understand you\'re experiencing a technical issue. Let me help you resolve this.',
    category: 'Support',
    usage: 45
  },
  {
    id: '4',
    title: 'Closing Message',
    content: 'Thank you for contacting us! Is there anything else I can help you with?',
    category: 'Closing',
    usage: 78
  }
];

interface MessageTemplatesProps {
  onSelectTemplate: (template: Template) => void;
}

export function MessageTemplates({ onSelectTemplate }: MessageTemplatesProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(templates.map(t => t.category)))];
  
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || template.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <Card className="shadow-sm border-0">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Quick Replies</CardTitle>
          <Button size="sm" className="bg-green-500 hover:bg-green-600">
            <Plus className="w-4 h-4 mr-2" />
            New Template
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex space-x-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search templates..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            {categories.map(category => (
              <Badge
                key={category}
                variant={selectedCategory === category ? "default" : "secondary"}
                className="cursor-pointer hover:bg-green-100 hover:text-green-800"
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </Badge>
            ))}
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {filteredTemplates.map(template => (
              <div
                key={template.id}
                className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => onSelectTemplate(template)}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-sm">{template.title}</h4>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="text-xs">
                      {template.usage} uses
                    </Badge>
                    <MessageSquare className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
                <p className="text-sm text-gray-600 truncate">{template.content}</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
