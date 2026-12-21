'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  User,
  X,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)', minDigits: 10, maxDigits: 10 },
  { code: '+1', label: 'USA / Canada (+1)', minDigits: 10, maxDigits: 10 },
  { code: '+44', label: 'UK (+44)', minDigits: 10, maxDigits: 11 },
  { code: '+971', label: 'UAE (+971)', minDigits: 9, maxDigits: 9 },
  { code: '+65', label: 'Singapore (+65)', minDigits: 8, maxDigits: 8 },
  { code: '+61', label: 'Australia (+61)', minDigits: 9, maxDigits: 9 },
];

const CITY_SUGGESTIONS = [
  'Mumbai',
  'Delhi',
  'New Delhi',
  'Bengaluru',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Jaipur',
  'Udaipur',
  'Ahmedabad',
  'Surat',
  'Lucknow',
  'Chandigarh',
  'Indore',
  'Goa',
  'Kochi',
  'Jodhpur',
  'Agra',
  'Varanasi',
  'Dubai',
  'London',
  'Singapore',
  'New York',
  'Toronto',
];

interface ProfileApiResponse {
  success: boolean;
  message?: string;
  data: {
    id: string;
    email: string;
    fullName: string;
    name?: string;
    phone: string | null;
    city: string | null;
    profileImage: string | null;
    authProvider?: string;
    role: string;
    planTier: string;
  };
}

