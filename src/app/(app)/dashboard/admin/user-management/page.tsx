'use client';

import type { User, UserRole, CustomerTier } from '@/types';
import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, PlusCircle, Edit, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription as DialogDesc, DialogTrigger } from '@/components/ui/dialog';
import { UserForm } from '@/components/admin/user-form';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/auth-context';
import { useLanguage } from '@/context/language-context';
import { Alert, AlertDescription, AlertTitle as ShadAlertTitle } from "@/components/ui/alert";

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const { user: adminUser, isLoading: authIsLoading } = useAuth();
  const { t } = useLanguage();
  const tr = t as (key: string, params?: Record<string, any>) => string;

  const dialogTitleId = React.useId();
  const dialogDescriptionId = React.useId();

  const fetchUsers = useCallback(async () => {
    if (authIsLoading || !adminUser) {
      setIsLoading(true);
      return;
    }

    if (adminUser.role !== 'admin' && adminUser.role !== 'owner') {
      const noPermissionMsg = tr('userManagementPermissionErrorAdminCustomClaim', {
        adminEmail: adminUser.email || 'N/A',
        requiredClaim: "{ role: 'admin' } or { role: 'owner' } in ID Token"
      });
      setError(noPermissionMsg);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('better-auth.session_token') || ''}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }

      const fetchedUsers = await response.json();
      setUsers(fetchedUsers.sort((a: User, b: User) => (a.name || "").localeCompare(b.name || "")));
    } catch (e: any) {
      console.error("UserManagementPage: Error fetching users:", e);
      const specificErrorMsg = tr('userManagementFetchErrorAdminStrict', {
        adminEmail: adminUser?.email || 'N/A',
        errorDetails: e.message,
      });
      setError(specificErrorMsg);
      toast({
        title: tr('userManagementFetchErrorTitle'),
        description: specificErrorMsg,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [adminUser, authIsLoading, tr, toast]);

  useEffect(() => {
    console.log(`UserManagementPage: useEffect triggered. authIsLoading: ${authIsLoading}, Admin user in context:`, adminUser ? { id: adminUser.id, role: adminUser.role, email: adminUser.email } : 'null');
    if (!authIsLoading && adminUser) {
      if (adminUser.role === 'admin' || adminUser.role === 'owner') {
        fetchUsers();
      } else {
        const noPermissionMsg = tr('userManagementPermissionErrorAdminCustomClaim', {
          adminEmail: adminUser.email || 'N/A',
          requiredClaim: "{ role: 'admin' } or { role: 'owner' } in Firebase Auth Custom Claims (ID Token)"
        });
        setError(noPermissionMsg);
        setIsLoading(false);
      }
    } else if (!authIsLoading && !adminUser) {
      setError(tr('userManagementNotLoggedInError'));
      setIsLoading(false);
    } else {
      setIsLoading(true);
    }
  }, [adminUser, authIsLoading, fetchUsers, tr]);


  const handleAddUser = () => {
    setSelectedUser(null);
    setIsFormOpen(true);
  };

  const handleEditUser = (userToEdit: User) => {
    setSelectedUser(userToEdit);
    setIsFormOpen(true);
  };

  const handleDeleteUser = async (userId: string) => {
    if (!adminUser || (adminUser.role !== 'admin' && adminUser.role !== 'owner')) {
      toast({ title: tr('userManagementNoPermissionError'), variant: "destructive" });
      return;
    }

    try {
      const response = await fetch(`/api/users?id=${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('better-auth.session_token') || ''}`
        }
      });
      if (!response.ok) throw new Error('Failed to delete user');

      toast({ title: tr('userDeletedToastTitle') });
      fetchUsers();
    } catch (e: any) {
      console.error("Error deleting user:", e);
      toast({ title: tr('userManagementDeleteErrorTitle'), description: e.message, variant: "destructive" });
    }
  };

  const handleFormSubmit = async (userData: User) => {
    if (!adminUser || (adminUser.role !== 'admin' && adminUser.role !== 'owner')) {
      toast({ title: tr('userManagementNoPermissionError'), variant: "destructive" });
      return;
    }

    try {
      const response = await fetch('/api/users', {
        method: selectedUser ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('better-auth.session_token') || ''}`
        },
        body: JSON.stringify({
          id: userData.id,
          name: userData.name,
          email: userData.email,
          role: userData.role,
          tier: userData.role === 'customer' ? (userData.tier || 'standard') : null,
          avatarUrl: userData.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name || 'User')}&background=random&color=fff`,
        })
      });

      if (!response.ok) throw new Error('Failed to save user profile');

      toast({ title: selectedUser ? tr('userUpdatedToastTitle') : tr('userAddedToastTitle') });
      setIsFormOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (e: any) {
      console.error("Error saving user:", e);
      toast({ title: tr('userManagementSaveErrorTitle'), description: e.message, variant: "destructive" });
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'owner': return 'bg-purple-600';
      case 'admin': return 'bg-red-500';
      case 'driver': return 'bg-blue-500';
      case 'customer': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  if (authIsLoading || (isLoading && !error && users.length === 0 && !adminUser)) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-2 text-muted-foreground">{tr('loadingAppName')}</p>
      </div>
    );
  }

  if (error && !(isLoading && users.length === 0)) {
    return (
      <Alert variant="destructive" className="max-w-2xl mx-auto my-8">
        <AlertTriangle className="h-4 w-4" />
        <ShadAlertTitle>{tr('userManagementFetchErrorTitle')}</ShadAlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-bold text-primary">{tr('userManagementTitle')}</CardTitle>
            <CardDescription>{tr('userManagementDesc')}</CardDescription>
          </div>
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button className="bg-accent text-accent-foreground hover:bg-accent/90" onClick={handleAddUser}>
                <PlusCircle className="mr-2 h-4 w-4" /> {tr('userManagementAddButton')}
              </Button>
            </DialogTrigger>
            <DialogContent
              className="sm:max-w-[525px]"
              aria-labelledby={dialogTitleId}
              aria-describedby={dialogDescriptionId}
            >
              <DialogHeader>
                <DialogTitle id={dialogTitleId}>
                  {selectedUser ? tr('userManagementDialogTitleEdit') : tr('userManagementDialogTitleAdd')}
                </DialogTitle>
                <DialogDesc id={dialogDescriptionId}>
                  {selectedUser ? tr('userManagementDialogDescEdit', { userName: selectedUser.name || 'User' }) : tr('userManagementDialogDescAdd')}
                </DialogDesc>
              </DialogHeader>
              <UserForm
                user={selectedUser}
                onSubmit={handleFormSubmit}
                onCancel={() => { setIsFormOpen(false); setSelectedUser(null); }}
              />
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {isLoading && users.length === 0 ? (
            <div className="flex justify-center items-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="ml-2 text-muted-foreground">{tr('userManagementLoadingUsers')}</p>
            </div>
          ) : !isLoading && error && users.length === 0 && adminUser && (adminUser.role === 'admin' || adminUser.role === 'owner') ? (
            <Alert variant="destructive" className="max-w-xl mx-auto">
              <AlertTriangle className="h-4 w-4" />
              <ShadAlertTitle>{tr('userManagementFetchErrorTitle')}</ShadAlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : users.length === 0 && adminUser && (adminUser.role === 'admin' || adminUser.role === 'owner') ? (
            <div className="py-10 text-center text-muted-foreground">
              <p className="text-lg">{tr('userManagementNoUsersFound')}</p>
              <p>{tr('userManagementNoUsersDatabaseCheck', { adminEmail: adminUser?.email || 'admin@example.com' })}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr('userTableHeadUser')}</TableHead>
                  <TableHead>{tr('userTableHeadEmail')}</TableHead>
                  <TableHead>{tr('userTableHeadRole')}</TableHead>
                  <TableHead>{tr('userTableHeadTier')}</TableHead>
                  <TableHead className="text-right">{tr('userTableHeadActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={user.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'U')}&background=random&color=fff`} alt={user.name || 'User avatar'} />
                          <AvatarFallback>{user.name?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
                        </Avatar>
                        <div className="font-medium">{user.name}</div>
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge className={`${getRoleBadgeColor(user.role)} text-white capitalize`}>{user.role}</Badge>
                    </TableCell>
                    <TableCell className="capitalize">{user.tier || 'N/A'}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">{tr('userTableActionOpenMenu')}</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>{tr('userTableHeadActions')}</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEditUser(user)}>
                            <Edit className="mr-2 h-4 w-4" /> {tr('userTableActionEdit')}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            className="text-red-600 focus:text-red-600 focus:bg-red-50"
                            onClick={() => handleDeleteUser(user.id)}
                            disabled={(user.role === 'owner' && adminUser?.role !== 'owner') || user.id === adminUser?.id}
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> {tr('userTableActionDelete')}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
