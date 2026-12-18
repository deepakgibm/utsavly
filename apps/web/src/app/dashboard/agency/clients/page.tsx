'use client';

import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Building2, Download, FileText, Plus, Trash2, Upload } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui';
import { apiFetch, getStoredTokens } from '@/lib/api';

interface AgencyClientRow {
  id: string;
  name: string;
  companyName?: string | null;
  primaryContactName: string;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  status: string;
  requirementsSummary?: string | null;
  internalNotes?: string | null;
  _count?: { events: number; documents: number };
}

interface ClientDocumentRow {
  id: string;
  title: string;
  category?: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  uploadedBy?: { fullName: string };
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

export default function AgencyClientsPage() {
  const { activeOrg } = useDashboardEvent();
  const [name, setName] = useState('');
  const [primaryContactName, setPrimaryContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [requirementsSummary, setRequirementsSummary] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: clients = [], refetch } = useQuery({
    queryKey: ['agency-clients-dir', activeOrg?.id],
    queryFn: () => apiFetch<AgencyClientRow[]>(`/organizations/${activeOrg!.id}/clients`),
    enabled: Boolean(activeOrg?.id),
  });

  const { data: docs = [], refetch: refetchDocs } = useQuery({
    queryKey: ['agency-client-docs', activeOrg?.id, selectedClientId],
    queryFn: () =>
      apiFetch<ClientDocumentRow[]>(
        `/organizations/${activeOrg!.id}/clients/${selectedClientId}/documents`,
      ),
    enabled: Boolean(activeOrg?.id && selectedClientId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<AgencyClientRow>(`/organizations/${activeOrg!.id}/clients`, {
        method: 'POST',
        body: JSON.stringify({
          name,
          primaryContactName,
          email: email || undefined,
          phone: phone || undefined,
          city: city || undefined,
          requirementsSummary: requirementsSummary || undefined,
          internalNotes: internalNotes || undefined,
        }),
      }),
    onSuccess: (created) => {
      setName('');
      setPrimaryContactName('');
      setEmail('');
      setPhone('');
      setCity('');
      setRequirementsSummary('');
      setInternalNotes('');
      setSelectedClientId(created.id);
      setMessage(`Client "${created.name}" added.`);
      setError(null);
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  const uploadDocMutation = useMutation({
    mutationFn: async () => {
      if (!docFile || !selectedClientId || !activeOrg?.id) {
        throw new Error('Select a client and a PDF/Image document first');
      }
      const fd = new FormData();
      fd.append('file', docFile);
      if (docTitle.trim()) fd.append('title', docTitle.trim());
      return apiFetch(
        `/organizations/${activeOrg.id}/clients/${selectedClientId}/documents`,
        {
          method: 'POST',
          body: fd,
          isFormData: true,
        },
      );
    },
    onSuccess: () => {
      setDocFile(null);
      setDocTitle('');
      setMessage('Private client document uploaded securely.');
      setError(null);
      refetchDocs();
      refetch();
    },
    onError: (err) => setError((err as Error).message),
  });

  const handleDownloadDoc = async (doc: ClientDocumentRow) => {
    if (!activeOrg?.id || !selectedClientId) return;
    const { accessToken } = getStoredTokens();
    const res = await fetch(
      `${API_URL}/organizations/${activeOrg.id}/clients/${selectedClientId}/documents/${doc.id}/download`,
      {
        headers: { Authorization: `Bearer ${accessToken || ''}` },
      },
    );
    if (!res.ok) {
      setError('Unable to download document.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!activeOrg) {
    return (
      <Card className="p-8 text-center">
        <Building2 className="mx-auto h-10 w-10 text-maroon-700" />
        <h1 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
          Select an Agency Workspace
        </h1>
        <p className="mt-2 text-sm text-ink-600">
          Switch to an Agency workspace via the sidebar Workspace Switcher to manage clients and
          private client documents.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-maroon-900">
          Client Directory — {activeOrg.name}
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          Manage client contacts, requirements, private agency notes, and private documents (never
          published to public URLs).
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {activeOrg.capabilities.canManageClients && (
        <Card className="p-5">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">Add New Client</h2>
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
          >
            <Input
              label="Client / Family Name"
              required
              placeholder="e.g., Singhania Family"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Primary Contact Person"
              required
              placeholder="e.g., Vikram Singhania"
              value={primaryContactName}
              onChange={(e) => setPrimaryContactName(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              placeholder="client@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              label="Phone"
              placeholder="+91 98..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              label="City"
              placeholder="e.g., Udaipur"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <Input
              label="Requirements Summary"
              placeholder="3-day palace wedding for 250 guests"
              value={requirementsSummary}
              onChange={(e) => setRequirementsSummary(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Private Internal Agency Notes (never shared in Client Portal)"
                placeholder="Confidential margin targets or negotiation notes..."
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={createMutation.isPending}>
                <Plus className="h-4 w-4" /> Save Client
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">
            Active Clients ({clients.length})
          </h2>
          <div className="mt-3 space-y-2">
            {clients.map((c) => (
              <div
                key={c.id}
                onClick={() => setSelectedClientId(c.id)}
                className={`cursor-pointer rounded-xl border p-3.5 transition-colors ${
                  selectedClientId === c.id
                    ? 'border-maroon-700 bg-maroon-50/40'
                    : 'border-ivory-200 bg-ivory-50/50 hover:border-maroon-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-maroon-900">{c.name}</p>
                  <Badge variant="gold">{c.status}</Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-600">
                  Contact: {c.primaryContactName}
                  {c.city ? ` • ${c.city}` : ''}
                </p>
                {c.requirementsSummary && (
                  <p className="mt-1 text-xs text-ink-500">{c.requirementsSummary}</p>
                )}
                <p className="mt-1.5 text-[11px] text-ink-400">
                  {c._count?.events || 0} events • {c._count?.documents || 0} private documents
                </p>
              </div>
            ))}
            {clients.length === 0 && (
              <p className="py-6 text-center text-xs text-ink-500">No clients recorded yet.</p>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-serif text-xl font-semibold text-maroon-900">
            Private Client Documents
          </h2>
          {!selectedClientId ? (
            <p className="mt-4 text-xs text-ink-500">
              Select a client on the left to inspect or upload private agreements/briefs.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              {activeOrg.capabilities.canManageClients && (
                <div className="space-y-2 rounded-xl border border-ivory-200 bg-ivory-50/70 p-3">
                  <Input
                    label="Document Title"
                    placeholder="e.g., Signed Agency Retainer Agreement"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                  />
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-ink-600"
                  />
                  <Button
                    size="sm"
                    disabled={!docFile || uploadDocMutation.isPending}
                    onClick={() => uploadDocMutation.mutate()}
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload Private Document
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                {docs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-ivory-200 bg-white px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-maroon-700" />
                      <div>
                        <p className="font-semibold text-maroon-900">{doc.title}</p>
                        <p className="text-[11px] text-ink-500">
                          {doc.fileName} • {(doc.sizeBytes / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleDownloadDoc(doc)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      {activeOrg.capabilities.canManageClients && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await apiFetch(
                              `/organizations/${activeOrg.id}/clients/${selectedClientId}/documents/${doc.id}`,
                              { method: 'DELETE' },
                            );
                            refetchDocs();
                            refetch();
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
                {docs.length === 0 && (
                  <p className="text-xs text-ink-500">No private documents uploaded yet.</p>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