function splitPhoneNumber(rawPhone: string | null | undefined): {
  countryCode: string;
  localNumber: string;
} {
  if (!rawPhone) return { countryCode: '+91', localNumber: '' };
  const cleaned = rawPhone.replace(/[\s()-]/g, '');
  const sortedCodes = [...COUNTRY_CODES].sort((a, b) => b.code.length - a.code.length);
  for (const c of sortedCodes) {
    if (cleaned.startsWith(c.code)) {
      return { countryCode: c.code, localNumber: cleaned.slice(c.code.length) };
    }
  }
  if (/^\d{10}$/.test(cleaned)) {
    return { countryCode: '+91', localNumber: cleaned };
  }
  return { countryCode: '+91', localNumber: cleaned.replace(/^\+/, '') };
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [savedProfile, setSavedProfile] = useState<{
    fullName: string;
    email: string;
    phone: string | null;
    city: string | null;
    profileImage: string | null;
    authProvider?: string;
    planTier: string;
  } | null>(null);

  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [localPhone, setLocalPhone] = useState('');
  const [city, setCity] = useState('');

  const [errors, setErrors] = useState<{ fullName?: string; phone?: string; city?: string }>({});
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const hydrateForm = (profile: NonNullable<typeof savedProfile>) => {
    const parsed = splitPhoneNumber(profile.phone);
    setFullName(profile.fullName || '');
    setCountryCode(parsed.countryCode);
    setLocalPhone(parsed.localNumber);
    setCity(profile.city || '');
    setErrors({});
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<ProfileApiResponse>('/profile/me')
      .then((res) => {
        if (!active) return;
        const p = {
          fullName: res.data.fullName || res.data.name || '',
          email: res.data.email,
          phone: res.data.phone,
          city: res.data.city,
          profileImage: res.data.profileImage,
          authProvider: res.data.authProvider,
          planTier: res.data.planTier,
        };
        setSavedProfile(p);
        hydrateForm(p);
      })
      .catch((err) => {
        if (!active) return;
        setNotice({
          type: 'error',
          text:
            err instanceof ApiError
              ? err.message
              : 'Unable to load your profile information right now.',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const validate = () => {
    const next: { fullName?: string; phone?: string; city?: string } = {};
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      next.fullName = 'Full name must be at least 2 characters.';
    } else if (trimmedName.length > 100) {
      next.fullName = 'Full name must not exceed 100 characters.';
    }

    const digits = localPhone.replace(/\D/g, '');
    const selectedCountry =
      COUNTRY_CODES.find((c) => c.code === countryCode) || COUNTRY_CODES[0];
    if (!digits) {
      next.phone = 'Phone number is required.';
    } else if (digits.length < selectedCountry.minDigits || digits.length > selectedCountry.maxDigits) {
      next.phone = `Enter ${
        selectedCountry.minDigits === selectedCountry.maxDigits
          ? selectedCountry.minDigits
          : `${selectedCountry.minDigits}-${selectedCountry.maxDigits}`
      } digits for ${selectedCountry.label}.`;
    }

    const trimmedCity = city.trim();
    if (trimmedCity.length < 2) {
      next.city = 'City must be at least 2 characters.';
    } else if (trimmedCity.length > 100) {
      next.city = 'City must not exceed 100 characters.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!validate()) return;

    const digits = localPhone.replace(/\D/g, '');
    const fullPhone = `${countryCode}${digits}`;

    setSaving(true);
    try {
      const res = await apiFetch<ProfileApiResponse>('/profile/me', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: fullPhone,
          city: city.trim(),
        }),
      });

      const updated = {
        fullName: res.data.fullName || res.data.name || '',
        email: res.data.email,
        phone: res.data.phone,
        city: res.data.city,
        profileImage: res.data.profileImage,
        authProvider: res.data.authProvider,
        planTier: res.data.planTier,
      };
      setSavedProfile(updated);
      hydrateForm(updated);
      setEditing(false);
      await refreshUser();
      setNotice({
        type: 'success',
        text: res.message || 'Profile updated successfully.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof ApiError
            ? err.message
            : 'Unable to save profile changes. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (savedProfile) {
      hydrateForm(savedProfile);
    }
    setNotice(null);
    setEditing(false);
  };

  const displayName = savedProfile?.fullName || user?.fullName || 'User';
  const displayEmail = savedProfile?.email || user?.email || '';
  const displayAvatar = savedProfile?.profileImage || user?.profileImage || null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">
          Account
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-ink-600">
          Manage your personal information and account details.
        </p>
      </div>

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <Card className="p-6 sm:p-8">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-600">
            <Loader2 className="h-5 w-5 animate-spin text-maroon-700" />
            <span>Loading your profile...</span>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Avatar & Account Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ivory-200 pb-6">
              <div className="flex min-w-0 items-center gap-4">
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt={displayName}
                    width={64}
                    height={64}
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 shrink-0 rounded-full border-2 border-gold-300 object-cover shadow-sm"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-gold-300 bg-maroon-100 font-serif text-2xl font-bold text-maroon-900"
                  >
                    {(displayName || displayEmail || 'U').trim().charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="truncate font-serif text-2xl font-semibold text-maroon-900">
                    {displayName}
                  </h2>
                  <p className="truncate text-sm text-ink-600">{displayEmail}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge variant="gold">{savedProfile?.planTier || 'FREE'} Plan</Badge>
                    {savedProfile?.authProvider && (
                      <Badge variant="default">
                        {savedProfile.authProvider === 'FIREBASE_GOOGLE'
                          ? 'Google Account'
                          : 'Email Account'}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {!editing && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setNotice(null);
                    setEditing(true);
                  }}
                >
                  <Pencil className="h-4 w-4" /> Edit Profile
                </Button>
              )}
            </div>

            {/* Profile Information Form */}
            <form onSubmit={handleSave} noValidate className="space-y-5">
              <div>
                <h3 className="font-serif text-xl font-semibold text-maroon-900">
                  Profile Information
                </h3>
                <p className="mt-0.5 text-xs text-ink-500">
                  Your registered email address is read-only and linked to your login account.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Full Name */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="profile-full-name"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-700"
                  >
                    <User className="h-3.5 w-3.5 text-maroon-700" /> Full Name
                  </label>
                  <Input
                    id="profile-full-name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
                    }}
                    disabled={!editing || saving}
                    placeholder="Enter your full name"
                    error={errors.fullName}
                    required
                  />
                </div>

                {/* Registered Email (Read-only) */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="profile-email"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-700"
                  >
                    <Mail className="h-3.5 w-3.5 text-maroon-700" /> Registered Email (Read-only)
                  </label>
                  <Input
                    id="profile-email"
                    type="email"
                    value={displayEmail}
                    readOnly
                    disabled
                    className="bg-ivory-100 text-ink-600"
                  />
                </div>

                {/* Phone Number with Country Code */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="profile-phone"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-700"
                  >
                    <Phone className="h-3.5 w-3.5 text-maroon-700" /> Phone Number
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => {
                        setCountryCode(e.target.value);
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      disabled={!editing || saving}
                      className="h-11 w-40 shrink-0 rounded-xl border border-ivory-300 bg-white px-3 text-sm text-ink-900 focus:border-maroon-700 focus:outline-none focus:ring-2 focus:ring-maroon-700/15 disabled:bg-ivory-100 disabled:text-ink-500"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <Input
                      id="profile-phone"
                      type="tel"
                      inputMode="numeric"
                      value={localPhone}
                      onChange={(e) => {
                        setLocalPhone(e.target.value.replace(/[^\d]/g, ''));
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      disabled={!editing || saving}
                      placeholder="9876543210"
                      className="flex-1"
                      required
                    />
                  </div>
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-700" role="alert">
                      {errors.phone}
                    </p>
                  )}
                </div>

                {/* City with Autocomplete Suggestions */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="profile-city"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-700"
                  >
                    <MapPin className="h-3.5 w-3.5 text-maroon-700" /> City
                  </label>
                  <Input
                    id="profile-city"
                    list="utsavly-city-suggestions"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
                    }}
                    disabled={!editing || saving}
                    placeholder="e.g., Pune"
                    error={errors.city}
                    required
                  />
                  <datalist id="utsavly-city-suggestions">
                    {CITY_SUGGESTIONS.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              {editing && (
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-ivory-200 pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={saving}
                    onClick={handleCancel}
                  >
                    <X className="h-4 w-4" /> Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" /> Save Changes
                      </>
                    )}
                  </Button>
                </div>
              )}
            </form>
          </div>
        )}
      </Card>
    </div>
  );
}
