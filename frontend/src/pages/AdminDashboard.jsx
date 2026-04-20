import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Users, ShieldCheck, CreditCard, LayoutDashboard,
  Search, CheckCircle, XCircle, TrendingUp, Briefcase,
  UserCheck, AlertCircle, Eye, X, Globe, Building2, Phone,
  Megaphone, Loader2, Plus, Trash2
} from 'lucide-react';
import axios from 'axios';
import useAuthStore from '../store/useAuthStore';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const newHeroSlideId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `s-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const newHeroSlide = () => ({
  id: newHeroSlideId(),
  tagline: 'Featured roles',
  headline: 'Promote your open jobs here',
  subline: '',
  imageUrl: '',
  ctaLabel: 'Post',
  ctaUrl: '/register',
  showCta: true
});

const normalizeSlidesFromApi = (slides) =>
  (Array.isArray(slides) ? slides : []).map((s) => ({
    id: s.id || newHeroSlideId(),
    tagline: s.tagline ?? 'Featured roles',
    headline: s.headline ?? 'Promote your open jobs here',
    subline: s.subline ?? '',
    imageUrl: s.imageUrl ?? '',
    ctaLabel: s.ctaLabel ?? 'Post',
    ctaUrl: s.ctaUrl ?? '/register',
    showCta: s.showCta !== false
  }));

const StatCard = ({ icon, label, value, color }) => (
  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-5">
    <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center`}>
      {React.cloneElement(icon, { size: 28 })}
    </div>
    <div>
      <p className="text-slate-500 text-sm font-semibold">{label}</p>
      <p className="text-2xl font-black text-slate-900 tracking-tight">{value.toLocaleString()}</p>
    </div>
  </div>
);

