import React, { useState } from 'react';
import { AppLayout } from '../components/Layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { roleApi, Role, PermissionWithAccess, RolePermission } from '@/lib/api';
import { Plus, Shield, Edit, Trash2, Search, X } from 'lucide-react';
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
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from '@/contexts/AuthContext';

export default function Roles() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role_obj?.name === 'SUPER_ADMIN';

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<PermissionWithAccess[]>([]);
  const [permissionsLoading, setPermissionsLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    display_name: '',
    description: '',
    is_active: true,
  });

  const { data: rolesData, isLoading } = useQuery({
    queryKey: ['roles', searchTerm, statusFilter],
    queryFn: () => roleApi.getRoles({
      search: searchTerm || undefined,
      is_active: statusFilter === 'all' ? undefined : statusFilter === 'active',
      limit: 100,
    }),
    enabled: isSuperAdmin,
  });

  const handleCreate = async () => {
    try {
      await roleApi.createRole({
        name: formData.name,
        display_name: formData.display_name,
        description: formData.description || undefined,
        is_active: formData.is_active,
      });
      toast.success('Role created successfully');
      setIsCreateDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    } catch (error: any) {
      toast.error(error.message || 'Failed to create role');
    }
  };

  const handleUpdate = async () => {
    if (!editingRole) return;
    setUpdating(true);
    try {
      // Update role details
      await roleApi.updateRole(editingRole.id, {
        display_name: formData.display_name,
        description: formData.description || undefined,
        is_active: formData.is_active,
      });
      
      // Update permissions
      const permissionsToSave: RolePermission[] = permissions
        .filter(perm => perm.can_read || perm.can_write)
        .map(perm => ({
          permission_id: perm.permission_id,
          can_read: perm.can_read,
          can_write: perm.can_write
        }));

      await roleApi.updateRolePermissions(editingRole.id, {
        permissions: permissionsToSave
      });
      
      toast.success('Role updated successfully');
      setEditingRole(null);
      resetForm();
      setPermissions([]);
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    } catch (error: any) {
      toast.error(error.message || 'Failed to update role');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
      return;
    }
    setDeleteLoading(id);
    try {
      await roleApi.deleteRole(id);
      toast.success('Role deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete role');
    } finally {
      setDeleteLoading(null);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      display_name: '',
      description: '',
      is_active: true,
    });
  };

  const openEditDialog = async (role: Role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      display_name: role.display_name,
      description: role.description || '',
      is_active: role.is_active,
    });
    
    // Load permissions
    setPermissionsLoading(true);
    try {
      const data = await roleApi.getRolePermissions(role.id);
      setPermissions(data.permissions || []);
    } catch (error: any) {
      console.error('Error loading permissions:', error);
      toast.error(error.message || 'Failed to load permissions');
      setPermissions([]);
    } finally {
      setPermissionsLoading(false);
    }
  };

  const closeEditDialog = () => {
    setEditingRole(null);
    resetForm();
    setPermissions([]);
  };

  const handlePermissionChange = (permissionId: string, field: 'can_read' | 'can_write', checked: boolean) => {
    setPermissions(prev => prev.map(perm => {
      if (perm.permission_id === permissionId) {
        const updated = {
          ...perm,
          [field]: checked,
        };
        // If write is enabled, automatically enable read
        if (field === 'can_write' && checked) {
          updated.can_read = true;
        }
        return updated;
      }
      return perm;
    }));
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

  const roles = rolesData?.items || [];

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Roles & Permissions</h1>
            <p className="text-gray-500 mt-1">Manage user roles and their permissions</p>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create Role
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-4 items-center">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search roles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={(value: 'all' | 'active' | 'inactive') => setStatusFilter(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              {(searchTerm || statusFilter !== 'all') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                >
                  <X className="w-4 h-4 mr-2" />
                  Clear
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Roles Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Roles ({rolesData?.total || 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : roles.length === 0 ? (
              <div className="text-center py-12">
                <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No roles found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Display Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {roles.map((role) => (
                    <TableRow key={role.id}>
                      <TableCell>
                        <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">
                          {role.name}
                        </code>
                      </TableCell>
                      <TableCell className="font-medium">{role.display_name}</TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {role.description || <span className="text-gray-400">—</span>}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={role.is_active ? "default" : "secondary"}>
                          {role.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {new Date(role.created_at).toLocaleDateString()}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(role)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(role.id)}
                            disabled={deleteLoading === role.id}
                          >
                            {deleteLoading === role.id ? (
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
            )}
          </CardContent>
        </Card>

        {/* Create/Edit Dialog */}
        <Dialog open={isCreateDialogOpen || editingRole !== null} onOpenChange={(open) => {
          if (!open) {
            setIsCreateDialogOpen(false);
            closeEditDialog();
          }
        }}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingRole ? 'Edit Role' : 'Create New Role'}
              </DialogTitle>
              <DialogDescription>
                {editingRole 
                  ? 'Define role details and assign permissions.'
                  : 'Fill in the details to create a new role.'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 py-4">
              {editingRole && (
                <div className="space-y-2">
                  <Label>Role Name</Label>
                  <Input
                    value={formData.display_name}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
              )}
              {!editingRole && (
                <div className="space-y-2">
                  <Label htmlFor="name">Role Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                    placeholder="SUPER_ADMIN"
                  />
                  <p className="text-xs text-gray-500">Use uppercase with underscores (e.g., SUPER_ADMIN)</p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Role description"
                  rows={3}
                />
              </div>
              
              {/* Permissions Section - Only show when editing */}
              {editingRole && (
                <div className="space-y-4">
                  <div>
                    <Label className="text-base font-semibold">Permissions</Label>
                    <p className="text-sm text-gray-500 mt-1">Configure read and write access for this role</p>
                  </div>
                  
                  {permissionsLoading ? (
                    <div className="space-y-3 py-4">
                      {[...Array(8)].map((_, i) => (
                        <Skeleton key={i} className="h-12 w-full" />
                      ))}
                    </div>
                  ) : permissions.length === 0 ? (
                    <div className="border rounded-lg p-8 text-center">
                      <p className="text-sm text-gray-500">No permissions available. Please seed permissions in the database.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto border rounded-lg p-4">
                      {permissions.map((perm) => (
                        <div key={perm.permission_id} className="flex items-center justify-between py-2 border-b last:border-b-0">
                          <Label 
                            htmlFor={`perm-${perm.permission_id}`} 
                            className="text-sm font-medium cursor-pointer flex-1"
                          >
                            {perm.permission.display_name}
                          </Label>
                          <div className="flex items-center gap-6">
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id={`read-${perm.permission_id}`}
                                checked={perm.can_read}
                                onCheckedChange={(checked) => handlePermissionChange(perm.permission_id, 'can_read', checked as boolean)}
                                disabled={perm.can_write}
                              />
                              <Label htmlFor={`read-${perm.permission_id}`} className="text-sm text-gray-600 cursor-pointer">
                                Read
                              </Label>
                            </div>
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id={`write-${perm.permission_id}`}
                                checked={perm.can_write}
                                onCheckedChange={(checked) => handlePermissionChange(perm.permission_id, 'can_write', checked as boolean)}
                              />
                              <Label htmlFor={`write-${perm.permission_id}`} className="text-sm text-gray-600 cursor-pointer">
                                Write
                              </Label>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  closeEditDialog();
                }}
                disabled={updating}
              >
                Cancel
              </Button>
              <Button 
                onClick={editingRole ? handleUpdate : handleCreate}
                disabled={updating || (editingRole && permissionsLoading)}
              >
                {updating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Updating...
                  </>
                ) : editingRole ? (
                  'Update Role'
                ) : (
                  'Create Role'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </AppLayout>
  );
}

