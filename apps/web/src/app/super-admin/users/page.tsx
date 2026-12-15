'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  ShieldOff,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi, SuperAdminUserRow } from '@/lib/super-admin-api';

export default function SuperAdminUsersPage() {
  const [items, setItems] = useState<SuperAdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [provider, setProvider] = useState('ALL');
  const [sortBy, setSortBy] = useState<'createdAt' | 'lastLoginAt' | 'fullName' | 'email'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAuthMode, setNewAuthMode] = useState<'LOCAL' | 'GOOGLE'>('LOCAL');
  const [newPlan, setNewPlan] = useState('FREE');
  const [createdSetupLink, setCreatedSetupLink] = useState<string | null>(null);

  // Edit modal
  const [editTarget, setEditTarget] = useState<SuperAdminUserRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editPlan, setEditPlan] = useState('FREE');

  // Suspend modal
  const [suspendTarget, setSuspendTarget] = useState<SuperAdminUserRow | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [unpublishEvents, setUnpublishEvents] = useState(false);

  // Delete impact modal
  const [deleteTarget, setDeleteTarget] = useState<SuperAdminUserRow | null>(null);
  const [deleteImpact, setDeleteImpact] = useState<{
    ownedEventsCount: number;
    householdsCount: number;
    rsvpsCount: number;
    deliveriesCount: number;
    hasFirebaseAccount: boolean;
  } | null>(null);
  const [archiveOwnedEvents, setArchiveOwnedEvents] = useState(false);
  const [deleteFirebaseAccount, setDeleteFirebaseAccount] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await superAdminApi.listUsers({
        page,
        limit: 20,
        search: search.trim() || undefined,
        status,
        provider,
        sortBy,
        sortOrder,
      });
      setItems(res.items);
      setTotal(res.meta.total);
      setTotalPages(res.meta.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, provider, sortBy, sortOrder]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await superAdminApi.createUser({
        fullName: newName,
        email: newEmail,
        phone: newPhone || undefined,
        authMode: newAuthMode,
        planTier: newPlan,
      });
      setCreatedSetupLink(res.setupLink);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      await superAdminApi.updateUser(editTarget.id, {
        fullName: editName,
        email: editEmail,
        phone: editPhone || null,
        planTier: editPlan,
      });
      setEditTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    }
  };

  const handleSuspendConfirm = async () => {
    if (!suspendTarget) return;
    const willSuspend = !suspendTarget.isSuspended;
    try {
      await superAdminApi.suspendUser(suspendTarget.id, {
        suspend: willSuspend,
        reason: suspendReason || undefined,
        unpublishEvents,
      });
      setSuspendTarget(null);
      setSuspendReason('');
      setUnpublishEvents(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update suspension');
    }
  };

  const openDeleteModal = async (u: SuperAdminUserRow) => {
    setDeleteTarget(u);
    setDeleteImpact(null);
    setArchiveOwnedEvents(false);
    setDeleteFirebaseAccount(false);
    try {
      const impact = await superAdminApi.getUserDeleteImpact(u.id);
      setDeleteImpact(impact);
    } catch {
      setDeleteImpact({
        ownedEventsCount: u._count.ownedEvents,
        householdsCount: 0,
        rsvpsCount: 0,
        deliveriesCount: 0,
        hasFirebaseAccount: Boolean(u.firebaseUid),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await superAdminApi.deleteUser(deleteTarget.id, {
        archiveOwnedEvents,
        deleteFirebaseAccount,
      });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const handleRestore = async (userId: string) => {
    try {
      await superAdminApi.restoreUser(userId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore user');
    }
  };

  return (
    <SuperAdminShell
      title="User Management"
      subtitle={`${total} platform user accounts indexed across Hamara Utsav.`}
      breadcrumbs={[{ label: 'User Management' }]}
      actions={
        <>
          <button
            type="button"
            onClick={() =>
              void superAdminApi.downloadCsv(
                `/super-admin/users/export?status=${encodeURIComponent(status)}&provider=${encodeURIComponent(provider)}`,
                'hamara-utsav-users.csv',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedSetupLink(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Create User
          </button>
        </>
      }
    >
      {/* Filters */}
      <div className="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search by name, email, phone, or user ID..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-slate-400 focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="DELETED">Deleted (Recoverable)</option>
        </select>
        <select
          value={provider}
          onChange={(e) => {
            setPage(1);
            setProvider(e.target.value);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        >
          <option value="ALL">All Providers</option>
          <option value="LOCAL">Email / Password</option>
          <option value="GOOGLE">Google</option>
          <option value="LOCAL_AND_GOOGLE">Email + Google</option>
        </select>
        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [sb, so] = e.target.value.split(':') as [typeof sortBy, typeof sortOrder];
            setSortBy(sb);
            setSortOrder(so);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
        >
          <option value="createdAt:desc">Newest Registered</option>
          <option value="createdAt:asc">Oldest Registered</option>
          <option value="lastLoginAt:desc">Recent Login</option>
          <option value="fullName:asc">Name (A-Z)</option>
        </select>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Users Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Provider / Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Events</th>
                <th className="px-4 py-3">Registered / Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Loading users...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No users match your filters.
                  </td>
                </tr>
              ) : (
                items.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link
                        href={`/super-admin/users/${u.id}`}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        {u.fullName}
                      </Link>
                      <div className="font-mono text-[10px] text-slate-400">{u.id}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{u.email}</div>
                      <div className="text-slate-500">{u.phone || 'No mobile'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {u.authProvider}
                      </span>
                      <div className="mt-1 text-[11px] font-medium text-slate-500">
                        {u.role} • {u.planTier}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {u.deletedAt ? (
                        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          DELETED
                        </span>
                      ) : u.isSuspended || u.accountStatus === 'SUSPENDED' ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                          SUSPENDED
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {u._count.ownedEvents}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <div>{new Date(u.createdAt).toLocaleDateString()}</div>
                      <div className="text-[11px] text-slate-400">
                        {u.lastLoginAt ? `Login ${new Date(u.lastLoginAt).toLocaleDateString()}` : 'Never logged in'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/super-admin/users/${u.id}`}
                          className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          View
                        </Link>
                        {!u.deletedAt ? (
                          <>
                            <button
                              type="button"
                              title="Edit user"
                              onClick={() => {
                                setEditTarget(u);
                                setEditName(u.fullName);
                                setEditEmail(u.email);
                                setEditPhone(u.phone || '');
                                setEditPlan(u.planTier);
                              }}
                              className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title={u.isSuspended ? 'Reactivate user' : 'Suspend user'}
                              onClick={() => setSuspendTarget(u)}
                              className={`rounded border p-1.5 ${
                                u.isSuspended
                                  ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                  : 'border-amber-200 text-amber-700 hover:bg-amber-50'
                              }`}
                            >
                              {u.isSuspended ? (
                                <UserCheck className="h-3.5 w-3.5" />
                              ) : (
                                <ShieldOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Soft delete user"
                              onClick={() => void openDeleteModal(u)}
                              className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRestore(u.id)}
                            className="inline-flex items-center gap-1 rounded border border-emerald-200 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {page} of {totalPages} ({total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-slate-200 px-2.5 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Create User Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">Create Platform User</h2>
            <p className="mt-1 text-xs text-slate-500">
              Creates an account with a secure one-time setup link instead of storing temporary plaintext passwords.
            </p>
            {createdSetupLink ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  User created successfully. Share this one-time 24h setup link if needed:
                  <div className="mt-2 break-all rounded bg-white p-2 font-mono text-[11px] text-slate-800">
                    {createdSetupLink}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="font-medium text-slate-700">Full Name</label>
                  <input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-medium text-slate-700">Mobile (optional)</label>
                    <input
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-slate-700">Plan Tier</label>
                    <select
                      value={newPlan}
                      onChange={(e) => setNewPlan(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <option value="FREE">FREE</option>
                      <option value="PREMIUM">PREMIUM</option>
                      <option value="PROFESSIONAL">PROFESSIONAL</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="font-medium text-slate-700">Authentication Setup</label>
                  <select
                    value={newAuthMode}
                    onChange={(e) => setNewAuthMode(e.target.value as 'LOCAL' | 'GOOGLE')}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="LOCAL">Email Invite / Password Setup Link</option>
                    <option value="GOOGLE">Google Sign-In Linked</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
                  >
                    Create User
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form onSubmit={handleSaveEdit} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">Edit User</h2>
            <div>
              <label className="font-medium text-slate-700">Full Name</label>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700">Mobile Number</label>
              <input
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-medium text-slate-700">Subscription Plan</label>
              <select
                value={editPlan}
                onChange={(e) => setEditPlan(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"
              >
                <option value="FREE">FREE</option>
                <option value="PREMIUM">PREMIUM</option>
                <option value="PROFESSIONAL">PROFESSIONAL</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-medium"
              >
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Suspend / Reactivate Modal */}
      {suspendTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">
              {suspendTarget.isSuspended ? 'Reactivate User' : 'Suspend User'}
            </h2>
            <p className="text-slate-600">
              {suspendTarget.isSuspended
                ? `Restore login and dashboard access for ${suspendTarget.fullName}?`
                : `Suspending ${suspendTarget.fullName} blocks login and API access immediately.`}
            </p>
            {!suspendTarget.isSuspended && (
              <>
                <input
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Optional suspension reason..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
                <label className="flex items-center gap-2 text-slate-700">
                  <input
                    type="checkbox"
                    checked={unpublishEvents}
                    onChange={(e) => setUnpublishEvents(e.target.checked)}
                  />
                  <span>Also unpublish all active events owned by this user (unchecked preserves live invitations)</span>
                </label>
              </>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSuspendConfirm()}
                className={`rounded-lg px-4 py-2 font-semibold text-white ${
                  suspendTarget.isSuspended ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                {suspendTarget.isSuspended ? 'Reactivate' : 'Confirm Suspend'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Soft Delete Modal with Impact Breakdown */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 text-xs shadow-2xl">
            <h2 className="text-lg font-bold text-rose-700">Confirm Soft Delete</h2>
            <p className="text-slate-600">
              You are about to soft-delete <strong>{deleteTarget.fullName}</strong> ({deleteTarget.email}). This account can be recovered later from the Deleted filter.
            </p>
            {deleteImpact && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1 text-slate-700">
                <div className="font-semibold text-slate-900">Associated Records Impact:</div>
                <div>Owned events: <strong>{deleteImpact.ownedEventsCount}</strong></div>
                <div>Guest households: <strong>{deleteImpact.householdsCount}</strong></div>
                <div>Submitted RSVPs: <strong>{deleteImpact.rsvpsCount}</strong></div>
                <div>Invitation deliveries: <strong>{deleteImpact.deliveriesCount}</strong></div>
              </div>
            )}
            <label className="flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={archiveOwnedEvents}
                onChange={(e) => setArchiveOwnedEvents(e.target.checked)}
              />
              <span>Also soft-delete / archive all owned events</span>
            </label>
            {deleteImpact?.hasFirebaseAccount && (
              <label className="flex items-center gap-2 text-rose-700">
                <input
                  type="checkbox"
                  checked={deleteFirebaseAccount}
                  onChange={(e) => setDeleteFirebaseAccount(e.target.checked)}
                />
                <span>Permanently delete linked Firebase Auth user as well (irreversible)</span>
              </label>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminShell>
  );
}
