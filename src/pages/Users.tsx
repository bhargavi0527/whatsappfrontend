import React, { useState } from 'react';
import { AppLayout } from '../components/Layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, userApi, organizationApi } from '@/lib/api';
import { Plus, Mail, Phone, Shield, Edit, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { EditUserDialog } from "@/components/Users/EditUserDialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery as useReactQuery } from '@tanstack/react-query';
import { CreateUserDialog } from '@/components/Users/CreateUserDialog';
import { useAuth } from '@/contexts/AuthContext';
import { isSuperAdmin, getFilteringOrganizationId } from '@/utils/roleUtils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  role: string;
  created_at: string;
}

// Mock client data
const mockClients = [
  { id: '1', name: 'Sarah Johnson' },
  { id: '2', name: 'Mike Chen' },
  { id: '3', name: 'Emma Wilson' },
];

export default function Users() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [editUser, setEditUser] = React.useState<User | null>(null);
  const [deleteLoading, setDeleteLoading] = React.useState<string | null>(null);
  const [showEditDialog, setShowEditDialog] = React.useState(false);
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null);
  const limit = 10;
  const isSuperAdminUser = isSuperAdmin(user);

  // Fetch organizations for Super Admin filter
  const { data: organizationsData } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => organizationApi.getOrganizations({ limit: 1000 }),
    enabled: isSuperAdminUser,
  });

  // Get organization_id for filtering
  const filterOrgId = getFilteringOrganizationId(user, selectedOrganizationId || undefined);

  const { data: usersData, isLoading, error, refetch } = useQuery({
    queryKey: ['users', page, filterOrgId],
    queryFn: async () => {
      const response = await userApi.getUsers({
        skip: (page - 1) * limit,
        limit: limit,
        organization_id: filterOrgId || undefined,
      });
      setTotalItems(response.total || 0);
      setTotalPages(Math.ceil((response.total || 1) / limit));
      return response.items;
    }
  });

  const users = usersData || [];

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    window.scrollTo(0, 0);
  };

  const handleCreateUserSuccess = () => {
    window.location.reload();
  };
  const deleteUser = async (userId: string) => {
    setDeleteLoading(userId);
    try {
      await api.delete(`/user/${userId}`);
      await refetch();
    } finally {
      setDeleteLoading(null);
    }
  };

  return (
    <AppLayout>
      <div className="flex-1 bg-[#f8fafc]">
        <div className="p-3 sm:p-4 md:p-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">All Users</h1>
              <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2">Manage your team members and their roles</p>
            </div>
            <Button
              className="bg-[#00b2bb] text-white hover:bg-[#0099a8] font-semibold w-full sm:w-auto"
              onClick={() => setIsNewUserOpen(true)}
            >
              <Plus className="w-4 h-4 mr-2" /> New User
            </Button>
          </div>

          {/* Organization Filter for Super Admin */}
          {isSuperAdminUser && organizationsData && (
            <Card className="border border-gray-100 shadow-sm mb-4">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <Label htmlFor="organization-filter" className="text-sm font-medium">
                    Filter by Organization:
                  </Label>
                  <Select
                    value={selectedOrganizationId || 'all'}
                    onValueChange={(value) => setSelectedOrganizationId(value === 'all' ? null : value)}
                  >
                    <SelectTrigger className="w-[250px]">
                      <SelectValue placeholder="All Organizations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Organizations</SelectItem>
                      {organizationsData.items.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="border border-gray-100 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between bg-gray-50 border-b border-gray-100 rounded-t-md p-2">
             
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-[200px]" />
                        <Skeleton className="h-4 w-[150px]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <p className="text-red-500">Failed to load users</p>
              ) : (
                <>
                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto">
                    <Table className="min-w-full border border-gray-200 rounded-md">
                      <TableHeader>
                        <TableRow className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                          <TableHead className="uppercase tracking-wide text-xs font-bold text-gray-600 py-3 px-4 border-r">Name</TableHead>
                          <TableHead className="uppercase tracking-wide text-xs font-bold text-gray-600 py-3 px-4 border-r">Email</TableHead>
                          <TableHead className="uppercase tracking-wide text-xs font-bold text-gray-600 py-3 px-4 border-r">Phone</TableHead>
                          <TableHead className="uppercase tracking-wide text-xs font-bold text-gray-600 py-3 px-4 border-r">Role</TableHead>
                          <TableHead className="uppercase tracking-wide text-xs font-bold text-gray-600 py-3 px-4 text-center">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {users?.filter(user => {
                          // Remove John Doe Agent
                          if (user.first_name === 'John' && user.last_name === 'Doe' && (user.role === 'Agent' || user.role === undefined)) return false;
                          // Remove devi l
                          if (user.first_name === 'devi' && user.last_name === 'l') return false;
                          // Remove itachi uchiha
                          if (user.first_name === 'itachi' && user.last_name === 'uchiha') return false;
                          // Remove hi bye
                          if (user.first_name === 'hi' && user.last_name === 'bye') return false;
                          // Remove by email
                          if ([
                            'nikhilkadarla2004@gmail.com',
                            'devendarreddy4028@gmail.com',
                            'hi@gmail.com'
                          ].includes(user.email)) return false;
                          return true;
                        }).map((user, idx) => (
                          <TableRow key={user.id} className={"transition-colors group " + (idx % 2 === 1 ? "bg-gray-50" : "bg-white") + " border-b border-gray-100"}>
                            <TableCell className="py-2 px-3 align-middle border-r">
                              <span className="font-medium text-gray-900">{user.first_name} {user.last_name}</span>
                            </TableCell>
                            <TableCell className="py-2 px-3 align-middle border-r">{user.email}</TableCell>
                            <TableCell className="py-2 px-3 align-middle border-r">{user.phone_number || 'N/A'}</TableCell>
                            <TableCell className="py-2 px-3 align-middle border-r">
                              <Badge variant="outline" className="text-xs border-[#00b2bb] text-[#00b2bb] bg-[#e6f7f8] px-2 py-1 rounded">
                                <Shield className="inline w-3 h-3 mr-1 text-[#00b2bb]" />
                                {user.role_obj?.display_name || (user.role === 'ADMIN' ? 'Organization Admin' : user.role === 'ORG_ADMIN' ? 'Organization Admin' : user.role || 'Agent')}
                              </Badge>
                            </TableCell>
                            <TableCell className="py-2 px-3 align-middle text-center space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-gray-200 text-[#00b2bb] hover:bg-[#e6f7f8]"
                                onClick={() => { setEditUser(user); setShowEditDialog(true); }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="text-red-600 hover:bg-red-50"
                                      disabled={deleteLoading === user.id}
                                      onClick={async () => {
                                        if (window.confirm('Are you sure you want to delete this user?')) {
                                          await deleteUser(user.id);
                                        }
                                      }}
                                    >
                                      {deleteLoading === user.id ? (
                                        <span className="animate-pulse"><Trash2 className="w-5 h-5" /></span>
                                      ) : (
                                        <Trash2 className="w-5 h-5" />
                                      )}
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Delete</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    
                    {/* Pagination - Bottom */}
                    <div className="mt-6">
                      <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 bg-white rounded-lg border border-gray-200 shadow-sm">
                      <div className="text-sm text-gray-500 mb-2 sm:mb-0">
                        Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to{' '}
                        <span className="font-medium">
                          {Math.min(page * limit, totalItems)}
                        </span>{' '}
                        of <span className="font-medium">{totalItems}</span> users
                      </div>
                      
                      {totalPages > 1 && (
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
                      )}
                      </div>
                    </div>
                  </div>

                  {/* Mobile Card View */}
                  <div className="md:hidden space-y-3">
                    {users?.filter(user => {
                      // Remove John Doe Agent
                      if (user.first_name === 'John' && user.last_name === 'Doe' && (user.role === 'Agent' || user.role === undefined)) return false;
                      // Remove devi l
                      if (user.first_name === 'devi' && user.last_name === 'l') return false;
                      // Remove itachi uchiha
                      if (user.first_name === 'itachi' && user.last_name === 'uchiha') return false;
                      // Remove hi bye
                      if (user.first_name === 'hi' && user.last_name === 'bye') return false;
                      // Remove by email
                      if ([
                        'nikhilkadarla2004@gmail.com',
                        'devendarreddy4028@gmail.com',
                        'hi@gmail.com'
                      ].includes(user.email)) return false;
                      return true;
                    }).map((user) => (
                      <Card key={user.id} className="border border-gray-200">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <Avatar className="w-10 h-10 flex-shrink-0">
                                <AvatarFallback className="bg-[#e6f7f8] text-[#00b2bb]">
                                  {user.first_name[0]}{user.last_name[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-gray-900 truncate">{user.first_name} {user.last_name}</h3>
                                <Badge variant="outline" className="text-xs border-[#00b2bb] text-[#00b2bb] bg-[#e6f7f8] px-2 py-0.5 rounded mt-1">
                                  <Shield className="inline w-3 h-3 mr-1 text-[#00b2bb]" />
                                  {user.role || 'Agent'}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex gap-1 flex-shrink-0">
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-gray-200 text-[#00b2bb] hover:bg-[#e6f7f8] h-8 w-8 p-0"
                                onClick={() => { setEditUser(user); setShowEditDialog(true); }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:bg-red-50 h-8 w-8 p-0"
                                disabled={deleteLoading === user.id}
                                onClick={async () => {
                                  if (window.confirm('Are you sure you want to delete this user?')) {
                                    await deleteUser(user.id);
                                  }
                                }}
                              >
                                {deleteLoading === user.id ? (
                                  <span className="animate-pulse"><Trash2 className="w-4 h-4" /></span>
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Mail className="w-4 h-4 flex-shrink-0" />
                              <span className="truncate">{user.email}</span>
                            </div>
                            {user.phone_number && (
                              <div className="flex items-center gap-2 text-gray-600">
                                <Phone className="w-4 h-4 flex-shrink-0" />
                                <span>{user.phone_number}</span>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {/* Mobile Pagination */}
                    {totalPages > 1 && (
                      <div className="flex justify-center mt-4 space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(page - 1)}
                          disabled={page === 1}
                        >
                          Previous
                        </Button>
                        <div className="flex items-center px-4 text-sm text-gray-700">
                          {page} / {totalPages}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePageChange(page + 1)}
                          disabled={page >= totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
            {/* Pagination Controls - Bottom */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100">
                <div className="text-sm text-gray-500">
                  Page {page} of {totalPages}
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(Math.max(1, page - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                    disabled={page >= totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
      {editUser && (
        <EditUserDialog
          open={showEditDialog}
          onOpenChange={(open) => {
            setShowEditDialog(open);
            if (!open) setEditUser(null);
          }}
          user={editUser}
          onSuccess={() => {
            setShowEditDialog(false);
            setEditUser(null);
            refetch();
          }}
        />
      )}

<CreateUserDialog
            open={isNewUserOpen}
            onOpenChange={setIsNewUserOpen}
            onSuccess={handleCreateUserSuccess}
        />
    </AppLayout>
  );
} 