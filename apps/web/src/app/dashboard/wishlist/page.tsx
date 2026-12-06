'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Edit3, Eye, EyeOff, Gift, Plus, Trash2 } from 'lucide-react';
import { useDashboardEvent } from '@/components/dashboard/DashboardShell';
import { Badge, Button, Card, Input, ModalDialog, Textarea } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface GiftRow {
  id: string;
  title: string;
  description?: string | null;
  imageUrl?: string | null;
  externalUrl?: string | null;
  category: string;
  targetAmount?: string | number | null;
  currency: string;
  isVisible: boolean;
  quantity: number;
  allowMultiplePledges: boolean;
  intents: Array<{
    id: string;
    intentType: string;
    note?: string | null;
    household: { householdName: string };
  }>;
}

export default function WishlistPage() {
  const { activeEventId } = useDashboardEvent();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Home & Kitchen');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [isVisible, setIsVisible] = useState(true);
  const [allowMultiplePledges, setAllowMultiplePledges] = useState(false);

  const { data: items = [], refetch } = useQuery({
    queryKey: ['event-gifts', activeEventId],
    queryFn: () => apiFetch<GiftRow[]>(`/events/${activeEventId}/gifts`),
    enabled: Boolean(activeEventId),
  });

  if (!activeEventId) {
    return (
      <Card className="p-8 text-center">
        <p className="font-serif text-2xl text-maroon-900">Select an event first</p>
      </Card>
    );
  }

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Home & Kitchen');
    setDescription('');
    setImageUrl('');
    setExternalUrl('');
    setTargetAmount('');
    setCurrency('INR');
    setIsVisible(true);
    setAllowMultiplePledges(false);
    setOpen(true);
  };

  const openEdit = (g: GiftRow) => {
    setEditingId(g.id);
    setTitle(g.title);
    setCategory(g.category);
    setDescription(g.description || '');
    setImageUrl(g.imageUrl || '');
    setExternalUrl(g.externalUrl || '');
    setTargetAmount(g.targetAmount ? String(g.targetAmount) : '');
    setCurrency(g.currency || 'INR');
    setIsVisible(g.isVisible);
    setAllowMultiplePledges(g.allowMultiplePledges);
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title,
      category,
      description: description || undefined,
      imageUrl: imageUrl || undefined,
      externalUrl: externalUrl || undefined,
      targetAmount: targetAmount ? Number(targetAmount) : undefined,
      currency,
      isVisible,
      allowMultiplePledges,
    };
    if (editingId) {
      await apiFetch(`/events/${activeEventId}/gifts/${editingId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    } else {
      await apiFetch(`/events/${activeEventId}/gifts`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    setOpen(false);
    await refetch();
  };

  const handleToggleVisibility = async (g: GiftRow) => {
    await apiFetch(`/events/${activeEventId}/gifts/${g.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isVisible: !g.isVisible }),
    });
    await refetch();
  };

  const handleDelete = async (giftId: string) => {
    await apiFetch(`/events/${activeEventId}/gifts/${giftId}`, { method: 'DELETE' });
    await refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-maroon-900">Gift Wishlist</h1>
          <p className="mt-1 text-sm text-ink-700">
            Guests can express interest, reserve, or pledge gifts without any online payment collection.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Gift Item
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((g) => (
          <Card key={g.id} className="flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="gold">{g.category}</Badge>
                    <Badge variant={g.isVisible ? 'success' : 'default'}>
                      {g.isVisible ? 'Published' : 'Hidden'}
                    </Badge>
                  </div>
                  <h2 className="mt-2 font-serif text-2xl font-semibold text-maroon-900">
                    {g.title}
                  </h2>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title={g.isVisible ? 'Unpublish gift' : 'Publish gift'}
                    aria-label={g.isVisible ? `Unpublish ${g.title}` : `Publish ${g.title}`}
                    onClick={() => handleToggleVisibility(g)}
                    className="rounded-lg p-2 text-ink-700 hover:bg-ivory-200"
                  >
                    {g.isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${g.title}`}
                    onClick={() => openEdit(g)}
                    className="rounded-lg p-2 text-maroon-800 hover:bg-ivory-200"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${g.title}`}
                    onClick={() => handleDelete(g.id)}
                    className="rounded-lg p-2 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {g.description && <p className="mt-1.5 text-sm text-ink-700">{g.description}</p>}
              {g.targetAmount && (
                <p className="mt-2 text-sm font-semibold text-maroon-800">
                  {g.currency} {Number(g.targetAmount).toLocaleString('en-IN')}
                </p>
              )}
            </div>

            <div className="mt-4 border-t border-ivory-200 pt-3 text-xs">
              {g.intents.length === 0 ? (
                <span className="text-ink-500">No guest reservations yet</span>
              ) : (
                <div className="space-y-1">
                  {g.intents.map((i) => (
                    <div key={i.id} className="font-medium text-emerald-800">
                      {i.household.householdName}: {i.intentType}
                      {i.note ? ` — "${i.note}"` : ''}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        ))}

        {items.length === 0 && (
          <Card className="p-8 text-center md:col-span-2">
            <Gift className="mx-auto h-10 w-10 text-gold-600" />
            <p className="mt-2 font-serif text-2xl text-maroon-900">No wishlist items yet</p>
          </Card>
        )}
      </div>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title={editingId ? 'Edit Wishlist Item' : 'Add Wishlist Item'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Gift title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
            <Input label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value)} />
          </div>
          <Input
            label="Suggested amount (optional)"
            type="number"
            min={0}
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
          />
          <Input label="Image URL (optional)" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
          <Input label="External registry URL (optional)" value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
          <Textarea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="h-4 w-4 accent-maroon-800"
            />
            Published &amp; visible to invited guests
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={allowMultiplePledges}
              onChange={(e) => setAllowMultiplePledges(e.target.checked)}
              className="h-4 w-4 accent-maroon-800"
            />
            Allow multiple guests to pledge toward this gift
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Add Gift'}</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
