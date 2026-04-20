import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Megaphone, Save, Loader2, Users, MessageSquare,
  Briefcase, Clock, ExternalLink, ShieldCheck
} from 'lucide-react';
import api from '../services/api';

const DEFAULT_BANNER = {
  tagline: 'Featured roles',
  headline: 'Promote your open jobs here',
  subline: '',
  ctaLabel: 'Post',
  ctaUrl: '/register',
  showCta: true,
  preferFeaturedJobs: true
};

const AdminControlCenter = () => {
  const [tab, setTab] = useState('ads');
  const [banner, setBanner] = useState(DEFAULT_BANNER);
  const [savingBanner, setSavingBanner] = useState(false);
  const [bannerNotice, setBannerNotice] = useState('');
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [statsRes, activityRes, bannerRes] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/activity'),
          api.get('/banner/hero')
        ]);
        setStats(statsRes.data?.data || null);
        setActivity(activityRes.data?.data || null);
        const d = bannerRes.data?.data || {};
        setBanner({
          ...DEFAULT_BANNER,
          tagline: d.tagline ?? DEFAULT_BANNER.tagline,
          headline: d.headline ?? DEFAULT_BANNER.headline,
          subline: d.subline ?? '',
          ctaLabel: d.ctaLabel ?? DEFAULT_BANNER.ctaLabel,
          ctaUrl: d.ctaUrl ?? DEFAULT_BANNER.ctaUrl,
          showCta: d.showCta !== false,
          preferFeaturedJobs: d.preferFeaturedJobs !== false
        });
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const saveBanner = async (e) => {
    e.preventDefault();
    setSavingBanner(true);
    setBannerNotice('');
    try {
      const { slides: _s, ...flat } = banner;
      const { data } = await api.put('/admin/banner', flat);
      const r = data?.data || {};
      setBanner({
        ...DEFAULT_BANNER,
        tagline: r.tagline ?? flat.tagline,
        headline: r.headline ?? flat.headline,
        subline: r.subline ?? flat.subline,
        ctaLabel: r.ctaLabel ?? flat.ctaLabel,
        ctaUrl: r.ctaUrl ?? flat.ctaUrl,
        showCta: r.showCta !== false,
        preferFeaturedJobs: r.preferFeaturedJobs !== false
      });
      setBannerNotice('Banner updated successfully.');
    } catch (error) {
      setBannerNotice(error.response?.data?.message || 'Could not update banner.');
    } finally {
      setSavingBanner(false);
    }
  };

  const timeline = useMemo(() => {
    if (!activity) return [];
    const items = [];
    for (const u of activity.recentUsers || []) {
      items.push({
        id: `u-${u._id}`,
        ts: u.createdAt,
        title: `${u.name} joined as ${u.role}`,
        subtitle: u.email
      });
    }
    for (const a of activity.recentApplications || []) {
      items.push({
        id: `a-${a._id}`,
        ts: a.createdAt,
        title: `${a.candidate?.name || 'Candidate'} applied for ${a.job?.title || 'a role'}`,
        subtitle: a.job?.company || ''
      });
    }
    for (const m of activity.recentMessages || []) {
      items.push({
        id: `m-${m._id}`,
        ts: m.createdAt,
        title: `${m.sender?.name || 'User'} sent a message`,
        subtitle: m.content?.slice(0, 70) || ''
      });
    }
    return items.sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 20);
  }, [activity]);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-sky-600" size={34} />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Admin Control Center</h1>
          <p className="text-slate-500 font-medium mt-1">Run ads, monitor platform activity, and manage operations.</p>
        </div>
        <Link to="/admin" className="btn-outline inline-flex items-center gap-2 px-4 py-2.5">
          Company Management <ExternalLink size={16} />
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Stat title="Users" value={stats?.totalUsers || 0} icon={<Users size={18} />} />
        <Stat title="Jobs" value={stats?.totalJobs || 0} icon={<Briefcase size={18} />} />
        <Stat title="Featured Jobs" value={stats?.featuredJobs || 0} icon={<Megaphone size={18} />} />
        <Stat title="Active 24h" value={activity?.summary?.usersActive24h || 0} icon={<Clock size={18} />} />
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="flex gap-2 p-2 border-b border-slate-100">
          <Tab active={tab === 'ads'} onClick={() => setTab('ads')} icon={<Megaphone size={16} />} label="Ads Banner" />
          <Tab active={tab === 'activity'} onClick={() => setTab('activity')} icon={<Activity size={16} />} label="User Activity" />
        </div>

        {tab === 'ads' ? (
          <div className="p-6 md:p-8 grid lg:grid-cols-2 gap-8">
            <form onSubmit={saveBanner} className="space-y-4">
              <Field label="Tagline">
                <input
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500"
                  value={banner.tagline}
                  onChange={(e) => setBanner({ ...banner, tagline: e.target.value })}
                />
              </Field>
              <Field label="Headline">
                <input
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500"
                  value={banner.headline}
                  onChange={(e) => setBanner({ ...banner, headline: e.target.value })}
                />
              </Field>
              <Field label="Subline">
                <input
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500"
                  value={banner.subline}
                  onChange={(e) => setBanner({ ...banner, subline: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="CTA Label">
                  <input
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500"
                    value={banner.ctaLabel}
                    onChange={(e) => setBanner({ ...banner, ctaLabel: e.target.value })}
                  />
                </Field>
                <Field label="CTA URL">
                  <input
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500"
                    value={banner.ctaUrl}
                    onChange={(e) => setBanner({ ...banner, ctaUrl: e.target.value })}
                    placeholder="/register or https://..."
                  />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={banner.showCta}
                  onChange={(e) => setBanner({ ...banner, showCta: e.target.checked })}
                />
                Show CTA button
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={banner.preferFeaturedJobs}
                  onChange={(e) => setBanner({ ...banner, preferFeaturedJobs: e.target.checked })}
                />
                Prefer rotating featured jobs
              </label>
              <button type="submit" disabled={savingBanner} className="btn-primary px-6 py-3 inline-flex items-center gap-2">
                {savingBanner ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                Save Banner
              </button>
              {bannerNotice ? <p className="text-sm font-semibold text-sky-700">{bannerNotice}</p> : null}
            </form>

            <div className="rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 p-4 text-white border border-sky-200">
              <p className="text-[10px] uppercase tracking-widest font-black text-sky-100">{banner.tagline}</p>
              <p className="text-xl font-black mt-1">{banner.headline}</p>
              {banner.subline ? <p className="text-sm text-sky-100 mt-1">{banner.subline}</p> : null}
              {banner.showCta ? (
                <span className="inline-flex mt-4 px-3 py-1.5 bg-white text-sky-600 text-xs font-black rounded-xl">
                  {banner.ctaLabel}
                </span>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="p-6 md:p-8 grid lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-lg font-black text-slate-900">Recent Timeline</h3>
              <div className="space-y-2">
                {timeline.map((item) => (
                  <div key={item.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                    <p className="text-sm font-bold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.subtitle}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{new Date(item.ts).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <h3 className="text-lg font-black text-slate-900">24h Snapshot</h3>
              <div className="grid grid-cols-2 gap-3">
                <MiniStat label="Users active" value={activity?.summary?.usersActive24h || 0} />
                <MiniStat label="Applications" value={activity?.summary?.applications24h || 0} />
                <MiniStat label="Messages" value={activity?.summary?.messages24h || 0} />
                <MiniStat label="Conversations" value={activity?.summary?.conversations24h || 0} />
              </div>
              <div className="p-4 rounded-2xl border border-slate-100">
                <p className="text-sm font-bold text-slate-900 mb-2">Recent users</p>
                {(activity?.recentUsers || []).slice(0, 8).map((u) => (
                  <div key={u._id} className="flex items-center justify-between py-1.5 text-sm">
                    <span className="text-slate-700">{u.name}</span>
                    <span className="text-slate-500">{u.role}</span>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-2xl border border-slate-100 flex items-center gap-2 text-sm text-slate-600">
                <ShieldCheck size={16} className="text-emerald-500" />
                Full company verification and subscription controls stay in the classic admin page.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Tab = ({ active, onClick, icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-all ${
      active ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'
    }`}
  >
    {icon}
    {label}
  </button>
);

const Field = ({ label, children }) => (
  <label className="block">
    <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">{label}</span>
    {children}
  </label>
);

const Stat = ({ title, value, icon }) => (
  <div className="bg-white border border-slate-100 rounded-2xl px-4 py-4 shadow-sm">
    <div className="flex items-center justify-between text-slate-500">
      <span className="text-xs font-bold uppercase tracking-wider">{title}</span>
      {icon}
    </div>
    <p className="text-2xl font-black text-slate-900 mt-2">{Number(value).toLocaleString()}</p>
  </div>
);

const MiniStat = ({ label, value }) => (
  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
    <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">{label}</p>
    <p className="text-xl font-black text-slate-900 mt-1">{Number(value).toLocaleString()}</p>
  </div>
);

export default AdminControlCenter;
