import React, { useState, useEffect } from 'react';
import { AppLayout } from '../components/Layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { organizationApi, Organization } from '@/lib/api';
import { Plus, Building, Edit, Trash2, Search, X, Eye, Download, Calendar } from 'lucide-react';
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from '@/contexts/AuthContext';

export default function Organizations() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role_obj?.name === 'SUPER_ADMIN';
  
  // Debug logging
  useEffect(() => {
    console.log('Organizations page - User:', user);
    console.log('Organizations page - isSuperAdmin:', isSuperAdmin);
  }, [user, isSuperAdmin]);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [viewingOrg, setViewingOrg] = useState<Organization | null>(null);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    slug: '',
    description: '',
    is_active: true,
  });

  const { data: organizationsData, isLoading, error: queryError, refetch } = useQuery({
    queryKey: ['organizations', searchTerm, statusFilter, fromDate, toDate],
    queryFn: async () => {
      const result = await organizationApi.getOrganizations({
        search: searchTerm || undefined,
        is_active: statusFilter === 'all' ? undefined : statusFilter === 'active',
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
        limit: 100,
      });
      console.log('Organizations fetched:', result);
      return result;
    },
    enabled: isSuperAdmin,
    onError: (error) => {
      console.error('Error fetching organizations:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to load organizations');
    },
  });

  const handleCreate = async () => {
    try {
      const newOrg = await organizationApi.createOrganization({
        name: formData.name,
        code: formData.code || undefined,
        slug: formData.slug || undefined,
        description: formData.description || undefined,
        is_active: formData.is_active,
      });
      console.log('Organization created:', newOrg);
      toast.success('Organization created successfully');
      setIsCreateDialogOpen(false);
      resetForm();
      // Invalidate and refetch all organization queries
      queryClient.invalidateQueries({ queryKey: ['organizations'], exact: false });
      // Use refetchQueries to ensure all matching queries are refetched
      queryClient.refetchQueries({ queryKey: ['organizations'], exact: false });
    } catch (error: any) {
      console.error('Error creating organization:', error);
      toast.error(error.message || 'Failed to create organization');
    }
  };

  const handleUpdate = async () => {
    if (!editingOrg) return;
    try {
      await organizationApi.updateOrganization(editingOrg.id, {
        name: formData.name,
        code: formData.code || undefined,
        slug: formData.slug || undefined,
        description: formData.description || undefined,
        is_active: formData.is_active,
      });
      toast.success('Organization updated successfully');
      setEditingOrg(null);
      resetForm();
      // Invalidate and refetch all organization queries
      queryClient.invalidateQueries({ queryKey: ['organizations'], exact: false });
      queryClient.refetchQueries({ queryKey: ['organizations'], exact: false });
    } catch (error: any) {
      toast.error(error.message || 'Failed to update organization');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this organization? This action cannot be undone.')) {
      return;
    }
    setDeleteLoading(id);
    try {
      await organizationApi.deleteOrganization(id);
      toast.success('Organization deleted successfully');
      setDeleteLoading(null);
      // Invalidate and refetch all organization queries
      queryClient.invalidateQueries({ queryKey: ['organizations'], exact: false });
      queryClient.refetchQueries({ queryKey: ['organizations'], exact: false });
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete organization');
    } finally {
      setDeleteLoading(null);
    }
  };

  const handleExportCSV = async () => {
    setExportLoading(true);
    try {
      const blob = await organizationApi.exportOrganizationsCSV({
        search: searchTerm || undefined,
        is_active: statusFilter === 'all' ? undefined : statusFilter === 'active',
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `organizations_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Organizations exported successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to export organizations');
    } finally {
      setExportLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      slug: '',
      description: '',
      is_active: true,
    });
  };

  const openEditDialog = (org: Organization) => {
    setEditingOrg(org);
    setFormData({
      name: org.name,
      code: org.code || '',
      slug: org.slug || '',
      description: org.description || '',
      is_active: org.is_active,
    });
  };

  const openViewDialog = (org: Organization) => {
    setViewingOrg(org);
  };

  const closeEditDialog = () => {
    setEditingOrg(null);
    resetForm();
  };

  const closeViewDialog = () => {
    setViewingOrg(null);
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  if (!isSuperAdmin) {
    return (
      <AppLayout>
        <div className="p-6">
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-gray-500">You don't have permission to access this page.</p>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  const organizations = organizationsData?.items || [];
  const hasActiveFilters = searchTerm || statusFilter !== 'all' || fromDate || toDate;
  
  // Debug logging for organizations data
  useEffect(() => {
    console.log('Organizations data:', organizationsData);
    console.log('Organizations list:', organizations);
    console.log('Is loading:', isLoading);
    console.log('Query error:', queryError);
  }, [organizationsData, organizations, isLoading, queryError]);

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Organizations</h1>
              <p className="text-gray-500 mt-1">{organizationsData?.total || 0} Total Organizations</p>
            </div>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            New Organization
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex-1 min-w-[200px] relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search organizations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                <Input
                  type="date"
                  placeholder="From date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="pl-10 w-[160px]"
                />
              </div>
              
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
                <Input
                  type="date"
                  placeholder="To date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="pl-10 w-[160px]"
                />
              </div>

              <Button
                variant="outline"
                onClick={handleExportCSV}
                disabled={exportLoading}
              >
                {exportLoading ? (
                  <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-2" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                Export CSV
              </Button>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setFromDate('');
                    setToDate('');
                  }}
                >
                  <X className="w-4 h-4 mr-2" />
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Organizations Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Organizations ({organizationsData?.total || 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : queryError ? (
              <div className="text-center py-12">
                <Building className="w-12 h-12 text-red-400 mx-auto mb-4" />
                <p className="text-red-500 mb-2">Error loading organizations</p>
                <p className="text-sm text-gray-500">{queryError instanceof Error ? queryError.message : 'Unknown error'}</p>
              </div>
            ) : organizations.length === 0 ? (
              <div className="text-center py-12">
                <Building className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No organizations found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>NAME</TableHead>
                      <TableHead>CODE</TableHead>
                      <TableHead>DESCRIPTION</TableHead>
                      <TableHead>STATUS</TableHead>
                      <TableHead>CREATED DATE</TableHead>
                      <TableHead>LAST MODIFIED</TableHead>
                      <TableHead className="text-right">ACTIONS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {organizations.map((org) => (
                      <TableRow key={org.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Building className="w-4 h-4 text-gray-400" />
                            <div>
                              <div className="font-medium">{org.name}</div>
                              <div className="text-xs text-gray-500">Organization</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {org.code ? (
                            <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">{org.code}</code>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {org.description || <span className="text-gray-400">—</span>}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={org.is_active ? "default" : "secondary"} className="gap-1">
                            <div className={`w-2 h-2 rounded-full ${org.is_active ? 'bg-green-500' : 'bg-gray-400'}`} />
                            {org.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {formatDateTime(org.created_at)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {formatDateTime(org.updated_at)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openViewDialog(org)}
                              title="View"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditDialog(org)}
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(org.id)}
                              disabled={deleteLoading === org.id}
                              title="Delete"
                            >
                              {deleteLoading === org.id ? (
                                <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4 text-red-500" />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* View Dialog */}
        <Dialog open={viewingOrg !== null} onOpenChange={(open) => {
          if (!open) closeViewDialog();
        }}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Organization Details</DialogTitle>
            </DialogHeader>
            {viewingOrg && (
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-500">Name</Label>
                    <p className="font-medium">{viewingOrg.name}</p>
                  </div>
                  <div>
                    <Label className="text-gray-500">Code</Label>
                    <p className="font-medium">{viewingOrg.code || '—'}</p>
                  </div>
                  <div>
                    <Label className="text-gray-500">Slug</Label>
                    <p className="font-medium">{viewingOrg.slug || '—'}</p>
                  </div>
                  <div>
                    <Label className="text-gray-500">Status</Label>
                    <Badge variant={viewingOrg.is_active ? "default" : "secondary"}>
                      {viewingOrg.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-gray-500">Created Date</Label>
                    <p className="font-medium">{formatDateTime(viewingOrg.created_at)}</p>
                  </div>
                  <div>
                    <Label className="text-gray-500">Last Modified</Label>
                    <p className="font-medium">{formatDateTime(viewingOrg.updated_at)}</p>
                  </div>
                </div>
                {viewingOrg.description && (
                  <div>
                    <Label className="text-gray-500">Description</Label>
                    <p className="text-sm text-gray-700 mt-1">{viewingOrg.description}</p>
                  </div>
                )}
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={closeViewDialog}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create/Edit Dialog */}
        <Dialog open={isCreateDialogOpen || editingOrg !== null} onOpenChange={(open) => {
          if (!open) {
            setIsCreateDialogOpen(false);
            closeEditDialog();
          }
        }}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>
                {editingOrg ? 'Edit Organization' : 'Create New Organization'}
              </DialogTitle>
              <DialogDescription>
                {editingOrg 
                  ? 'Update the organization details below.'
                  : 'Fill in the details to create a new organization.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Organization name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  placeholder="e.g., RH0007"
                  maxLength={50}
                />
                <p className="text-xs text-gray-500">Unique organization code</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="organization-slug"
                />
                <p className="text-xs text-gray-500">Leave empty to auto-generate</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Organization description"
                  rows={3}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="is_active">Active</Label>
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  closeEditDialog();
                }}
              >
                Cancel
              </Button>
              <Button onClick={editingOrg ? handleUpdate : handleCreate}>
                {editingOrg ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
