import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import { resolveUploadUrl, uploadProfileAvatarImage } from '../utils/resolveUploadUrl';
import { motion } from 'framer-motion';
import {
  Mail, MapPin, Plus, Loader2, Check, ExternalLink,
  Code, Globe, Languages, Link2, Phone, FileText, Briefcase, Sparkles
} from 'lucide-react';
import { INDUSTRIES } from '../constants/industries';
import { ProfileCompletionRing } from '../components/ProfileCompletionRing';
import {
  getCandidateProfileCompletionPercent,
  isCandidateProfileComplete
} from '../utils/candidateProfile';

const NAUKRI_BLUE = '#0986c6';
const NAUKRI_BG = '#f3f7fb';
const NAUKRI_BORDER = '#dbe7ef';
const NAUKRI_TEXT = '#041533';
const NAUKRI_MUTED = '#687588';
/** Empty-state / placeholder text (avoids fragile quoted hex in JSX) */
const NAUKRI_PLACEHOLDER = '#9aa7b8';

function formatProfileRelativeDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const days = Math.floor((Date.now() - d.getTime()) / 864e5);
  if (days < 1) return 'Last updated today';
  if (days === 1) return 'Last updated 1d ago';
  return `Last updated ${days}d ago`;
}

/** Naukri-style section card: left accent bar + header strip */
function NKSection({ id, title, children, right }) {
  return (
    <section
      id={id}
      className="bg-white border rounded-sm shadow-sm mb-4 overflow-hidden"
      style={{ borderColor: NAUKRI_BORDER }}
    >
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 border-b"
        style={{ borderColor: '#eef4f8', background: '#fafcfe' }}
      >
        <h2
          className="text-[13px] font-bold uppercase tracking-wide pl-3 border-l-4 m-0"
          style={{ color: NAUKRI_TEXT, borderLeftColor: NAUKRI_BLUE }}
        >
          {title}
        </h2>
        {right}
      </div>
      <div className="px-5 py-4 text-[15px]" style={{ color: NAUKRI_TEXT }}>
        {children}
      </div>
    </section>
  );
}

function NKDetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex gap-3 py-2.5 border-b last:border-0" style={{ borderColor: '#f0f4f8' }}>
      {Icon ? (
        <span className="shrink-0 mt-0.5 opacity-70" style={{ color: NAUKRI_MUTED }}>
          <Icon size={16} />
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wider mb-0.5" style={{ color: NAUKRI_MUTED }}>
          {label}
        </p>
        <p className="font-medium break-words leading-snug" style={{ color: NAUKRI_TEXT }}>
          {value || '—'}
        </p>
      </div>
    </div>
  );
}

const LinkItem = ({ icon, label, url }) => (
  <a
    href={url || '#'}
    className={`flex items-center justify-between py-3 px-1 border-b last:border-0 transition-colors ${
      url ? 'hover:bg-slate-50' : 'opacity-40 cursor-not-allowed pointer-events-none'
    }`}
    style={{ borderColor: '#f0f4f8' }}
  >
    <div className="flex items-center gap-3 min-w-0">
      <div style={{ color: NAUKRI_MUTED }}>{icon}</div>
      <span className="text-sm font-semibold truncate" style={{ color: NAUKRI_TEXT }}>
        {label}
      </span>
    </div>
    {url ? <ExternalLink size={14} style={{ color: '#bfd4e3' }} /> : null}
  </a>
);

