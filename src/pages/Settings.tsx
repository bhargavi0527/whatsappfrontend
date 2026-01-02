import React, { useState } from 'react';
import { AppLayout } from '../components/Layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TemplateManager from "@/components/templates/TemplateManager";

export default function Settings() {
  const [apiKey, setApiKey] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [autoReply, setAutoReply] = useState(true);
  const [greetingMessage, setGreetingMessage] = useState('Hello! Thank you for contacting us. How can we help you today?');
  const [awayMessage, setAwayMessage] = useState('We are currently away. We will get back to you as soon as possible.');

  return (
    <AppLayout>
      <div className="flex-1 overflow-y-auto bg-[#f8fafc]">
        <div className="p-6 max-w-6xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
            <p className="text-gray-600 mt-2">Manage your WhatsApp Business API configuration and advanced features</p>
          </div>

          <Tabs defaultValue="api" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 bg-white p-1 rounded-lg border border-gray-100">
              <TabsTrigger value="api" className="data-[state=active]:bg-[#e6fafd] data-[state=active]:text-[#00b2bb]">API Config</TabsTrigger>
              
              <TabsTrigger value="team" className="data-[state=active]:bg-[#e6fafd] data-[state=active]:text-[#00b2bb]">Team</TabsTrigger>
              <TabsTrigger value="routing" className="data-[state=active]:bg-[#e6fafd] data-[state=active]:text-[#00b2bb]">Chat Routing</TabsTrigger>
            </TabsList>

            <TabsContent value="api">
              {/* WhatsApp API Configuration */}
              <Card className="border border-gray-100 shadow-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-gray-900">
                    WhatsApp Business API Configuration
                    <Badge className="bg-[#e6fafd] text-[#00b2bb] border border-[#00b2bb]">Connected</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="api-key">API Access Token</Label>
                    <Input
                      id="api-key"
                      type="password"
                      placeholder="Enter your WhatsApp Business API token"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="border-gray-200 focus:border-[#00b2bb] focus:ring-[#00b2bb]"
                    />
                    <p className="text-sm text-gray-500">
                      Get your API token from the WhatsApp Business Platform
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="webhook">Webhook URL</Label>
                    <Input
                      id="webhook"
                      type="url"
                      placeholder="https://your-domain.com/webhook"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      className="border-gray-200 focus:border-[#00b2bb] focus:ring-[#00b2bb]"
                    />
                    <p className="text-sm text-gray-500">
                      URL where WhatsApp will send incoming messages
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Phone Number ID</Label>
                      <Input value="123456789012345" disabled className="bg-gray-50" />
                    </div>
                    <div className="space-y-2">
                      <Label>Business Account ID</Label>
                      <Input value="987654321098765" disabled className="bg-gray-50" />
                    </div>
                  </div>

                  <Button className="bg-[#00b2bb] hover:bg-[#0097a1] text-white">
                    Test Connection
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

           

           

            <TabsContent value="team">
              {/* Team & Permissions */}
              <Card className="border border-gray-100 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-gray-900">Team Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:border-[#00b2bb]/20 transition-all duration-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#e6fafd] rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-[#00b2bb]">JD</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">John Doe</p>
                          <p className="text-sm text-gray-500">john@company.com</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline" className="border-[#00b2bb] text-[#00b2bb]">Admin</Badge>
                        <Switch defaultChecked className="data-[state=checked]:bg-[#00b2bb]" />
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:border-[#00b2bb]/20 transition-all duration-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#e6fafd] rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-[#00b2bb]">SM</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Sarah Miller</p>
                          <p className="text-sm text-gray-500">sarah@company.com</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline" className="border-[#00b2bb] text-[#00b2bb]">Agent</Badge>
                        <Switch defaultChecked className="data-[state=checked]:bg-[#00b2bb]" />
                      </div>
                    </div>
                  </div>
                  
                  <Button 
                    variant="outline" 
                    className="w-full border-[#00b2bb] text-[#00b2bb] hover:bg-[#e6fafd] hover:text-[#00b2bb]"
                  >
                    Invite Team Member
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="routing">
              {/* Chat Routing */}
              <div className="space-y-6">
                <Card className="border border-gray-100 shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-gray-900">Chat Routing & Assignment</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-gray-900">Auto-assign conversations</h4>
                        <p className="text-sm text-gray-500">Automatically assign new chats to available agents</p>
                      </div>
                      <Switch defaultChecked className="data-[state=checked]:bg-[#00b2bb]" />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Assignment Method</Label>
                      <select className="w-full p-2 border border-gray-200 rounded-md focus:border-[#00b2bb] focus:ring-[#00b2bb]">
                        <option>Round Robin</option>
                        <option>Least Active</option>
                        <option>Skills Based</option>
                        <option>Manual Assignment</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label>Maximum concurrent chats per agent</Label>
                      <Input 
                        type="number" 
                        defaultValue="5" 
                        className="border-gray-200 focus:border-[#00b2bb] focus:ring-[#00b2bb]"
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

          {/* Save Changes */}
          <div className="flex justify-end">
            <Button className="bg-green-500 hover:bg-green-600">
              Save All Changes
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
