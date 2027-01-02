"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Ban,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/features/auth/context/AuthContext";
import type {
  AccountRole,
  AccountStatus,
  PublicUser,
} from "@/features/auth/data/demo-users";
import {
  createManagedUser,
  deleteManagedUser,
  getAllPublicUsers,
  updateManagedUser,
  updateUserStatus,
} from "@/features/auth/lib/user-store";

type RoleFilter = "all" | AccountRole;
type StatusFilter = "all" | AccountStatus;

function formatJoinedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "—";
  }
}

export function UserManagementWorkspace() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<PublicUser[]>(() => getAllPublicUsers());

  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Create dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<AccountRole>("user");
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit dialog state
  const [editingUser, setEditingUser] = useState<PublicUser | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<AccountRole>("user");

  // Delete confirmation dialog state
  const [deletingUser, setDeletingUser] = useState<PublicUser | null>(null);

  const refreshUsers = () => {
    setUsers(getAllPublicUsers());
  };

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.accountRole !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter, statusFilter]);

  const handleOpenCreate = () => {
    setNewName("");
    setNewEmail("");
    setNewPassword("");
    setNewRole("user");
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreateError(null);

    const res = createManagedUser({
      name: newName,
      email: newEmail,
      password: newPassword,
      accountRole: newRole,
    });

    if (!res.ok) {
      setCreateError(res.error);
      return;
    }

    refreshUsers();
    setCreateOpen(false);
  };

  const handleOpenEdit = (target: PublicUser) => {
    setEditingUser(target);
    setEditName(target.name);
    setEditRole(target.accountRole);
  };

  const handleEditSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingUser) return;

    const isSelf = editingUser.id === currentUser?.id;
    updateManagedUser(editingUser.id, {
      name: editName.trim() || editingUser.name,
      accountRole: isSelf ? editingUser.accountRole : editRole,
    });

    refreshUsers();
    setEditingUser(null);
  };

  const handleToggleStatus = (target: PublicUser) => {
    if (target.id === currentUser?.id) return;
    const nextStatus: AccountStatus =
      target.status === "active" ? "suspended" : "active";
    updateUserStatus(target.id, nextStatus);
    refreshUsers();
  };

  const handleConfirmDelete = () => {
    if (!deletingUser || deletingUser.id === currentUser?.id) return;
    deleteManagedUser(deletingUser.id);
    refreshUsers();
    setDeletingUser(null);
  };

  const clearFilters = () => {
    setQuery("");
    setRoleFilter("all");
    setStatusFilter("all");
  };

  const hasActiveFilters =
    query.trim().length > 0 || roleFilter !== "all" || statusFilter !== "all";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">
            User Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage platform accounts, admin permissions, and account status.
          </p>
        </div>

        <Button type="button" variant="default" onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          <span>Add User</span>
        </Button>
      </div>

      {/* Filters */}
      <Card padding="compact">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by name or email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
              aria-label="Search users"
            />
          </div>

          <div className="flex flex-wrap gap-2 sm:flex-nowrap">
            <Select
              value={roleFilter}
              onValueChange={(val) => setRoleFilter(val as RoleFilter)}
            >
              <SelectTrigger className="w-full sm:w-36" aria-label="Filter by role">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as StatusFilter)}
            >
              <SelectTrigger
                className="w-full sm:w-36"
                aria-label="Filter by status"
              >
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card padding="none">
        <CardHeader className="border-b border-border py-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Accounts</CardTitle>
              <CardDescription>
                Showing {filteredUsers.length} of {users.length} users
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        {filteredUsers.length === 0 ? (
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <UserCheck className="h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No matching users</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search query or role/status filters.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            )}
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="hidden px-4 py-3 md:table-cell">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((target) => {
                  const isSelf = target.id === currentUser?.id;
                  const isSuspended = target.status === "suspended";

                  return (
                    <tr
                      key={target.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            {target.name}
                          </span>
                          {isSelf && <Badge variant="outline">You</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {target.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            target.accountRole === "admin" ? "soft" : "secondary"
                          }
                        >
                          {target.accountRole}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={isSuspended ? "destructive" : "success"}
                        >
                          {target.status}
                        </Badge>
                      </td>
                      <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                        {formatJoinedDate(target.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${target.name}`}
                            title="Edit user"
                            onClick={() => handleOpenEdit(target)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={isSelf}
                            aria-label={
                              isSuspended
                                ? `Activate ${target.name}`
                                : `Suspend ${target.name}`
                            }
                            title={
                              isSelf
                                ? "Cannot suspend your own account"
                                : isSuspended
                                  ? "Activate user"
                                  : "Suspend user"
                            }
                            onClick={() => handleToggleStatus(target)}
                          >
                            {isSuspended ? (
                              <CheckCircle2 className="h-4 w-4 text-success" />
                            ) : (
                              <Ban className="h-4 w-4 text-warning" />
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={isSelf}
                            aria-label={`Delete ${target.name}`}
                            title={
                              isSelf
                                ? "Cannot delete your own account"
                                : "Delete user"
                            }
                            onClick={() => setDeletingUser(target)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create User Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add User</DialogTitle>
            <DialogDescription>
              Create a new user or administrator account.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            {createError && (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
              >
                {createError}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="create-user-name"
                className="block text-xs font-medium"
              >
                Full name
              </label>
              <Input
                id="create-user-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Jane Doe"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-user-email"
                className="block text-xs font-medium"
              >
                Email
              </label>
              <Input
                id="create-user-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="jane@interviewqna.dev"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-user-password"
                className="block text-xs font-medium"
              >
                Temporary password
              </label>
              <Input
                id="create-user-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                required
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium">Account role</span>
              <Select
                value={newRole}
                onValueChange={(val) => setNewRole(val as AccountRole)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="default">
                Create User
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update profile details or permissions for {editingUser?.email}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="edit-user-name"
                className="block text-xs font-medium"
              >
                Full name
              </label>
              <Input
                id="edit-user-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-medium">Account role</span>
              <Select
                value={editRole}
                onValueChange={(val) => setEditRole(val as AccountRole)}
                disabled={editingUser?.id === currentUser?.id}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              {editingUser?.id === currentUser?.id && (
                <p className="text-xs text-muted-foreground">
                  You cannot change your own admin role.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingUser(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="default">
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => {
          if (!open) setDeletingUser(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete user account?</DialogTitle>
            <DialogDescription>
              This will remove <strong>{deletingUser?.name}</strong> (
              {deletingUser?.email}) from the workspace. This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingUser(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              Delete User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
