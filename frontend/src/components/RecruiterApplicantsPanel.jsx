import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import { resolveUploadUrl } from '../utils/resolveUploadUrl';
import {
  Briefcase,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  User,
  UserCheck,
  UserX,
  X
} from 'lucide-react';

const STATUS_LABELS = {
  applied: 'Applied',
  shortlisted: 'Shortlisted',
  hired: 'Hired',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn'
};

function statusBadgeClass(status) {
  switch (status) {
    case 'shortlisted':
      return 'bg-amber-100 text-amber-900 border-amber-200';
    case 'hired':
      return 'bg-emerald-100 text-emerald-900 border-emerald-200';
    case 'rejected':
      return 'bg-red-50 text-red-800 border-red-200';
    case 'withdrawn':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

function resumeHref(url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : resolveUploadUrl(url);
}

/**
 * Modal listing applicants for a job — full candidate profile + resume + cover letter.
 */
export default function RecruiterApplicantsPanel({ job, open, onClose }) {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rows, setRows] = useState([]);
  /** `${applicationId}:${status}` while PATCH in flight, or null */
  const [patching, setPatching] = useState(null);
  const [chatBusyId, setChatBusyId] = useState(null);

  useEffect(() => {
    if (!open || !job?._id) return;

    if (user?.role !== 'recruiter') {
      setLoading(false);
      setRows([]);
      setError(
        'Only employer (recruiter) accounts can view applicants. Sign in with the company account you use to post jobs, or register as a recruiter.'
      );
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/jobs/${job._id}/applicants`);
        if (!cancelled) setRows(res.data?.data || []);
      } catch (e) {
        if (!cancelled) {
          const msg = e.response?.data?.message || '';
          const isForbidden =
            e.response?.status === 403 ||
            /not authorized/i.test(msg) ||
            /role/i.test(msg);
          setError(
            isForbidden
              ? 'Your session is not recognized as an employer. Sign out and sign in again with your recruiter account, or use an account that posted this job.'
              : msg || 'Could not load applicants.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, job?._id, user?.role]);

  const patchStatus = async (applicationId, status) => {
    setPatching(`${applicationId}:${status}`);
    try {
      await api.patch(`/jobs/application/${applicationId}`, { status });
      setRows((prev) => prev.map((r) => (r._id === applicationId ? { ...r, status } : r)));
    } catch (e) {
      console.error(e);
    } finally {
      setPatching(null);
    }
  };

  const startQuickChat = async (applicationId, candidateId) => {
    if (!candidateId) return;
    setChatBusyId(applicationId);
    try {
      const { data } = await api.post('/chat', { userId: candidateId });
      await useChatStore.getState().fetchChats();
      const convId = String(data._id);
      const chat = useChatStore.getState().chats.find((c) => String(c._id) === convId);
      if (chat) useChatStore.getState().setSelectedChat(chat);
      onClose();
      navigate('/chat');
    } catch (e) {
      console.error(e);
    } finally {
      setChatBusyId(null);
    }
  };

  if (!open || !job) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="applicants-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-100 shrink-0">
          <div className="min-w-0">
            <h2 id="applicants-modal-title" className="text-lg font-black text-slate-900 tracking-tight">
              Applicants
            </h2>
            <p className="text-sm text-slate-600 font-medium mt-1 truncate">
              {job.title} · {job.company}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 shrink-0"
            aria-label="Close"
          >
            <X size={22} />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-600">
              <Loader2 className="animate-spin text-indigo-600" size={36} />
              <p className="font-medium">Loading applicants…</p>
            </div>
          ) : error ? (
            <div className="py-8 px-3 max-w-lg mx-auto space-y-5 text-center">
              <p className="text-slate-800 font-medium leading-relaxed">{error}</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center items-center text-sm">
                <Link
                  to="/register"
                  onClick={onClose}
                  className="font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                >
                  Register as company
                </Link>
                <span className="hidden sm:inline text-slate-300">·</span>
                <Link
                  to="/login"
                  onClick={onClose}
                  className="font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                >
                  Sign in as recruiter
                </Link>
              </div>
            </div>
          ) : rows.length === 0 ? (
            <p className="text-center text-slate-500 font-medium py-12">No applications yet.</p>
          ) : (
            rows.map((app) => (
              <article
                key={app._id}
                className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black shrink-0">
                      {app.candidate?.name?.charAt(0) || '?'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-black text-slate-900 text-lg leading-tight">{app.candidate?.name}</p>
                      <a
                        href={`mailto:${app.candidate?.email}`}
                        className="text-sm font-semibold text-indigo-600 hover:underline flex items-center gap-1.5 mt-1"
                      >
                        <Mail size={14} /> {app.candidate?.email}
                      </a>
                      {app.candidate?.phone ? (
                        <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-1">
                          <Phone size={14} className="text-slate-400 shrink-0" />
                          {app.candidate.phone}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 self-start text-[11px] font-black uppercase tracking-wide px-2.5 py-1 rounded-lg border ${statusBadgeClass(
                      app.status
                    )}`}
                  >
                    {STATUS_LABELS[app.status] || app.status}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Quick actions</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!!patching || chatBusyId === app._id}
                      onClick={() => startQuickChat(app._id, app.candidate?._id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold border-2 border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
                    >
                      {chatBusyId === app._id ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <MessageCircle size={16} />
                      )}
                      Chat
                    </button>
                    <button
                      type="button"
                      disabled={!!patching || chatBusyId === app._id}
                      onClick={() => patchStatus(app._id, 'shortlisted')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-amber-100 text-amber-950 border border-amber-200 hover:bg-amber-200 disabled:opacity-50"
                    >
                      {patching === `${app._id}:shortlisted` ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <UserCheck size={16} />
                      )}
                      Shortlist
                    </button>
                    <button
                      type="button"
                      disabled={!!patching || chatBusyId === app._id}
                      onClick={() => patchStatus(app._id, 'hired')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {patching === `${app._id}:hired` ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <Sparkles size={16} />
                      )}
                      Hire
                    </button>
                    <button
                      type="button"
                      disabled={!!patching || chatBusyId === app._id}
                      onClick={() => patchStatus(app._id, 'rejected')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold border-2 border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {patching === `${app._id}:rejected` ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <UserX size={16} />
                      )}
                      Reject
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">
                    Status updates are saved immediately and visible to the candidate on their application for this role.
                  </p>
                </div>

                {app.resumeUrlEffective ? (
                  <a
                    href={resumeHref(app.resumeUrlEffective)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
                  >
                    <FileText size={18} />
                    View resume
                  </a>
                ) : (
                  <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 font-medium">
                    No resume on file for this application.
                  </p>
                )}

                {app.coverLetter ? (
                  <div>
                    <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-2">Cover letter</h3>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{app.coverLetter}</p>
                  </div>
                ) : null}

                {app.profile ? (
                  <div className="space-y-4 pt-2 border-t border-slate-200">
                    <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-2">
                      <User size={14} /> Profile
                    </h3>
                    {app.profile.title ? (
                      <p className="text-sm font-bold text-slate-900">{app.profile.title}</p>
                    ) : null}
                    {app.profile.summary ? (
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{app.profile.summary}</p>
                    ) : null}
                    <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                      {app.profile.location ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={14} className="text-slate-400" />
                          {app.profile.location}
                        </span>
                      ) : null}
                      {app.profile.expectedSalary ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                          Expected: {app.profile.expectedSalary}
                        </span>
                      ) : null}
                      {app.profile.noticePeriod ? (
                        <span>Notice: {app.profile.noticePeriod}</span>
                      ) : null}
                      {app.profile.yearsOfExperience != null ? (
                        <span>{app.profile.yearsOfExperience} yrs exp.</span>
                      ) : null}
                    </div>
                    {app.profile.skills?.length ? (
                      <div>
                        <p className="text-xs font-bold text-slate-500 mb-2">Skills</p>
                        <div className="flex flex-wrap gap-2">
                          {app.profile.skills.map((s) => (
                            <span
                              key={s}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {app.profile.experience?.length ? (
                      <div>
                        <p className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1">
                          <Briefcase size={12} /> Experience
                        </p>
                        <ul className="space-y-2">
                          {app.profile.experience.map((ex, i) => (
                            <li key={i} className="text-sm text-slate-700 pl-3 border-l-2 border-indigo-200">
                              <span className="font-bold">{ex.role || 'Role'}</span>
                              {ex.company ? ` · ${ex.company}` : ''}
                              {ex.description ? (
                                <p className="text-slate-600 mt-0.5 whitespace-pre-wrap">{ex.description}</p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {app.profile.education?.length ? (
                      <div>
                        <p className="text-xs font-bold text-slate-500 mb-2 flex items-center gap-1">
                          <GraduationCap size={12} /> Education
                        </p>
                        <ul className="space-y-1 text-sm text-slate-700">
                          {app.profile.education.map((ed, i) => (
                            <li key={i}>
                              {ed.degree || 'Degree'}
                              {ed.institution ? ` — ${ed.institution}` : ''}
                              {ed.fieldOfStudy ? ` (${ed.fieldOfStudy})` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {app.profile.links && Object.keys(app.profile.links).some((k) => app.profile.links[k]) ? (
                      <div className="flex flex-wrap gap-3">
                        {['linkedin', 'github', 'portfolio', 'twitter'].map((key) =>
                          app.profile.links[key] ? (
                            <a
                              key={key}
                              href={app.profile.links[key]}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-bold text-indigo-600 hover:underline capitalize"
                            >
                              {key}
                            </a>
                          ) : null
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">No extended profile submitted.</p>
                )}

                <p className="text-[11px] text-slate-400 font-medium">
                  Applied {app.createdAt ? new Date(app.createdAt).toLocaleString() : ''}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