const Profile = () => {
  const { user, mergeSessionUser } = useAuthStore();
  const avatarInputRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [skillDraft, setSkillDraft] = useState('');
  const [aiSummaryBusy, setAiSummaryBusy] = useState(false);

  const canUploadAvatar = user && !user.isMock;
  const isCandidate = user?.role === 'candidate';

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canUploadAvatar) return;
    setAvatarBusy(true);
    try {
      const avatarUrl = await uploadProfileAvatarImage(file);
      mergeSessionUser({ avatarUrl });
    } catch (err) {
      console.error(err);
    } finally {
      setAvatarBusy(false);
    }
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/profiles/me');
        setProfile(res.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...profile,
        projects: (profile?.projects || [])
          .filter((pr) => String(pr?.title || '').trim())
          .map((pr) => ({
            title: String(pr.title || '').trim(),
            description: String(pr.description || '').trim(),
            link: String(pr.link || '').trim(),
            technologies: Array.isArray(pr.technologies) ? pr.technologies : []
          })),
        languages: (profile?.languages || [])
          .filter((l) => String(l?.language || '').trim())
          .map((l) => ({
            language: String(l.language || '').trim(),
            proficiency: String(l.proficiency || '').trim() || 'Professional'
          }))
      };
      const res = await api.put('/profiles/me', payload);
      if (res.data.success) {
        setProfile(res.data.data || payload);
        setEditing(false);
      }
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  };

  const addSkill = () => {
    const s = skillDraft.trim();
    if (!s || !profile) return;
    const skills = Array.isArray(profile.skills) ? [...profile.skills] : [];
    if (skills.some((x) => x.toLowerCase() === s.toLowerCase())) {
      setSkillDraft('');
      return;
    }
    setProfile({ ...profile, skills: [...skills, s] });
    setSkillDraft('');
  };

  const removeSkill = (index) => {
    if (!profile?.skills) return;
    setProfile({
      ...profile,
      skills: profile.skills.filter((_, i) => i !== index)
    });
  };

  const industryOptions = useMemo(() => {
    const ind = profile?.industry;
    const set = new Set(INDUSTRIES);
    if (ind && !set.has(ind)) return [ind, ...INDUSTRIES];
    return INDUSTRIES;
  }, [profile?.industry]);

  const generateSummaryWithAi = async () => {
    if (!profile) return;
    if (!String(profile.title || '').trim()) {
      window.alert('Add “Best to describe you” first, then generate a summary.');
      return;
    }
    setAiSummaryBusy(true);
    try {
      const { data } = await api.post('/ai/profile-summary', {
        headline: profile.title,
        skills: profile.skills || [],
        location: profile.location,
        industry: profile.industry,
        yearsOfExperience:
          profile.yearsOfExperience != null && profile.yearsOfExperience !== ''
            ? Number(profile.yearsOfExperience)
            : undefined,
        isFresher:
          Number(profile.yearsOfExperience) === 0 &&
          !(profile.experience || []).some(
            (e) => String(e?.company || '').trim() || String(e?.role || '').trim()
          )
      });
      if (data.success && data.data?.summary) {
        setProfile((p) => (p ? { ...p, summary: data.data.summary } : p));
      }
    } catch (e) {
      console.error(e);
      window.alert(e.response?.data?.message || 'Could not generate summary.');
    } finally {
      setAiSummaryBusy(false);
    }
  };

  const updateProject = (index, field, value) => {
    if (!profile) return;
    const list = [...(profile.projects || [])];
    list[index] = { ...list[index], [field]: value };
    setProfile({ ...profile, projects: list });
  };

  const addProjectRow = () => {
    if (!profile) return;
    setProfile({
      ...profile,
      projects: [...(profile.projects || []), { title: '', description: '', link: '' }]
    });
  };

  const removeProjectRow = (index) => {
    if (!profile?.projects) return;
    setProfile({
      ...profile,
      projects: profile.projects.filter((_, i) => i !== index)
    });
  };

  const updateLanguage = (index, field, value) => {
    if (!profile) return;
    const list = [...(profile.languages || [])];
    list[index] = { ...list[index], [field]: value };
    setProfile({ ...profile, languages: list });
  };

  const addLanguageRow = () => {
    if (!profile) return;
    setProfile({
      ...profile,
      languages: [...(profile.languages || []), { language: '', proficiency: '' }]
    });
  };

  const removeLanguageRow = (index) => {
    if (!profile?.languages) return;
    setProfile({
      ...profile,
      languages: profile.languages.filter((_, i) => i !== index)
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-64px)]" style={{ background: NAUKRI_BG }}>
        <Loader2 className="animate-spin" style={{ color: NAUKRI_BLUE }} size={40} />
      </div>
    );
  }

  const displayPct = profile && isCandidate ? getCandidateProfileCompletionPercent(profile, user) : 0;
  const complete = profile && isCandidate ? isCandidateProfileComplete(profile, user) : true;

  return (
    <div className="min-h-[calc(100vh-64px)] pb-24" style={{ background: NAUKRI_BG }}>
      <div className="max-w-[1180px] mx-auto px-4 sm:px-5 py-6">
        {/* Top bar — Naukri “My profile” strip */}
        <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-5 border-b mb-6" style={{ borderColor: NAUKRI_BORDER }}>
          <div>
            <h1 className="text-2xl sm:text-[26px] font-bold m-0 tracking-tight" style={{ color: NAUKRI_TEXT }}>
              Profile
            </h1>
            <p className="text-sm mt-1 m-0" style={{ color: NAUKRI_MUTED }}>
              View and update your details. A complete profile helps recruiters find you.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isCandidate && !complete ? (
              <Link
                to="/onboarding"
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-sm text-sm font-bold text-white border border-transparent hover:opacity-95"
                style={{ background: NAUKRI_BLUE }}
              >
                Improve profile
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (!editing) {
                  setProfile((p) => {
                    if (!p) return p;
                    return {
                      ...p,
                      projects:
                        p.projects?.length > 0
                          ? [...p.projects]
                          : [{ title: '', description: '', link: '' }],
                      languages:
                        p.languages?.length > 0
                          ? [...p.languages]
                          : [{ language: '', proficiency: '' }]
                    };
                  });
                }
                setEditing((v) => !v);
              }}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-sm text-sm font-bold border bg-white hover:bg-slate-50"
              style={{ borderColor: NAUKRI_BORDER, color: NAUKRI_TEXT }}
            >
              {editing ? 'Cancel' : 'Edit profile'}
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5 items-start">
          {/* —— Left: snapshot (Naukri sidebar) —— */}
          <aside className="lg:sticky lg:top-20 space-y-4">
            <div className="bg-white border rounded-sm shadow-sm p-5" style={{ borderColor: NAUKRI_BORDER }}>
              {isCandidate ? (
                <>
                  <div className="relative mx-auto w-fit">
                    <ProfileCompletionRing percent={displayPct}>
                      {user.avatarUrl ? (
                        <img src={resolveUploadUrl(user.avatarUrl)} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xl font-bold">{(user.name || 'U').charAt(0)}</span>
                      )}
                    </ProfileCompletionRing>
                    {avatarBusy ? (
                      <div className="absolute inset-0 flex items-center justify-center rounded-full bg-white/75 pointer-events-none" style={{ margin: 9 }}>
                        <Loader2 className="animate-spin" style={{ color: NAUKRI_BLUE }} size={22} />
                      </div>
                    ) : null}
                  </div>
                  <p className="text-center text-sm font-bold mt-1" style={{ color: displayPct >= 100 ? '#16a34a' : '#22c55e' }}>
                    {displayPct}% complete
                  </p>
                </>
              ) : (
                <div className="relative mx-auto w-[88px] h-[88px]">
                  <div className="w-full h-full rounded-full overflow-hidden border-2 bg-slate-100 flex items-center justify-center text-2xl font-bold" style={{ borderColor: NAUKRI_BLUE }}>
                    {user.avatarUrl ? (
                      <img src={resolveUploadUrl(user.avatarUrl)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      (user.name || 'U').charAt(0)
                    )}
                  </div>
                  {avatarBusy ? (
                    <div className="absolute inset-0 rounded-full bg-white/70 flex items-center justify-center">
                      <Loader2 className="animate-spin" style={{ color: NAUKRI_BLUE }} size={22} />
                    </div>
                  ) : null}
                </div>
              )}

              {canUploadAvatar ? (
                <>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="mt-3 w-full py-2 text-xs font-bold rounded-sm border bg-white hover:bg-slate-50"
                    style={{ borderColor: NAUKRI_BORDER, color: NAUKRI_BLUE }}
                  >
                    Update photo
                  </button>
                </>
              ) : null}

              <h2 className="text-lg font-bold mt-5 mb-1 text-center leading-tight" style={{ color: NAUKRI_TEXT }}>
                {user.name}
              </h2>
              <p className="text-sm text-center leading-snug line-clamp-3 mb-4" style={{ color: NAUKRI_MUTED }}>
                {profile?.title || 'Add how you describe yourself'}
              </p>

              <div className="text-left text-sm space-y-0 border-t pt-3" style={{ borderColor: '#eef4f8' }}>
                <NKDetailRow icon={Mail} label="Email" value={user.email} />
                <NKDetailRow icon={Phone} label="Mobile" value={profile?.phone} />
                <NKDetailRow icon={MapPin} label="Location" value={profile?.location} />
                <NKDetailRow icon={Briefcase} label="Industry" value={profile?.industry} />
              </div>

              {profile?.updatedAt ? (
                <p className="text-[11px] mt-4 text-center font-medium" style={{ color: NAUKRI_PLACEHOLDER }}>
                  {formatProfileRelativeDate(profile.updatedAt)}
                </p>
              ) : null}
            </div>

            {/* Quick links card */}
            <div className="bg-white border rounded-sm shadow-sm p-4 hidden lg:block" style={{ borderColor: NAUKRI_BORDER }}>
              <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: NAUKRI_MUTED }}>
                Online profiles
              </p>
              <div className="space-y-0">
                <LinkItem icon={<Link2 size={16} />} label="LinkedIn" url={profile?.links?.linkedin} />
                <LinkItem icon={<Code size={16} />} label="GitHub" url={profile?.links?.github} />
                <LinkItem icon={<Globe size={16} />} label="Portfolio" url={profile?.links?.portfolio} />
              </div>
            </div>
          </aside>

          {/* —— Main column: sections (Naukri order) —— */}
          <main className="min-w-0 space-y-0">
            <NKSection
              id="headline"
              title="Best to describe you"
              right={
                editing ? (
                  <span className="text-[11px] font-semibold" style={{ color: NAUKRI_MUTED }}>
                    Visible to recruiters
                  </span>
                ) : null
              }
            >
              {editing ? (
                <input
                  className="w-full px-3 py-2.5 rounded-sm border text-[15px] font-medium outline-none focus:ring-2 focus:ring-sky-200"
                  style={{ borderColor: '#bfd4e3', color: NAUKRI_TEXT }}
                  value={profile?.title || ''}
                  onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                  placeholder="e.g. B.Tech CSE | Aspiring full-stack developer | Hyderabad"
                />
              ) : (
                <p className="m-0 font-semibold leading-relaxed" style={{ color: NAUKRI_TEXT }}>
                  {profile?.title || <span style={{ color: NAUKRI_PLACEHOLDER }}>Add one line that best describes you — role, level, and domain.</span>}
                </p>
              )}
            </NKSection>

            <NKSection id="industry" title="Industry">
              {editing ? (
                <select
                  className="w-full px-3 py-2.5 rounded-sm border text-[15px] outline-none focus:ring-2 focus:ring-sky-200"
                  style={{ borderColor: '#bfd4e3', color: NAUKRI_TEXT }}
                  value={profile?.industry || ''}
                  onChange={(e) => setProfile({ ...profile, industry: e.target.value })}
                >
                  <option value="">Select industry</option>
                  {industryOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="m-0 font-medium" style={{ color: NAUKRI_TEXT }}>
                  {profile?.industry || <span style={{ color: NAUKRI_PLACEHOLDER }}>Not set</span>}
                </p>
              )}
            </NKSection>

            <NKSection id="skills" title="Key skills">
              {editing ? (
                <div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {(profile?.skills || []).map((skill, i) => (
                      <span
                        key={`${skill}-${i}`}
                        className="inline-flex items-center gap-1.5 pl-3 pr-1 py-1 rounded-sm text-sm font-semibold border bg-slate-50"
                        style={{ borderColor: NAUKRI_BORDER, color: NAUKRI_TEXT }}
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(i)}
                          className="p-0.5 rounded hover:bg-slate-200 text-slate-600"
                          aria-label={`Remove ${skill}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      className="flex-1 px-3 py-2 rounded-sm border text-sm outline-none focus:ring-2 focus:ring-sky-200"
                      style={{ borderColor: '#bfd4e3' }}
                      value={skillDraft}
                      onChange={(e) => setSkillDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                      placeholder="Type a skill and click Add"
                    />
                    <button
                      type="button"
                      onClick={addSkill}
                      className="px-4 py-2 rounded-sm text-sm font-bold text-white shrink-0"
                      style={{ background: NAUKRI_BLUE }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile?.skills?.length ? (
                    profile.skills.map((skill, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 rounded-sm text-xs font-bold border bg-[#f5fafc]"
                        style={{ borderColor: '#cfe2ef', color: NAUKRI_TEXT }}
                      >
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="m-0 italic text-sm" style={{ color: NAUKRI_PLACEHOLDER }}>
                      No key skills added yet.
                    </p>
                  )}
                </div>
              )}
            </NKSection>

            <NKSection
              id="summary"
              title="Profile summary"
              right={
                editing ? (
                  <button
                    type="button"
                    onClick={generateSummaryWithAi}
                    disabled={aiSummaryBusy}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-sm text-white disabled:opacity-50"
                    style={{ background: NAUKRI_BLUE }}
                  >
                    {aiSummaryBusy ? <Loader2 className="animate-spin" size={14} /> : <Sparkles size={14} />}
                    AI summary
                  </button>
                ) : null
              }
            >
              {editing ? (
                <>
                  <p className="text-[11px] m-0 mb-2" style={{ color: NAUKRI_MUTED }}>
                    Uses your “Best to describe you”, skills, location, and industry. Edit the text after generating.
                  </p>
                  <textarea
                    className="w-full px-3 py-3 rounded-sm border min-h-[140px] text-[15px] leading-relaxed outline-none focus:ring-2 focus:ring-sky-200"
                    style={{ borderColor: '#bfd4e3', color: NAUKRI_TEXT }}
                    value={profile?.summary || ''}
                    onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
                    placeholder="Summarize your experience, strengths, and career goals — or use AI summary."
                  />
                </>
              ) : (
                <p className="m-0 leading-relaxed whitespace-pre-wrap" style={{ color: NAUKRI_TEXT }}>
                  {profile?.summary || <span style={{ color: NAUKRI_PLACEHOLDER }}>No summary added.</span>}
                </p>
              )}
            </NKSection>

            <NKSection
              id="employment"
              title="Employment"
              right={editing ? <Plus size={18} style={{ color: NAUKRI_MUTED }} /> : null}
            >
              <div className="space-y-6">
                {profile?.experience?.length > 0 ? (
                  profile.experience.map((exp, i) => (
                    <div key={i} className="border-b last:border-0 pb-6 last:pb-0" style={{ borderColor: '#f0f4f8' }}>
                      <h4 className="text-base font-bold m-0" style={{ color: NAUKRI_TEXT }}>
                        {exp.role}
                      </h4>
                      <p className="text-sm font-semibold mt-1 m-0" style={{ color: NAUKRI_BLUE }}>
                        {exp.company}
                        {exp.location ? ` · ${exp.location}` : ''}
                      </p>
                      <p className="text-xs font-semibold mt-1 m-0 uppercase tracking-wide" style={{ color: NAUKRI_MUTED }}>
                        {exp.isCurrent ? 'Present' : ''}
                      </p>
                      {exp.description ? (
                        <p className="text-sm mt-3 m-0 leading-relaxed" style={{ color: NAUKRI_MUTED }}>
                          {exp.description}
                        </p>
                      ) : null}
                    </div>
                  ))
                ) : (
                  <p className="m-0 italic text-sm" style={{ color: NAUKRI_PLACEHOLDER }}>
                    No employment details added. {isCandidate ? <Link to="/onboarding" className="font-bold not-italic" style={{ color: NAUKRI_BLUE }}>Add from profile setup</Link> : null}
                  </p>
                )}
              </div>
            </NKSection>

            <NKSection id="education" title="Education">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile?.education?.length > 0 ? (
                  profile.education.map((edu, i) => (
                    <div key={i} className="border rounded-sm p-4" style={{ borderColor: '#eef4f8', background: '#fafcfe' }}>
                      <h4 className="text-sm font-bold m-0" style={{ color: NAUKRI_TEXT }}>
                        {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(' · ')}
                      </h4>
                      <p className="text-sm font-semibold mt-2 m-0" style={{ color: NAUKRI_BLUE }}>
                        {edu.institution}
                      </p>
                      <p className="text-xs mt-2 m-0 font-semibold" style={{ color: NAUKRI_MUTED }}>
                        {edu.startYear || '—'} – {edu.endYear || '—'}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="m-0 italic text-sm col-span-full" style={{ color: NAUKRI_PLACEHOLDER }}>
                    No education details added.
                  </p>
                )}
              </div>
            </NKSection>

            <NKSection
              id="projects"
              title="Accomplishments / Projects"
              right={
                editing ? (
                  <button type="button" onClick={addProjectRow} className="text-xs font-bold flex items-center gap-1" style={{ color: NAUKRI_BLUE }}>
                    <Plus size={16} /> Add
                  </button>
                ) : null
              }
            >
              <div className="space-y-5">
                {editing ? (
                  (profile?.projects?.length ? profile.projects : [{ title: '', description: '', link: '' }]).map(
                    (proj, i) => (
                      <div key={i} className="border rounded-sm p-4 space-y-2 relative" style={{ borderColor: '#eef4f8' }}>
                        {(profile?.projects?.length || 0) > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeProjectRow(i)}
                            className="absolute top-2 right-2 text-xs font-bold text-red-500 hover:underline"
                          >
                            Remove
                          </button>
                        ) : null}
                        <input
                          className="w-full px-3 py-2 rounded-sm border text-sm font-bold"
                          style={{ borderColor: '#bfd4e3', color: NAUKRI_TEXT }}
                          placeholder="Project title"
                          value={proj.title || ''}
                          onChange={(e) => updateProject(i, 'title', e.target.value)}
                        />
                        <textarea
                          className="w-full px-3 py-2 rounded-sm border text-sm min-h-[72px]"
                          style={{ borderColor: '#bfd4e3', color: NAUKRI_TEXT }}
                          placeholder="Description"
                          value={proj.description || ''}
                          onChange={(e) => updateProject(i, 'description', e.target.value)}
                        />
                        <input
                          className="w-full px-3 py-2 rounded-sm border text-sm"
                          style={{ borderColor: '#bfd4e3' }}
                          placeholder="Link (URL)"
                          value={proj.link || ''}
                          onChange={(e) => updateProject(i, 'link', e.target.value)}
                        />
                      </div>
                    )
                  )
                ) : profile?.projects?.length > 0 ? (
                  profile.projects.map((proj, i) => (
                    <div key={i} className="border rounded-sm p-4" style={{ borderColor: '#eef4f8' }}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h4 className="text-base font-bold m-0" style={{ color: NAUKRI_TEXT }}>
                            {proj.title}
                          </h4>
                          {proj.description ? (
                            <p className="text-sm mt-2 m-0 leading-relaxed" style={{ color: NAUKRI_MUTED }}>
                              {proj.description}
                            </p>
                          ) : null}
                          {proj.technologies?.length ? (
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {proj.technologies.map((t) => (
                                <span key={t} className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                        {proj.link ? (
                          <a
                            href={proj.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 p-2 rounded-sm border hover:bg-slate-50"
                            style={{ borderColor: NAUKRI_BORDER, color: NAUKRI_BLUE }}
                          >
                            <ExternalLink size={18} />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="m-0 italic text-sm" style={{ color: NAUKRI_PLACEHOLDER }}>
                    No projects showcased yet.
                  </p>
                )}
              </div>
            </NKSection>

            <NKSection
              id="languages"
              title="Languages"
              right={
                editing ? (
                  <button type="button" onClick={addLanguageRow} className="text-xs font-bold flex items-center gap-1" style={{ color: NAUKRI_BLUE }}>
                    <Plus size={16} /> Add
                  </button>
                ) : null
              }
            >
              {editing ? (
                <div className="space-y-3">
                  {(profile?.languages?.length ? profile.languages : [{ language: '', proficiency: '' }]).map((lang, i) => (
                    <div key={i} className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                      <input
                        className="flex-1 px-3 py-2 rounded-sm border text-sm"
                        style={{ borderColor: '#bfd4e3', color: NAUKRI_TEXT }}
                        placeholder="Language"
                        value={lang.language || ''}
                        onChange={(e) => updateLanguage(i, 'language', e.target.value)}
                      />
                      <input
                        className="sm:w-40 px-3 py-2 rounded-sm border text-sm"
                        style={{ borderColor: '#bfd4e3' }}
                        placeholder="Proficiency"
                        value={lang.proficiency || ''}
                        onChange={(e) => updateLanguage(i, 'proficiency', e.target.value)}
                      />
                      {(profile?.languages?.length || 0) > 1 ? (
                        <button type="button" onClick={() => removeLanguageRow(i)} className="text-xs font-bold text-red-500 px-2">
                          Remove
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : profile?.languages?.length > 0 ? (
                <div className="space-y-3">
                  {profile.languages.map((lang, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b last:border-0" style={{ borderColor: '#f0f4f8' }}>
                      <span className="font-semibold text-sm" style={{ color: NAUKRI_TEXT }}>
                        {lang.language}
                      </span>
                      <span className="text-xs font-bold px-2 py-1 rounded-sm bg-slate-100" style={{ color: NAUKRI_MUTED }}>
                        {lang.proficiency}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="m-0 italic text-sm" style={{ color: NAUKRI_PLACEHOLDER }}>
                  No languages listed.
                </p>
              )}
            </NKSection>

            <NKSection id="resume" title="Resume">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-3 rounded-sm border bg-[#fafcfe]" style={{ borderColor: NAUKRI_BORDER }}>
                    <FileText size={22} style={{ color: NAUKRI_BLUE }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold m-0 truncate" style={{ color: NAUKRI_TEXT }}>
                      {profile?.resumeUrl ? 'Resume on file' : 'No resume uploaded'}
                    </p>
                    <p className="text-xs m-0 mt-0.5" style={{ color: NAUKRI_MUTED }}>
                      Recruiters may download this when you apply.
                    </p>
                  </div>
                </div>
                {profile?.resumeUrl ? (
                  <a
                    href={resolveUploadUrl(profile.resumeUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-sm text-sm font-bold text-white shrink-0"
                    style={{ background: NAUKRI_BLUE }}
                  >
                    View resume
                  </a>
                ) : isCandidate ? (
                  <Link
                    to="/onboarding"
                    className="inline-flex items-center justify-center px-4 py-2 rounded-sm text-sm font-bold border bg-white shrink-0"
                    style={{ borderColor: NAUKRI_BORDER, color: NAUKRI_BLUE }}
                  >
                    Upload in setup
                  </Link>
                ) : null}
              </div>
            </NKSection>

            {/* Mobile: duplicate social links */}
            <div className="lg:hidden bg-white border rounded-sm shadow-sm p-4" style={{ borderColor: NAUKRI_BORDER }}>
              <p className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: NAUKRI_MUTED }}>
                Online profiles
              </p>
              <LinkItem icon={<Link2 size={16} />} label="LinkedIn" url={profile?.links?.linkedin} />
              <LinkItem icon={<Code size={16} />} label="GitHub" url={profile?.links?.github} />
              <LinkItem icon={<Globe size={16} />} label="Portfolio" url={profile?.links?.portfolio} />
            </div>
          </main>
        </div>
      </div>

      {editing && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-md"
        >
          <button
            type="button"
            onClick={handleUpdate}
            disabled={saving}
            className="w-full py-4 rounded-sm text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 hover:opacity-95"
            style={{ background: NAUKRI_BLUE, boxShadow: '0 8px 24px rgba(9,134,198,0.35)' }}
          >
            {saving ? <Loader2 className="animate-spin" size={22} /> : <Check size={22} />}
            Save changes
          </button>
        </motion.div>
      )}
    </div>
  );
};

export default Profile;
