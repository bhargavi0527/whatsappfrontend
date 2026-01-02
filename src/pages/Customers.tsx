import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/Layout/AppLayout';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Phone, Eye, Loader2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";

interface Customer {
  id: string;
  name: string;
  phone: string;
  status?: 'active' | 'inactive' | 'pending';
  lastMessage?: string;
  timestamp?: string;
  // Flow step information
  last_step?: string | null;
  step_reached_at?: string | null;
  step_description?: string | null;
  step_name?: string | null;
}

// ✅ Utility function to format phone numbers
const formatPhoneNumber = (phoneNumber: string) => {
  // Check if the number is valid and not a placeholder
  if (!phoneNumber || phoneNumber === 'No phone') {
    return 'No phone';
  }

  // Remove all non-digit characters
  const cleaned = ('' + phoneNumber).replace(/\D/g, '');

  // Example for a number with a country code (e.g., 917729992376)
  const indianMatch = cleaned.match(/^(\d{2})(\d{5})(\d{5})$/);
  if (indianMatch) {
    return `+${indianMatch[1]} ${indianMatch[2]} ${indianMatch[3]}`;
  }

  // Example for a standard 10-digit number: (999) 999-9999
  const standardMatch = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
  if (standardMatch) {
    return `(${standardMatch[1]}) ${standardMatch[2]}-${standardMatch[3]}`;
  }

  // Return the original number if no pattern matches
  return phoneNumber;
};

