'use client';

import React, { useEffect, useState } from 'react';
import { SuperAdminShell } from '@/components/super-admin/SuperAdminShell';
import { superAdminApi } from '@/lib/super-admin-api';

export default function SuperAdminSettingsPage() {
  const [data, setData] = useState<any>(null);
  const [values, setValues] = useState<Record<string, any>>({});
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await superAdminApi.getSettings();
      setData(res);
      const map: Record<string, any> = {};
      for (const s of res.settings || []) {
        map[s.key] = s.value;
      }
      setValues(map);
      if (map['v2.contactInbox']) {
        const list = await superAdminApi.listContactInquiries().catch(() => []);
        setInquiries(list);
      } else {
        setInquiries([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    await superAdminApi.updateGeneralSettings(values);
    setMessage('Global platform settings saved.');
    await load();
  };

  const handlePlanChange = async (tier: string, field: string, val: unknown) => {
    await superAdminApi.updatePlanConfig(tier, { [field]: val });
    setMessage(`Updated ${tier} plan configuration.`);
    await load();
  };

  return (
    <SuperAdminShell
      title="Platform Settings"
      subtitle="Manage global configuration, plan quotas, active event templates, invitation themes, and moderation reports."
      breadcrumbs={[{ label: 'Platform Settings' }]}
    >
      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
          {message}
        </div>
      )}

      {loading || !data ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
          Loading platform settings...
        </div>
      ) : (
        <div className="space-y-6">
          {/* General Settings */}
          <form
            onSubmit={handleSaveGeneral}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm"
          >
            <h2 className="text-sm font-semibold text-slate-900">General Platform Controls</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {data.settings.map((s: any) => (
                <div key={s.key} className="rounded-lg border border-slate-100 p-3">
                  <div className="font-mono text-[11px] font-semibold text-slate-800">{s.key}</div>
                  <div className="mb-2 text-[11px] text-slate-500">{s.description}</div>
                  {typeof s.value === 'boolean' ? (
                    <label className="flex items-center gap-2 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(values[s.key])}
                        onChange={(e) => setValues({ ...values, [s.key]: e.target.checked })}
                      />
                      <span>{values[s.key] ? 'Enabled' : 'Disabled'}</span>
                    </label>
                  ) : typeof s.value === 'number' ? (
                    <input
                      type="number"
                      value={Number(values[s.key] ?? 0)}
                      onChange={(e) => setValues({ ...values, [s.key]: Number(e.target.value) })}
                      className="w-full rounded border border-slate-200 px-2.5 py-1.5"
                    />
                  ) : (
                    <input
                      value={String(values[s.key] ?? '')}
                      onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
                      className="w-full rounded border border-slate-200 px-2.5 py-1.5"
                    />
                  )}
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
            >
              Save Platform Settings
            </button>
          </form>

          {/* Subscription Plan Quotas */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Subscription Plan Limits</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Tier</th>
                    <th className="px-3 py-2">Max Events</th>
                    <th className="px-3 py-2">Max Households</th>
                    <th className="px-3 py-2">Max Collaborators</th>
                    <th className="px-3 py-2">Custom Slug</th>
                    <th className="px-3 py-2">Premium Themes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.planConfigs.map((plan: any) => (
                    <tr key={plan.tier}>
                      <td className="px-3 py-2 font-semibold text-slate-900">{plan.tier}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          defaultValue={plan.maxActiveEvents}
                          onBlur={(e) =>
                            void handlePlanChange(plan.tier, 'maxActiveEvents', Number(e.target.value))
                          }
                          className="w-20 rounded border border-slate-200 px-2 py-1"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          defaultValue={plan.maxHouseholdsPerEvent}
                          onBlur={(e) =>
                            void handlePlanChange(
                              plan.tier,
                              'maxHouseholdsPerEvent',
                              Number(e.target.value),
                            )
                          }
                          className="w-24 rounded border border-slate-200 px-2 py-1"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          defaultValue={plan.maxCollaborators}
                          onBlur={(e) =>
                            void handlePlanChange(plan.tier, 'maxCollaborators', Number(e.target.value))
                          }
                          className="w-20 rounded border border-slate-200 px-2 py-1"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={plan.allowCustomSlug}
                          onChange={(e) =>
                            void handlePlanChange(plan.tier, 'allowCustomSlug', e.target.checked)
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={plan.allowPremiumThemes}
                          onChange={(e) =>
                            void handlePlanChange(plan.tier, 'allowPremiumThemes', e.target.checked)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Templates & Themes */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Event Templates</h2>
              <div className="divide-y divide-slate-100">
                {data.templates.map((tpl: any) => (
                  <div key={tpl.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-semibold text-slate-900">{tpl.name}</div>
                      <div className="text-[11px] text-slate-500">{tpl.eventType}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await superAdminApi.toggleTemplate(tpl.id, !tpl.isActive);
                        await load();
                      }}
                      className={`rounded px-2.5 py-1 font-medium ${
                        tpl.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tpl.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Invitation Themes</h2>
              <div className="divide-y divide-slate-100">
                {data.themes.map((th: any) => (
                  <div key={th.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-semibold text-slate-900">{th.name}</div>
                      <div className="text-[11px] text-slate-500">{th.slug}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await superAdminApi.toggleTheme(th.id, { isActive: !th.isActive });
                        await load();
                      }}
                      className={`rounded px-2.5 py-1 font-medium ${
                        th.isActive
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {th.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Abuse Reports */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Moderation & Abuse Reports</h2>
            {data.abuseReports.length === 0 ? (
              <p className="py-4 text-slate-400">No abuse reports queued.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.abuseReports.map((rep: any) => (
                  <div key={rep.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <div className="font-semibold text-slate-900">
                        {rep.event?.title || rep.eventId}
                      </div>
                      <div className="text-slate-500">{rep.reason}</div>
                    </div>
                    <select
                      value={rep.status}
                      onChange={async (e) => {
                        await superAdminApi.updateAbuseReport(rep.id, e.target.value);
                        await load();
                      }}
                      className="rounded border border-slate-200 px-2.5 py-1"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="DISMISSED">DISMISSED</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Contact Inquiries Inbox (v2.contactInbox) */}
          {Boolean(values['v2.contactInbox']) && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">
                Public Contact Inquiries
              </h2>
              {inquiries.length === 0 ? (
                <p className="py-4 text-slate-400">No public contact inquiries submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {inquiries.map((inq: any) => (
                    <div
                      key={inq.id}
                      className="flex flex-wrap items-start justify-between gap-3 py-3"
                    >
                      <div className="max-w-2xl space-y-1">
                        <div className="font-semibold text-slate-900">
                          {inq.fullName}{' '}
                          <span className="font-normal text-slate-500">({inq.email})</span>
                          {inq.eventType ? (
                            <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700">
                              {inq.eventType}
                            </span>
                          ) : null}
                        </div>
                        <p className="text-slate-600">{inq.message}</p>
                        <div className="text-[10px] text-slate-400">
                          {new Date(inq.createdAt).toLocaleString('en-IN')}
                        </div>
                      </div>
                      <select
                        aria-label={`Status for ${inq.fullName}`}
                        value={inq.status}
                        onChange={async (e) => {
                          await superAdminApi.updateContactInquiry(inq.id, e.target.value);
                          await load();
                        }}
                        className="rounded border border-slate-200 px-2.5 py-1"
                      >
                        <option value="NEW">NEW</option>
                        <option value="REVIEWED">REVIEWED</option>
                        <option value="RESOLVED">RESOLVED</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </SuperAdminShell>
  );
}
