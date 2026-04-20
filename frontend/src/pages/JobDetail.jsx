import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Loader2,
  MapPin,
  Share2,
  Sparkles,
  UserCircle
} from 'lucide-react';
import api from '../services/api';
import useAuthStore from '../store/useAuthStore';
import { formatIndiaSalary } from '../utils/jobDisplay';

function formatPosted(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** SEO-friendly path segment (display / sharing only; route is `/jobs/:id`). */
function jobSlug(title, company) {
  const raw = `${title || ''}-${company || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return raw || 'job';
}

const JobDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [applyLoading, setApplyLoading] = useState(false);
  const [applyMessage, setApplyMessage] = useState(null);
  /** Stored path for API apply body (same as profile); separate resolved URL for display links if needed */
  const [resumePath, setResumePath] = useState(null);
  /** Candidate's application for this job (status syncs when company uses quick actions). */
  const [myApplication, setMyApplication] = useState(null);

  const loadMyApplication = useCallback(async () => {
    if (!user || user.role !== 'candidate' || user.isMock || !id) {
      setMyApplication(null);
      return;
    }
    try {
      const res = await api.get(`/jobs/${id}/my-application`);
      setMyApplication(res.data?.data ?? null);
    } catch {
      setMyApplication(null);
    }
  }, [user, id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/jobs/${id}`);
        if (!cancelled) setJob(res.data?.data ?? null);
      } catch (e) {
        if (!cancelled) {
          setError(e.response?.status === 404 ? 'This job is no longer available.' : 'Could not load this job.');
          setJob(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!user || user.role !== 'candidate' || user.isMock) {
      setResumePath(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/profiles/me');
        const path = res.data?.data?.resumeUrl;
        if (!cancelled) setResumePath(path || null);
      } catch {
        if (!cancelled) setResumePath(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    loadMyApplication();
  }, [loadMyApplication]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!user || user.role !== 'candidate' || user.isMock) {
      navigate('/login', { state: { from: `/jobs/${id}` } });
      return;
    }
    setApplyLoading(true);
    setApplyMessage(null);
    try {
      await api.post(`/jobs/${id}`, {
        coverLetter: coverLetter.trim() || undefined,
        resumeUrl: resumePath || undefined
      });
      setApplyMessage({ type: 'ok', text: 'Application submitted successfully.' });
      setCoverLetter('');
      await loadMyApplication();
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not apply. Try again.';
      setApplyMessage({ type: 'err', text: msg });
    } finally {
      setApplyLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setApplyMessage({ type: 'ok', text: 'Link copied to clipboard.' });
      setTimeout(() => setApplyMessage(null), 2500);
    } catch {
      setApplyMessage({ type: 'err', text: 'Could not copy link.' });
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-4">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
        <p className="text-slate-600 font-medium">Loading job details…</p>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-slate-700 font-semibold text-lg mb-4">{error || 'Job not found.'}</p>
        <Link to="/jobs" className="text-indigo-600 font-bold hover:underline">
          ← Back to all jobs
        </Link>
      </div>
    );
  }

  const slug = jobSlug(job.title, job.company);
  const requirements = Array.isArray(job.requirements) ? job.requirements : [];
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const canApply = user && user.role === 'candidate' && !user.isMock;

  const appStatusLabel = {
    applied: 'Applied',
    shortlisted: 'Shortlisted',
    hired: 'Hired',
    rejected: 'Not selected',
    withdrawn: 'Withdrawn'
  };

  const appStatusClass = (s) => {
    switch (s) {
      case 'shortlisted':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      case 'hired':
        return 'bg-emerald-100 text-emerald-900 border-emerald-200';
      case 'rejected':
        return 'bg-red-50 text-red-800 border-red-200';
      case 'withdrawn':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      <nav className="text-sm text-slate-500 mb-6 flex flex-wrap items-center gap-2">
        <Link to="/jobs" className="font-semibold text-indigo-600 hover:text-indigo-800">
          Jobs
        </Link>
        <span aria-hidden>/</span>
        <span className="text-slate-400 truncate max-w-[min(100%,12rem)] sm:max-w-md" title={slug}>
          {job.title}
        </span>
      </nav>

      {canApply && myApplication ? (
        <div
          className={`mb-6 rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${appStatusClass(
            myApplication.status
          )}`}
        >
          <p className="text-sm font-bold">
            Your application:{' '}
            <span className="font-black">{appStatusLabel[myApplication.status] || myApplication.status}</span>
            {myApplication.createdAt ? (
              <span className="font-medium text-slate-600 ml-2">
                · Submitted {formatPosted(myApplication.createdAt)}
              </span>
            ) : null}
          </p>
          <button
            type="button"
            onClick={() => loadMyApplication()}
            className="text-xs font-bold text-indigo-700 hover:underline"
          >
            Refresh status
          </button>
        </div>
      ) : null}

      <div className="flex flex-col lg:flex-row lg:items-start gap-10">
        <article className="flex-1 min-w-0">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-16 h-16 shrink-0 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl font-black text-indigo-600">
              {job.company?.charAt(0) || '?'}
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                {job.title}
              </h1>
              <p className="text-lg font-bold text-indigo-700 mt-1 flex items-center gap-2">
                <Building2 size={18} className="shrink-0 opacity-80" />
                {job.company}
              </p>
              {job.industry ? (
                <p className="text-sm font-semibold text-slate-500 mt-1">{job.industry}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold">
              <MapPin size={16} className="text-indigo-500" />
              {job.location}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold">
              <Briefcase size={16} className="text-indigo-500" />
              {job.type}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-900 text-sm font-bold border border-emerald-100">
              <Sparkles size={16} />
              {formatIndiaSalary(job)}
            </span>
            {job.createdAt ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 text-slate-600 text-sm font-medium">
                <Calendar size={16} />
                Posted {formatPosted(job.createdAt)}
              </span>
            ) : null}
          </div>

          <section className="mb-10">
            <h2 className="text-lg font-black text-slate-900 mb-3">Job description</h2>
            <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed whitespace-pre-wrap">
              {job.description || 'No description provided.'}
            </div>
          </section>

          {skills.length > 0 ? (
            <section className="mb-10">
              <h2 className="text-lg font-black text-slate-900 mb-3">Key skills</h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 text-sm font-semibold border border-indigo-100"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {requirements.length > 0 ? (
            <section className="mb-10">
              <h2 className="text-lg font-black text-slate-900 mb-3">Requirements</h2>
              <ul className="list-disc pl-5 space-y-2 text-slate-700">
                {requirements.map((r, i) => (
                  <li key={i}>{typeof r === 'string' ? r : JSON.stringify(r)}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {job.recruiter?.name ? (
            <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
              <h2 className="text-sm font-black text-slate-500 uppercase tracking-wider mb-2">Posted by</h2>
              <div className="flex items-center gap-3">
                <UserCircle className="text-slate-400 shrink-0" size={40} />
                <div>
                  <p className="font-bold text-slate-900">{job.recruiter.name}</p>
                  {job.recruiter.email ? (
                    <p className="text-sm text-slate-600">{job.recruiter.email}</p>
                  ) : null}
                </div>
              </div>
            </section>
          ) : null}
        </article>

        <aside className="w-full lg:w-80 shrink-0 lg:sticky lg:top-24 space-y-4">
          <div className="card p-6 shadow-lg border-slate-200/80">
            <button
              type="button"
              onClick={handleShare}
              className="w-full mb-4 flex items-center justify-center gap-2 py-2.5 text-sm font-bold text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              <Share2 size={18} />
              Copy job link
            </button>

            {canApply ? (
              myApplication ? (
                <div className="space-y-3 text-center sm:text-left">
                  <p className="text-sm font-bold text-slate-800">You’ve already applied to this role.</p>
                  <p className="text-xs text-slate-500">
                    When the employer shortlists, hires, or rejects your application, your status updates here. Use
                    “Refresh status” above if you just heard from them.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleApply} className="space-y-4">
                  <label className="block">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Cover letter (optional)</span>
                    <textarea
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      rows={5}
                      className="input-field mt-2 text-sm resize-y min-h-[120px]"
                      placeholder="Briefly explain why you’re a fit…"
                    />
                  </label>
                  {resumePath ? (
                    <p className="text-xs text-slate-600">
                      We’ll attach your resume from your{' '}
                      <Link to="/profile" className="text-indigo-600 font-bold hover:underline">
                        profile
                      </Link>
                      .
                    </p>
                  ) : (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg p-3">
                      Add a resume under{' '}
                      <Link to="/profile" className="font-bold text-indigo-600 hover:underline">
                        Profile
                      </Link>{' '}
                      so recruiters can review it.
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={applyLoading}
                    className="btn-primary w-full py-3.5 text-base font-black rounded-2xl flex items-center justify-center gap-2"
                  >
                    {applyLoading ? <Loader2 className="animate-spin" size={22} /> : null}
                    {applyLoading ? 'Applying…' : 'Apply now'}
                  </button>
                </form>
              )
            ) : user?.role === 'recruiter' ? (
              <p className="text-sm text-slate-600 text-center py-2">Recruiters can’t apply to listings.</p>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 text-center">Sign in as a candidate to apply.</p>
                <Link
                  to="/login"
                  state={{ from: `/jobs/${id}` }}
                  className="btn-primary w-full py-3.5 text-center block font-black rounded-2xl"
                >
                  Sign in to apply
                </Link>
              </div>
            )}

            {applyMessage ? (
              <p
                className={`mt-4 text-sm font-semibold text-center ${
                  applyMessage.type === 'ok' ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {applyMessage.text}
              </p>
            ) : null}
          </div>

          <Link
            to="/jobs"
            className="flex items-center justify-center gap-2 text-sm font-bold text-slate-600 hover:text-indigo-600 py-2"
          >
            <ArrowLeft size={18} />
            Back to all jobs
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default JobDetail;