export default function Customers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;
  const { toast } = useToast();

  // Handle page change
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    window.scrollTo(0, 0);
  };

  // Fetch customers from API with flow steps
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/customer/?skip=${(page - 1) * limit}&limit=${limit}&include_flow_step=true&flow_type=treatment`);
        const data = response.data;
        
        // Set total items and calculate total pages
        setTotalItems(data.total || 0);
        setTotalPages(Math.ceil((data.total || 1) / limit));

        // Transform customers data with flow steps
        const transformedCustomers = data.items.map((customer: any, index: number) => {
          const flowStep = data.flow_steps?.[customer.wa_id];
          
          return {
            id: customer.id || customer.customer_id || index.toString(),
            name: customer.name || customer.full_name || customer.customer_name || 'Unknown Customer',
            phone: customer.wa_id || customer.phone || customer.phone_number || customer.mobile || customer.contact || 'No phone',
            status: customer.customer_status || 'active',
            lastMessage: customer.last_message || 'No recent messages',
            timestamp: customer.last_activity || 'Unknown time',
            // Flow step information
            last_step: flowStep?.last_step || null,
            step_reached_at: flowStep?.reached_at || null,
            step_description: flowStep?.description || null,
            step_name: flowStep?.step_name || null
          };
        });

        setCustomers(transformedCustomers);
      } catch (error) {
        console.error('Error fetching customers:', error);
        toast({
          title: "Error",
          description: "Failed to fetch customers. Please try again.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, [page, limit, toast]);

  const handleAddCustomer = () => {
    if (!newCustomer.name.trim() || !newCustomer.phone.trim()) {
      toast({
        title: "Error",
        description: "Please fill in both name and phone number",
        variant: "destructive"
      });
      return;
    }

    const customer: Customer = {
      id: Date.now().toString(),
      name: newCustomer.name.trim(),
      phone: newCustomer.phone.trim(),
      status: 'active',
      lastMessage: 'New conversation started',
      timestamp: 'Just now'
    };

    setCustomers(prev => [customer, ...prev]);
    setNewCustomer({ name: '', phone: '' });
    setIsDialogOpen(false);

    toast({
      title: "Success",
      description: `New customer ${customer.name} added successfully`,
    });
  };

  const handleViewCustomer = (customer: Customer) => {
    toast({
      title: "Opening Conversation",
      description: `Opening conversation with ${customer.name}`,
    });

    // Navigate to conversations page with ?client=<customer.id>
    navigate(`/conversations?client=${customer.id}`);
  };

  // Filter customers based on search term
  const filteredCustomers = searchTerm
    ? customers.filter(customer =>
        customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (customer.last_step && customer.last_step.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    : customers;

  if (loading) {
    return (
      <AppLayout>
        <div className="flex-1 overflow-auto p-3 sm:p-4 md:p-6">
          <div className="p-6 bg-white border-b border-gray-200">
            <div className="flex items-center justify-center h-64">
              <div className="flex items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-gray-600">Loading customers...</span>
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex-1 flex flex-col h-screen bg-gray-50">
        <div className="p-3 sm:p-4 md:p-6 bg-white border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4 sm:mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#00b2b8] flex items-center gap-2">
                Customers
                <span className="bg-[#e6fafd] text-[#00b2b8] text-xs px-2 py-1 rounded-full">
                  {totalItems}
                </span>
              </h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1">Manage your customer database</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="Search customers..."
                    className="pl-10 w-full sm:w-64"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-[#00b2bb] hover:bg-[#0099a8] text-white">
                      <Plus className="w-4 h-4 mr-2" /> Add Customer
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Add New Customer</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Customer Name</Label>
                        <Input
                            id="name"
                            placeholder="Enter customer name"
                            value={newCustomer.name}
                            onChange={(e) => setNewCustomer(prev => ({ ...prev, name: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input
                            id="phone"
                            placeholder="+1 (555) 123-4567"
                            value={newCustomer.phone}
                            onChange={(e) => setNewCustomer(prev => ({ ...prev, phone: e.target.value }))}
                        />
                      </div>
                      <div className="flex gap-2 pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          className="bg-[#00b2bb] text-white hover:bg-[#0099a8]"
                          onClick={handleAddCustomer}
                        >
                          Add Customer
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </div>
          
          <div className="flex-1 overflow-auto p-3 sm:p-4 md:p-6">
            {loading ? (
              <div className="p-6 bg-white border-b border-gray-200">
                <div className="flex items-center justify-center h-64">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span className="text-gray-600">Loading customers...</span>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden md:block bg-white rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold">Name</TableHead>
                        <TableHead className="font-semibold">Phone Number</TableHead>
                        <TableHead className="font-semibold">Flow Step</TableHead>
                        <TableHead className="font-semibold text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCustomers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center py-8">
                            <p className="text-gray-500">
                              {searchTerm ? 'No customers found matching your search.' : 'No customers found.'}
                            </p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredCustomers.map((customer) => (
                          <TableRow key={customer.id} className="hover:bg-gray-50">
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                  <span className="text-sm font-semibold text-blue-700">
                                    {customer.name.split(' ').map(n => n[0]).join('')}
                                  </span>
                                </div>
                                <div>
                                  <div className="font-medium text-gray-900">{customer.name}</div>
                                  <Badge
                                    variant={customer.status === 'active' ? 'default' : 'secondary'}
                                    className={customer.status === 'active' ? 'bg-green-100 text-green-800 text-xs' : 'text-xs'}
                                  >
                                    {customer.status}
                                  </Badge>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-gray-500" />
                                <span className="text-gray-700">
                                  {formatPhoneNumber(customer.phone)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {customer.last_step ? (
                                <div className="space-y-1">
                                  <Badge 
                                    variant="outline" 
                                    className="text-xs bg-blue-50 text-blue-700 border-blue-200"
                                  >
                                    {customer.last_step}
                                  </Badge>
                                  {customer.step_reached_at && (
                                    <p className="text-xs text-gray-500">
                                      {new Date(customer.step_reached_at).toLocaleDateString()}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <span className="text-gray-400 text-sm">No flow data</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                onClick={() => handleViewCustomer(customer)}
                                variant="outline"
                                size="sm"
                                className="h-9 px-3"
                              >
                                View
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-3">
                  {filteredCustomers.length === 0 ? (
                    <Card>
                      <CardContent className="p-6 text-center">
                        <p className="text-gray-500">
                          {searchTerm ? 'No customers found matching your search.' : 'No customers found.'}
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    filteredCustomers.map((customer) => (
                      <Card key={customer.id} className="hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                                <span className="text-sm font-semibold text-blue-700">
                                  {customer.name.split(' ').map(n => n[0]).join('')}
                                </span>
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">{customer.name}</div>
                                <Badge
                                  variant={customer.status === 'active' ? 'default' : 'secondary'}
                                  className={customer.status === 'active' ? 'bg-green-100 text-green-800 text-xs mt-1' : 'text-xs mt-1'}
                                >
                                  {customer.status}
                                </Badge>
                              </div>
                            </div>
                            <Button
                              onClick={() => handleViewCustomer(customer)}
                              variant="outline"
                              size="sm"
                              className="flex-shrink-0"
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600 pt-2 border-t border-gray-100">
                            <Phone className="w-4 h-4 flex-shrink-0" />
                            <span className="truncate">{formatPhoneNumber(customer.phone)}</span>
                          </div>
                          {customer.last_step && (
                            <div className="flex items-center gap-2 text-sm text-gray-600 pt-2 border-t border-gray-100">
                              <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                              <div className="flex-1">
                                <p className="text-xs font-medium text-blue-700">{customer.last_step}</p>
                                {customer.step_reached_at && (
                                  <p className="text-xs text-gray-500">
                                    {new Date(customer.step_reached_at).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
          
          {/* Pagination - Bottom */}
          {totalPages > 1 && (
            <div className="px-3 sm:px-4 md:px-6 py-4 bg-white border-t border-gray-200">
              <div className="flex flex-col sm:flex-row items-center justify-between">
                <div className="text-sm text-gray-500 mb-2 sm:mb-0">
                  Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to{' '}
                  <span className="font-medium">
                    {Math.min(page * limit, totalItems)}
                  </span>{' '}
                  of <span className="font-medium">{totalItems}</span> customers
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page === 1}
                    className="h-9 px-3"
                  >
                    Previous
                  </Button>
                  
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (page <= 3) {
                        pageNum = i + 1;
                      } else if (page >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = page - 2 + i;
                      }
                      
                      return (
                        <Button
                          key={pageNum}
                          variant={page === pageNum ? "default" : "outline"}
                          size="sm"
                          className={`h-9 w-9 p-0 ${page === pageNum ? 'bg-[#00b2bb] text-white' : ''}`}
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    
                    {totalPages > 5 && page < totalPages - 2 && (
                      <span className="px-2">...</span>
                    )}
                    
                    {totalPages > 5 && page < totalPages - 1 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 w-9 p-0"
                        onClick={() => handlePageChange(totalPages)}
                      >
                        {totalPages}
                      </Button>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                    disabled={page >= totalPages}
                    className="h-9 px-3"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </AppLayout>
  );
}