const TabButton = ({ active, onClick, icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold transition-all ${
      active
        ? 'bg-sky-600 text-white shadow-lg shadow-sky-100'
        : 'text-slate-500 hover:bg-slate-50'
    }`}
  >
    {icon} {label}
  </button>
);

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [bannerForm, setBannerForm] = useState({ preferFeaturedJobs: true, slides: [] });
  const [bannerSaving, setBannerSaving] = useState(false);
  const [bannerMessage, setBannerMessage] = useState(null);
  const { token, logout } = useAuthStore();

  const isMockToken = typeof token === 'string' && token.startsWith('mock-token-');
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const handleAuthFailure = async (fallbackMessage) => {
    setBannerMessage(fallbackMessage);
    try {
      await logout();
    } catch (_error) {
      // Ignore logout failures and still redirect.
    }
    navigate('/login');
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    if (!token || isMockToken) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [statsRes, companiesRes, bannerRes] = await Promise.all([
        axios.get(`${API}/admin/stats`, { headers: authHeaders }),
        axios.get(`${API}/admin/companies`, { headers: authHeaders }),
        axios.get(`${API}/banner/hero`).catch(() => ({ data: { data: {} } }))
      ]);
      setStats(statsRes.data.data);
      setCompanies(companiesRes.data.data);
      if (bannerRes?.data?.data) {
        const d = bannerRes.data.data;
        setBannerForm({
          preferFeaturedJobs: d.preferFeaturedJobs !== false,
          slides: normalizeSlidesFromApi(d.slides)
        });
      }
    } catch (error) {
      if (error?.response?.status === 401 || error?.response?.status === 403) {
        await handleAuthFailure('Admin session expired. Please login again with your admin account.');
        return;
      }
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveHeroBanner = async (e) => {
    e.preventDefault();
    if (!token || isMockToken) {
      setBannerMessage('Please login with a real admin account to save ad banners. Mock OTP login cannot update admin data.');
      return;
    }
    setBannerSaving(true);
    setBannerMessage(null);
    try {
      const { data } = await axios.put(
        `${API}/admin/banner`,
        { preferFeaturedJobs: bannerForm.preferFeaturedJobs, slides: bannerForm.slides },
        { headers: authHeaders }
      );
      if (data.success && data.data) {
        setBannerForm({
          preferFeaturedJobs: data.data.preferFeaturedJobs !== false,
          slides: normalizeSlidesFromApi(data.data.slides)
        });
        setBannerMessage('Banners saved. Refresh the home page to see changes.');
      }
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        await handleAuthFailure('Your admin token is invalid or expired. Please login again.');
        return;
      }
      setBannerMessage(err.response?.data?.message || 'Could not save banner.');
    } finally {
      setBannerSaving(false);
    }
  };

  const uploadHeroBannerPhotoForSlide = async (slideId, file) => {
    if (!token || isMockToken) {
      setBannerMessage('Please login with a real admin account to upload ad images. Mock OTP login cannot update admin data.');
      return;
    }
    if (!file) {
      setBannerMessage('Please select an image file first.');
      return;
    }
    setBannerSaving(true);
    setBannerMessage(null);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await axios.post(
        `${API}/admin/banner/upload?slideId=${encodeURIComponent(slideId)}`,
        fd,
        { headers: { ...authHeaders, 'Content-Type': 'multipart/form-data' } }
      );
      if (data.success && data.data) {
        setBannerForm({
          preferFeaturedJobs: data.data.preferFeaturedJobs !== false,
          slides: normalizeSlidesFromApi(data.data.slides)
        });
        setBannerMessage('Photo uploaded successfully.');
      }
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        await handleAuthFailure('Your admin token is invalid or expired. Please login again.');
        return;
      }
      setBannerMessage(err.response?.data?.message || 'Could not upload photo.');
    } finally {
      setBannerSaving(false);
    }
  };

  const openDetail = async (id) => {
    setDetailId(id);
    setDetail(null);
    setDetailLoading(true);
    try {
      const res = await axios.get(`${API}/admin/companies/${id}`, { headers: authHeaders });
      setDetail(res.data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleVerify = async (id) => {
    try {
      await axios.put(`${API}/admin/verify/${id}`, {}, { headers: authHeaders });
      fetchData();
      if (detailId === id) openDetail(id);
    } catch (error) {
      console.error('Error toggling verification:', error);
    }
  };

  const updateSubscription = async (id, tier) => {
    try {
      await axios.put(`${API}/admin/subscription/${id}`, { tier }, { headers: authHeaders });
      fetchData();
      if (detailId === id) openDetail(id);
    } catch (error) {
      console.error('Error updating subscription:', error);
    }
  };

  const filteredCompanies = useMemo(() => {
    let list = companies.filter(
      (c) =>
        c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.companyName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (activeTab === 'verification') {
      list = list.filter((c) => !c.isVerified);
    }
    if (activeTab === 'subscriptions') {
      list = list.filter((c) => (c.subscription?.tier || 'free') !== 'free');
    }
    return list;
  }, [companies, searchTerm, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="w-12 h-12 border-4 border-sky-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Admin Dashboard</h1>
          <p className="text-slate-500 font-medium">Verify companies, subscriptions, and recruiter details</p>
        </div>
        {activeTab !== 'banner' && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Search by name, email, or company…"
              className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-sky-500 w-full md:w-72"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard icon={<Users className="text-sky-600" />} label="Total Users" value={stats?.totalUsers || 0} color="bg-sky-50" />
        <StatCard icon={<Briefcase className="text-emerald-600" />} label="Active Jobs" value={stats?.totalJobs || 0} color="bg-emerald-50" />
        <StatCard icon={<UserCheck className="text-orange-600" />} label="Recruiters" value={stats?.totalRecruiters || 0} color="bg-orange-50" />
        <StatCard icon={<TrendingUp className="text-indigo-600" />} label="Featured Jobs" value={stats?.featuredJobs || 0} color="bg-indigo-50" />
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="border-b border-slate-100">
          <div className="flex flex-wrap p-2 gap-1">
            <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={<LayoutDashboard size={18} />} label="All companies" />
            <TabButton active={activeTab === 'subscriptions'} onClick={() => setActiveTab('subscriptions')} icon={<CreditCard size={18} />} label="Paying" />
            <TabButton active={activeTab === 'verification'} onClick={() => setActiveTab('verification')} icon={<ShieldCheck size={18} />} label="Pending verify" />
            <TabButton active={activeTab === 'banner'} onClick={() => setActiveTab('banner')} icon={<Megaphone size={18} />} label="Hero ads" />
          </div>
        </div>

        {activeTab === 'banner' ? (
          <div className="p-8 max-w-4xl">
            <h2 className="text-xl font-black text-slate-900 mb-2">Home hero banners</h2>
            <p className="text-sm text-slate-500 font-medium mb-6">
              Add one or more ads above &ldquo;Top matches&rdquo;. They rotate on the site. Leave the list empty to remove
              custom banners and fall back to the default strip or featured jobs. Use paths like{' '}
              <code className="text-xs bg-slate-100 px-1 rounded">/register</code> or full URLs for sponsors.
            </p>
            {bannerMessage && (
              <div
                className={`mb-6 text-sm font-semibold px-4 py-3 rounded-xl ${
                  bannerMessage.includes('Could not') || bannerMessage.includes('Not ')
                    ? 'bg-red-50 text-red-700 border border-red-100'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                }`}
              >
                {bannerMessage}
              </div>
            )}
            <div className="flex flex-wrap gap-3 mb-6">
              <button
                type="button"
                onClick={() => setBannerForm((prev) => ({ ...prev, slides: [...prev.slides, newHeroSlide()] }))}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                <Plus size={18} /> Add banner
              </button>
              <button
                type="button"
                onClick={() => setBannerForm((prev) => ({ ...prev, slides: [] }))}
                disabled={!bannerForm.slides.length}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Trash2 size={18} /> Remove all
              </button>
            </div>
            <form onSubmit={saveHeroBanner} className="space-y-8">
              <label className="flex items-center gap-3 text-sm font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-5 h-5 rounded border-slate-300 text-sky-600"
                  checked={bannerForm.preferFeaturedJobs}
                  onChange={(e) => setBannerForm({ ...bannerForm, preferFeaturedJobs: e.target.checked })}
                />
                When there are no custom banners, rotate featured jobs in this slot (if any exist)
              </label>

              {bannerForm.slides.length === 0 ? (
                <p className="text-sm text-slate-500 font-medium py-4 border border-dashed border-slate-200 rounded-2xl text-center">
                  No custom banners. The home page uses the default message or featured jobs (if enabled above).
                </p>
              ) : (
                <div className="space-y-6">
                  {bannerForm.slides.map((slide, index) => (
                    <div
                      key={slide.id}
                      className="rounded-2xl border border-slate-200 p-5 space-y-4 bg-slate-50/50"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-black uppercase tracking-widest text-slate-400">
                          Banner {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setBannerForm((prev) => ({
                              ...prev,
                              slides: prev.slides.filter((s) => s.id !== slide.id)
                            }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 px-2 py-1 rounded-lg hover:bg-red-50"
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tagline</label>
                          <input
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 font-medium bg-white"
                            value={slide.tagline}
                            onChange={(e) =>
                              setBannerForm((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) =>
                                  s.id === slide.id ? { ...s, tagline: e.target.value } : s
                                )
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Headline</label>
                          <input
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 font-medium bg-white"
                            value={slide.headline}
                            onChange={(e) =>
                              setBannerForm((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) =>
                                  s.id === slide.id ? { ...s, headline: e.target.value } : s
                                )
                              }))
                            }
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Optional subline</label>
                        <input
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 font-medium bg-white"
                          value={slide.subline}
                          onChange={(e) =>
                            setBannerForm((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s) =>
                                s.id === slide.id ? { ...s, subline: e.target.value } : s
                              )
                            }))
                          }
                          placeholder="Shown on text-style banners"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Photo (optional)</label>
                        <p className="text-xs text-slate-500 mb-2">
                          If you upload an image, this slide shows as a full-width photo. Leave it empty for the blue text strip.
                        </p>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={bannerSaving}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 font-medium bg-white text-sm"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) uploadHeroBannerPhotoForSlide(slide.id, f);
                          }}
                        />
                        {slide.imageUrl ? (
                          <img
                            src={toAbsoluteImageUrl(slide.imageUrl)}
                            alt=""
                            className="mt-3 w-full max-h-36 object-cover rounded-xl border border-slate-200"
                          />
                        ) : null}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Button label</label>
                          <input
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 font-medium bg-white"
                            value={slide.ctaLabel}
                            onChange={(e) =>
                              setBannerForm((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) =>
                                  s.id === slide.id ? { ...s, ctaLabel: e.target.value } : s
                                )
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Button / image link</label>
                          <input
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 font-medium bg-white"
                            value={slide.ctaUrl}
                            onChange={(e) =>
                              setBannerForm((prev) => ({
                                ...prev,
                                slides: prev.slides.map((s) =>
                                  s.id === slide.id ? { ...s, ctaUrl: e.target.value } : s
                                )
                              }))
                            }
                            placeholder="/register or https://…"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-3 text-sm font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-5 h-5 rounded border-slate-300 text-sky-600"
                          checked={slide.showCta}
                          onChange={(e) =>
                            setBannerForm((prev) => ({
                              ...prev,
                              slides: prev.slides.map((s) =>
                                s.id === slide.id ? { ...s, showCta: e.target.checked } : s
                              )
                            }))
                          }
                        />
                        Show CTA / make image clickable
                      </label>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={bannerSaving}
                className="btn-primary px-8 py-3 font-black rounded-xl flex items-center gap-2"
              >
                {bannerSaving ? <Loader2 className="animate-spin" size={20} /> : null}
                Save banners
              </button>
            </form>

            {bannerForm.slides.length > 0 && (
              <div className="mt-10 space-y-3">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Preview</p>
                <div className="rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                  {bannerForm.slides.map((s) => (
                    <div key={s.id} className="p-4 bg-gradient-to-r from-sky-600 to-blue-600 text-white">
                      {s.imageUrl ? (
                        <img
                          src={toAbsoluteImageUrl(s.imageUrl)}
                          alt=""
                          className="w-full max-h-32 object-cover rounded-xl border border-white/30"
                        />
                      ) : (
                        <>
                          <p className="text-[10px] font-black uppercase tracking-widest text-sky-100">{s.tagline}</p>
                          <p className="text-sm font-bold mt-1">{s.headline}</p>
                          {s.subline ? <p className="text-xs text-sky-100 mt-1">{s.subline}</p> : null}
                        </>
                      )}
                      {s.showCta && (
                        <span className="inline-block mt-2 px-3 py-1.5 bg-white text-sky-600 text-xs font-black rounded-lg">
                          {s.ctaLabel}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Company / User</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Subscription</th>
                <th className="px-6 py-4">Joined</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <AnimatePresence>
                {filteredCompanies.map((company) => (
                  <motion.tr
                    key={company._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-slate-50/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center font-bold text-slate-600">
                          {(company.companyName || company.name || '?').charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{company.companyName || company.name}</p>
                          <p className="text-xs text-slate-500 font-medium">{company.name} · {company.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {company.isVerified ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-bold border border-emerald-100">
                          <CheckCircle size={12} /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-orange-50 text-orange-600 rounded-lg text-xs font-bold border border-orange-100">
                          <AlertCircle size={12} /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`text-xs font-bold uppercase tracking-tight ${
                            company.subscription?.tier === 'premium'
                              ? 'text-indigo-600'
                              : company.subscription?.tier === 'enterprise'
                                ? 'text-violet-600'
                                : 'text-slate-500'
                          }`}
                        >
                          {company.subscription?.tier || 'Free'}
                        </span>
                        {company.subscription?.expiresAt && (
                          <p className="text-[10px] text-slate-400 font-medium">
                            Expires: {new Date(company.subscription.expiresAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 font-medium">
                      {new Date(company.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openDetail(company._id)}
                          className="p-2 rounded-xl text-sky-600 hover:bg-sky-50 transition-all"
                          title="View details"
                        >
                          <Eye size={20} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleVerify(company._id)}
                          className={`p-2 rounded-xl transition-all ${
                            company.isVerified ? 'text-slate-400 hover:text-red-500 hover:bg-red-50' : 'text-sky-600 hover:bg-sky-50'
                          }`}
                          title={company.isVerified ? 'Unverify' : 'Verify'}
                        >
                          {company.isVerified ? <XCircle size={20} /> : <ShieldCheck size={20} />}
                        </button>
                        <select
                          value={company.subscription?.tier || 'free'}
                          onChange={(e) => updateSubscription(company._id, e.target.value)}
                          className="text-xs font-bold bg-slate-100 border-none rounded-lg p-1.5 focus:ring-2 focus:ring-sky-500"
                        >
                          <option value="free">Free</option>
                          <option value="premium">Premium</option>
                          <option value="enterprise">Enterprise</option>
                        </select>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredCompanies.length === 0 && (
            <p className="text-center py-12 text-slate-500 font-medium">No companies match this view.</p>
          )}
        </div>
        )}
      </div>

      <AnimatePresence>
        {detailId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setDetailId(null)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-8 relative border border-slate-100"
            >
              <button
                type="button"
                className="absolute top-6 right-6 p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                onClick={() => setDetailId(null)}
                aria-label="Close"
              >
                <X size={22} />
              </button>
              <h2 className="text-2xl font-black text-slate-900 pr-10">Company details</h2>
              {detailLoading && <p className="mt-6 text-slate-500">Loading…</p>}
              {!detailLoading && detail && (
                <div className="mt-6 space-y-4 text-sm">
                  <DetailRow icon={<Building2 size={16} />} label="Display name" value={detail.name} />
                  <DetailRow icon={<Briefcase size={16} />} label="Company name" value={detail.companyName || '—'} />
                  <DetailRow icon={<Globe size={16} />} label="Website" value={detail.companyWebsite || '—'} />
                  <DetailRow icon={<ShieldCheck size={16} />} label="Industry" value={detail.industry || '—'} />
                  <DetailRow icon={<Users size={16} />} label="Company size" value={detail.companySize || '—'} />
                  <DetailRow icon={<Phone size={16} />} label="Phone" value={detail.phone || '—'} />
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Description</p>
                    <p className="text-slate-700 leading-relaxed">{detail.companyDescription || '—'}</p>
                  </div>
                  <DetailRow label="Email" value={detail.email} />
                  <DetailRow label="Verification" value={detail.isVerified ? 'Verified' : 'Pending'} />
                  <DetailRow label="Subscription" value={detail.subscription?.tier || 'free'} />
                  <DetailRow label="Jobs posted" value={String(detail.jobCount ?? 0)} />
                  <DetailRow label="Featured listings" value={String(detail.featuredJobCount ?? 0)} />
                  <DetailRow label="Member since" value={new Date(detail.createdAt).toLocaleString()} />
                  <div className="flex gap-2 pt-4">
                    <button type="button" className="btn-primary flex-1 py-3 font-bold" onClick={() => toggleVerify(detail._id)}>
                      {detail.isVerified ? 'Revoke verification' : 'Verify company'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const DetailRow = ({ icon, label, value }) => (
  <div className="flex gap-3">
    {icon && <span className="text-slate-400 shrink-0 mt-0.5">{icon}</span>}
    <div>
      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</p>
      <p className="font-semibold text-slate-900">{value}</p>
    </div>
  </div>
);

export default AdminDashboard;

const toAbsoluteImageUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const backendBase = API.replace(/\/api\/?$/, '');
  return `${backendBase}${url.startsWith('/') ? '' : '/'}${url}`;
};
