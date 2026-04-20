import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User, Phone, MapPin, Briefcase, GraduationCap, Target,
  Loader2, ArrowRight, Check, Camera, Plus, X, FileText, Code, Sparkles
} from 'lucide-react';
import api from '../services/api';
import { INDUSTRIES } from '../constants/industries';
import useAuthStore from '../store/useAuthStore';
import { resolveUploadUrl, uploadProfileAvatarImage, uploadProfileResumeFile } from '../utils/resolveUploadUrl';

const emptyExp = { company: '', role: '', location: '', description: '', isCurrent: true };
const emptyEdu = { institution: '', degree: '', fieldOfStudy: '', startYear: '', endYear: '' };
const emptyProject = { title: '', description: '', link: '' };

const CandidateOnboarding = () => {
  const navigate = useNavigate();
  const { user, mergeSessionUser } = useAuthStore();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [resumeBusy, setResumeBusy] = useState(false);
  const [skillDraft, setSkillDraft] = useState('');
  const [locationDraft, setLocationDraft] = useState('');

  const [form, setForm] = useState({
    title: '',
    phone: '',
    location: '',
    industry: '',
    yearsOfExperience: '',
    summary: '',
    skillsList: [],
    preferredLocationList: [],
    preferredJobTypes: '',
    expectedSalary: '',
    noticePeriod: '',
    resumeUrl: '',
    resumeFileName: '',
    isFresher: false,
    experience: [{ ...emptyExp }],
    education: [{ ...emptyEdu }],
    projects: [{ ...emptyProject }],
    linkedin: ''
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [aiSummaryBusy, setAiSummaryBusy] = useState(false);
  const formRef = useRef(form);
  formRef.current = form;

  const parseList = (s) => s.split(/[,|]/).map((x) => x.trim()).filter(Boolean);
  const parseJobTypes = (s) => s.split(/[,|]/).map((x) => x.trim()).filter(Boolean);

  const canUploadAvatar = user && !user.isMock;

  const addSkill = () => {
    const s = skillDraft.trim();
    if (!s) return;
    setForm((f) => {
      if (f.skillsList.some((x) => x.toLowerCase() === s.toLowerCase())) return f;
      return { ...f, skillsList: [...f.skillsList, s] };
    });
    setSkillDraft('');
  };

  const removeSkill = (index) => {
    setForm((f) => ({
      ...f,
      skillsList: f.skillsList.filter((_, i) => i !== index)
    }));
  };

  const addPreferredLocation = () => {
    const s = locationDraft.trim();
    if (!s) return;
    setForm((f) => {
      if (f.preferredLocationList.some((x) => x.toLowerCase() === s.toLowerCase())) return f;
      return { ...f, preferredLocationList: [...f.preferredLocationList, s] };
    });
    setLocationDraft('');
  };

  const removePreferredLocation = (index) => {
    setForm((f) => ({
      ...f,
      preferredLocationList: f.preferredLocationList.filter((_, i) => i !== index)
    }));
  };

  const setFresher = (checked) => {
    setForm((f) => ({
      ...f,
      isFresher: checked,
      yearsOfExperience: checked ? '0' : f.yearsOfExperience,
      experience: checked ? [{ ...emptyExp }] : f.experience.length ? f.experience : [{ ...emptyExp }]
    }));
  };

  const addEducationBlock = () => {
    setForm((f) => ({ ...f, education: [...f.education, { ...emptyEdu }] }));
  };

  const removeEducationBlock = (index) => {
    setForm((f) => {
      if (f.education.length <= 1) return f;
      return { ...f, education: f.education.filter((_, i) => i !== index) };
    });
  };

  const addProjectBlock = () => {
    setForm((f) => ({ ...f, projects: [...f.projects, { ...emptyProject }] }));
  };

  const removeProjectBlock = (index) => {
    setForm((f) => {
      if (f.projects.length <= 1) return { ...f, projects: [{ ...emptyProject }] };
      return { ...f, projects: f.projects.filter((_, i) => i !== index) };
    });
  };

  const generateSummaryWithAi = async () => {
    const f = formRef.current;
    if (!String(f.title || '').trim()) {
      setError('Add “Best to describe you” first, then generate a profile summary.');
      return;
    }
    setAiSummaryBusy(true);
    setError(null);
    try {
      const { data } = await api.post('/ai/profile-summary', {
        headline: f.title,
        skills: f.skillsList,
        location: f.location,
        industry: f.industry,
        yearsOfExperience: f.yearsOfExperience === '' ? undefined : Number(f.yearsOfExperience),
        isFresher: f.isFresher
      });
      if (data.success && data.data?.summary) {
        setForm((prev) => ({ ...prev, summary: data.data.summary }));
      } else {
        setError('No summary returned. Try again.');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not generate summary.');
    } finally {
      setAiSummaryBusy(false);
    }
  };

  const handleResumeFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canUploadAvatar) return;
    setResumeBusy(true);
    setError(null);
    try {
      const { resumeUrl, fileName } = await uploadProfileResumeFile(file);
      setForm((prev) => ({ ...prev, resumeUrl, resumeFileName: fileName || file.name }));
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not upload resume.');
    } finally {
      setResumeBusy(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'candidate') {
      setProfileLoading(false);
      return undefined;
    }
    if (user.isMock) {
      setProfileLoading(false);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/profiles/me');
        const p = res.data?.data;
        if (!p || cancelled) return;

        const listToComma = (v) => {
          if (Array.isArray(v)) return v.filter(Boolean).join(', ');
          if (typeof v === 'string') return v;
          return '';
        };

        const expIn = Array.isArray(p.experience) ? p.experience : [];
        const experience =
          expIn.length > 0
            ? expIn.map((ex) => ({
                company: ex.company || '',
                role: ex.role || '',
                location: ex.location || '',
                description: ex.description || '',
                isCurrent: !!ex.isCurrent
              }))
            : [{ ...emptyExp }];

        const hasExp = expIn.some(
          (ex) => String(ex.company || '').trim() || String(ex.role || '').trim()
        );
        const yoe = p.yearsOfExperience;
        const isFresher =
          !hasExp && (yoe == null || yoe === '' || Number(yoe) === 0);

        const eduIn = Array.isArray(p.education) ? p.education : [];
        const education =
          eduIn.length > 0
            ? eduIn.map((ed) => ({
                institution: ed.institution || '',
                degree: ed.degree || '',
                fieldOfStudy: ed.fieldOfStudy || '',
                startYear: ed.startYear != null ? String(ed.startYear) : '',
                endYear: ed.endYear != null ? String(ed.endYear) : ''
              }))
            : [{ ...emptyEdu }];

        const projIn = Array.isArray(p.projects) ? p.projects : [];
        const projects =
          projIn.length > 0
            ? projIn.map((pr) => ({
                title: pr.title || '',
                description: pr.description || '',
                link: pr.link || ''
              }))
            : [{ ...emptyProject }];

        const prefLoc = Array.isArray(p.preferredLocations)
          ? p.preferredLocations.filter(Boolean)
          : parseList(
              typeof p.preferredLocations === 'string'
                ? p.preferredLocations
                : listToComma(p.preferredLocations)
            );

        const links = p.links && typeof p.links === 'object' ? p.links : {};
        const resumePath = p.resumeUrl || '';

        setForm((prev) => ({
          ...prev,
          title: p.title ?? '',
          phone: p.phone ?? '',
          location: p.location ?? '',
          industry: p.industry ?? '',
          yearsOfExperience:
            p.yearsOfExperience != null && p.yearsOfExperience !== '' ? String(p.yearsOfExperience) : '',
          summary: p.summary ?? '',
          skillsList: Array.isArray(p.skills) ? p.skills.filter(Boolean) : [],
          preferredLocationList: prefLoc,
          preferredJobTypes: listToComma(p.preferredJobTypes),
          expectedSalary: p.expectedSalary ?? '',
          noticePeriod: p.noticePeriod ?? '',
          resumeUrl: resumePath,
          resumeFileName: resumePath
            ? decodeURIComponent(resumePath.split('/').pop() || '') || 'Uploaded resume'
            : '',
          isFresher,
          experience,
          education,
          projects,
          linkedin: links.linkedin || ''
        }));

        const av = p.user?.avatarUrl;
        if (av) mergeSessionUser({ avatarUrl: av });
      } catch (err) {
        console.error('Could not load saved profile:', err);
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, mergeSessionUser]);

  const handleAvatarFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !canUploadAvatar) return;
    setAvatarBusy(true);
    setError(null);
    try {
      const avatarUrl = await uploadProfileAvatarImage(file);
      mergeSessionUser({ avatarUrl });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not upload photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const submit = async () => {
    const fd = formRef.current;
    setSaving(true);
    setError(null);
    try {
      const preferredLocations = fd.preferredLocationList.map((x) => x.trim()).filter(Boolean);
      const preferredJobTypes = parseJobTypes(fd.preferredJobTypes);
      const yearsRaw = fd.yearsOfExperience === '' ? undefined : Number(fd.yearsOfExperience);

      const experience = fd.isFresher
        ? []
        : fd.experience
            .filter((e) => e.company || e.role)
            .map((e) => ({
              company: e.company,
              role: e.role,
              location: e.location,
              description: e.description,
              isCurrent: !!e.isCurrent
            }));

      const education = fd.education
        .filter((ed) => ed.institution || ed.degree)
        .map((ed) => ({
          institution: ed.institution,
          degree: ed.degree,
          fieldOfStudy: ed.fieldOfStudy,
          startYear: ed.startYear ? Number(ed.startYear) : undefined,
          endYear: ed.endYear ? Number(ed.endYear) : undefined
        }));

      const projects = fd.projects
        .filter((pr) => (pr.title || '').trim())
        .map((pr) => ({
          title: (pr.title || '').trim(),
          description: (pr.description || '').trim(),
          link: (pr.link || '').trim(),
          technologies: []
        }));

      await api.put('/profiles/me', {
        title: fd.title,
        phone: fd.phone,
        location: fd.location,
        industry: fd.industry,
        yearsOfExperience: fd.isFresher ? 0 : Number.isFinite(yearsRaw) ? yearsRaw : undefined,
        summary: fd.summary,
        skills: fd.skillsList,
        preferredLocations,
        preferredJobTypes,
        expectedSalary: fd.expectedSalary,
        noticePeriod: fd.noticePeriod,
        resumeUrl: fd.resumeUrl || undefined,
        experience,
        education,
        projects,
        links: { linkedin: fd.linkedin || undefined }
      });
      navigate('/jobs');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save profile. Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.role !== 'candidate') {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <p className="text-slate-600 font-medium">This setup is for job seekers.</p>
        <Link to="/dashboard" className="text-sky-600 font-bold mt-4 inline-block">Go to dashboard</Link>
      </div>
    );
  }

  if (profileLoading && !user.isMock) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <Loader2 className="animate-spin text-sky-600" size={40} />
        <p className="text-slate-600 font-medium">Loading your saved profile…</p>
      </div>
    );
  }

  const steps = ['Basics', 'Preferences', 'Work, education & projects'];

  const industryOptions = useMemo(() => {
    const set = new Set(INDUSTRIES);
    if (form.industry && !set.has(form.industry)) {
      return [form.industry, ...INDUSTRIES];
    }
    return INDUSTRIES;
  }, [form.industry]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-10">
        <p className="text-sky-600 font-black text-xs uppercase tracking-widest mb-2">Candidate profile</p>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Build your profile</h1>
        <p className="text-slate-500 mt-2 font-medium">
          Add details the way you would on Naukri or foundit—so we can match you to roles across India.
        </p>
        <p className="text-xs text-slate-400 mt-2 font-medium">
          If you saved your profile before, your answers load automatically—no need to type everything again.
        </p>
        <div className="flex gap-2 mt-6">
          {steps.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(i)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                step === i ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {i + 1}. {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 space-y-5"
      >
        {step === 0 && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 pb-2 border-b border-slate-100">
              <div className="relative shrink-0 mx-auto sm:mx-0">
                <div className="w-28 h-28 rounded-full border-2 border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center text-3xl font-black text-sky-600">
                  {user?.avatarUrl ? (
                    <img
                      src={resolveUploadUrl(user.avatarUrl)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (user?.name || 'U').charAt(0)
                  )}
                </div>
                {avatarBusy ? (
                  <div className="absolute inset-0 rounded-full bg-white/70 flex items-center justify-center">
                    <Loader2 className="animate-spin text-sky-600" size={28} />
                  </div>
                ) : null}
              </div>
              <div className="flex-1 text-center sm:text-left">
                <p className="text-sm font-black text-slate-900 mb-1">Profile photo</p>
                <p className="text-xs text-slate-500 mb-3">Shown on your profile and job search. JPG or PNG, up to 3MB.</p>
                {canUploadAvatar ? (
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer hover:bg-sky-600 transition-colors">
                    <Camera size={18} />
                    {user?.avatarUrl ? 'Change photo' : 'Upload photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarFile} disabled={avatarBusy} />
                  </label>
                ) : (
                  <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 inline-block">
                    Sign in with a registered account (not mock OTP) to upload a profile photo.
                  </p>
                )}
              </div>
            </div>

            <Field label="Best to describe you" icon={<User size={16} />} hint="One line that captures your role, level, and domain — we use this for AI summary too.">
              <input
                className="input-field"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. B.Tech AI grad | Aspiring Data Analyst | Bengaluru"
              />
            </Field>
            <Field label="Phone" icon={<Phone size={16} />}>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+91 …"
              />
            </Field>
            <Field label="City / state" icon={<MapPin size={16} />} hint="e.g. Bengaluru, Mumbai, Hyderabad">
              <input
                className="input-field"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="Where you are based"
              />
            </Field>
            <Field label="Industry" icon={<Briefcase size={16} />} hint="Choose the sector that fits you best.">
              <select
                className="input-field"
                value={form.industry}
                onChange={(e) => setForm((f) => ({ ...f, industry: e.target.value }))}
              >
                <option value="">Select industry</option>
                {industryOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="rounded-2xl border border-sky-100 bg-sky-50/80 p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  checked={form.isFresher}
                  onChange={(e) => setFresher(e.target.checked)}
                />
                <span>
                  <span className="block text-sm font-black text-slate-900">I am a fresher (no full-time work experience yet)</span>
                  <span className="block text-xs text-slate-600 mt-1 font-medium">
                    Saves you as 0 years experience. You can add internships later from your profile.
                  </span>
                </span>
              </label>
            </div>
            <Field label="Years of experience" icon={<Target size={16} />}>
              <input
                type="number"
                min={0}
                className="input-field disabled:opacity-60"
                disabled={form.isFresher}
                value={form.isFresher ? '0' : form.yearsOfExperience}
                onChange={(e) => setForm((f) => ({ ...f, yearsOfExperience: e.target.value }))}
                placeholder="e.g. 4"
              />
            </Field>
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                  <User size={16} /> Profile summary
                </label>
                <button
                  type="button"
                  onClick={generateSummaryWithAi}
                  disabled={aiSummaryBusy}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-sky-600 disabled:opacity-50 transition-colors"
                >
                  {aiSummaryBusy ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                  Generate with AI
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mb-2">Uses your “Best to describe you”, skills, location, and industry. Edit the text after it generates.</p>
              <textarea
                className="input-field min-h-[120px]"
                value={form.summary}
                onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
                placeholder="What you do, strengths, and what you want next — or click Generate with AI"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Key skills</label>
              <p className="text-[11px] text-slate-400 mb-2">Type a skill and click Add (or press Enter).</p>
              <div className="flex flex-wrap gap-2 mb-3 min-h-[32px]">
                {form.skillsList.map((skill, index) => (
                  <span
                    key={`${skill}-${index}`}
                    className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-sky-50 border border-sky-100 text-sm font-semibold text-sky-900"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(index)}
                      className="p-0.5 rounded-full hover:bg-sky-200 text-sky-700"
                      aria-label={`Remove ${skill}`}
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  className="input-field flex-1"
                  value={skillDraft}
                  onChange={(e) => setSkillDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="e.g. MS Excel, GST, Customer handling"
                />
                <button type="button" onClick={addSkill} className="btn-primary px-5 py-2.5 font-bold shrink-0 flex items-center gap-1.5">
                  <Plus size={18} /> Add
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <FileText size={16} /> Resume (PDF or Word)
              </label>
              <p className="text-[11px] text-slate-400 mb-2">Upload your CV (max 5MB). Recruiters see this when you apply.</p>
              {canUploadAvatar ? (
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-slate-200 hover:border-sky-300 cursor-pointer text-sm font-bold text-slate-700">
                    {resumeBusy ? <Loader2 className="animate-spin text-sky-600" size={18} /> : <FileText size={18} className="text-sky-600" />}
                    {form.resumeUrl ? 'Replace resume' : 'Upload resume'}
                    <input type="file" accept=".pdf,.doc,.docx,application/pdf" className="hidden" onChange={handleResumeFile} disabled={resumeBusy} />
                  </label>
                  {form.resumeUrl ? (
                    <a
                      href={resolveUploadUrl(form.resumeUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-sm font-semibold text-sky-600 hover:underline truncate"
                    >
                      {form.resumeFileName || 'View uploaded resume'}
                    </a>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
                  Sign in with a registered account (not mock OTP) to upload your resume.
                </p>
              )}
            </div>
            <Field label="LinkedIn profile URL">
              <input
                className="input-field"
                value={form.linkedin}
                onChange={(e) => setForm((f) => ({ ...f, linkedin: e.target.value }))}
                placeholder="https://linkedin.com/in/…"
              />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <MapPin size={16} className="text-sky-600" /> Preferred locations
              </label>
              <p className="text-[11px] text-slate-400 mb-2">Type a city or region and click Add (e.g. Bengaluru, Remote, Pune).</p>
              <div className="flex flex-wrap gap-2 mb-3 min-h-[32px]">
                {form.preferredLocationList.map((loc, index) => (
                  <span
                    key={`${loc}-${index}`}
                    className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-sm font-semibold text-emerald-900"
                  >
                    {loc}
                    <button
                      type="button"
                      onClick={() => removePreferredLocation(index)}
                      className="p-0.5 rounded-full hover:bg-emerald-200 text-emerald-800"
                      aria-label={`Remove ${loc}`}
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  className="input-field flex-1"
                  value={locationDraft}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addPreferredLocation();
                    }
                  }}
                  placeholder="e.g. Hyderabad, NCR, Remote"
                />
                <button type="button" onClick={addPreferredLocation} className="btn-primary px-5 py-2.5 font-bold shrink-0 flex items-center gap-1.5">
                  <Plus size={18} /> Add
                </button>
              </div>
            </div>
            <Field label="Preferred job types" hint="e.g. Full-time, Contract, Internship">
              <input
                className="input-field"
                value={form.preferredJobTypes}
                onChange={(e) => setForm((f) => ({ ...f, preferredJobTypes: e.target.value }))}
              />
            </Field>
            <Field label="Expected CTC (salary)" hint="Annual package in ₹ LPA (lakhs per annum)">
              <input
                className="input-field"
                value={form.expectedSalary}
                onChange={(e) => setForm((f) => ({ ...f, expectedSalary: e.target.value }))}
                placeholder="e.g. ₹12–15 LPA or Negotiable"
              />
            </Field>
            <Field label="Notice period">
              <input
                className="input-field"
                value={form.noticePeriod}
                onChange={(e) => setForm((f) => ({ ...f, noticePeriod: e.target.value }))}
                placeholder="e.g. Immediate, 15 days, 1 month, 3 months"
              />
            </Field>
          </>
        )}

        {step === 2 && (
          <>
            {!form.isFresher ? (
              <>
                <p className="text-sm font-bold text-slate-700">Latest role</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    className="input-field"
                    placeholder="Job title"
                    value={form.experience[0].role}
                    onChange={(e) => {
                      setForm((f) => {
                        const next = [...f.experience];
                        next[0] = { ...next[0], role: e.target.value };
                        return { ...f, experience: next };
                      });
                    }}
                  />
                  <input
                    className="input-field"
                    placeholder="Company"
                    value={form.experience[0].company}
                    onChange={(e) => {
                      setForm((f) => {
                        const next = [...f.experience];
                        next[0] = { ...next[0], company: e.target.value };
                        return { ...f, experience: next };
                      });
                    }}
                  />
                </div>
                <input
                  className="input-field"
                  placeholder="Location"
                  value={form.experience[0].location}
                  onChange={(e) => {
                    setForm((f) => {
                      const next = [...f.experience];
                      next[0] = { ...next[0], location: e.target.value };
                      return { ...f, experience: next };
                    });
                  }}
                />
                <textarea
                  className="input-field min-h-[80px]"
                  placeholder="What you achieved in this role"
                  value={form.experience[0].description}
                  onChange={(e) => {
                    setForm((f) => {
                      const next = [...f.experience];
                      next[0] = { ...next[0], description: e.target.value };
                      return { ...f, experience: next };
                    });
                  }}
                />
                <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={!!form.experience[0].isCurrent}
                    onChange={(e) => {
                      setForm((f) => {
                        const next = [...f.experience];
                        next[0] = { ...next[0], isCurrent: e.target.checked };
                        return { ...f, experience: next };
                      });
                    }}
                  />
                  I currently work here
                </label>
              </>
            ) : (
              <p className="text-sm text-slate-500 font-medium italic py-2">No work experience added — fresher profile.</p>
            )}

            <p className="text-sm font-bold text-slate-700 pt-4 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <GraduationCap size={16} className="text-sky-600" /> Education
              </span>
              <button
                type="button"
                onClick={addEducationBlock}
                className="text-xs font-bold text-sky-600 flex items-center gap-1 hover:text-sky-800"
              >
                <Plus size={16} /> Add one more qualification
              </button>
            </p>
            {form.education.map((ed, eduIndex) => (
              <div
                key={eduIndex}
                className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 space-y-3 relative"
              >
                {eduIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => removeEducationBlock(eduIndex)}
                    className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove this qualification"
                  >
                    <X size={18} />
                  </button>
                ) : null}
                {eduIndex > 0 ? (
                  <p className="text-xs font-black text-slate-500 uppercase tracking-wider pr-10">Qualification {eduIndex + 1}</p>
                ) : null}
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    className="input-field"
                    placeholder="Institution"
                    value={ed.institution}
                    onChange={(e) => {
                      setForm((f) => {
                        const next = [...f.education];
                        next[eduIndex] = { ...next[eduIndex], institution: e.target.value };
                        return { ...f, education: next };
                      });
                    }}
                  />
                  <input
                    className="input-field"
                    placeholder="Degree"
                    value={ed.degree}
                    onChange={(e) => {
                      setForm((f) => {
                        const next = [...f.education];
                        next[eduIndex] = { ...next[eduIndex], degree: e.target.value };
                        return { ...f, education: next };
                      });
                    }}
                  />
                </div>
                <input
                  className="input-field"
                  placeholder="Field of study"
                  value={ed.fieldOfStudy}
                  onChange={(e) => {
                    setForm((f) => {
                      const next = [...f.education];
                      next[eduIndex] = { ...next[eduIndex], fieldOfStudy: e.target.value };
                      return { ...f, education: next };
                    });
                  }}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className="input-field"
                    placeholder="Start year"
                    value={ed.startYear}
                    onChange={(e) => {
                      setForm((f) => {
                        const next = [...f.education];
                        next[eduIndex] = { ...next[eduIndex], startYear: e.target.value };
                        return { ...f, education: next };
                      });
                    }}
                  />
                  <input
                    className="input-field"
                    placeholder="End year"
                    value={ed.endYear}
                    onChange={(e) => {
                      setForm((f) => {
                        const next = [...f.education];
                        next[eduIndex] = { ...next[eduIndex], endYear: e.target.value };
                        return { ...f, education: next };
                      });
                    }}
                  />
                </div>
              </div>
            ))}

            <p className="text-sm font-bold text-slate-700 pt-4 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <Code size={16} className="text-sky-600" /> Projects
              </span>
              <button
                type="button"
                onClick={addProjectBlock}
                className="text-xs font-bold text-sky-600 flex items-center gap-1 hover:text-sky-800"
              >
                <Plus size={16} /> Add project
              </button>
            </p>
            <p className="text-[11px] text-slate-400 -mt-2 mb-1">Showcase work, academic projects, or portfolio pieces.</p>
            {form.projects.map((proj, pi) => (
              <div key={pi} className="rounded-2xl border border-slate-100 p-4 space-y-3 relative bg-white">
                {form.projects.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeProjectBlock(pi)}
                    className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove project"
                  >
                    <X size={18} />
                  </button>
                ) : null}
                <input
                  className={`input-field font-bold ${form.projects.length > 1 ? 'pr-12' : ''}`}
                  placeholder="Project title"
                  value={proj.title}
                  onChange={(e) => {
                    setForm((f) => {
                      const next = [...f.projects];
                      next[pi] = { ...next[pi], title: e.target.value };
                      return { ...f, projects: next };
                    });
                  }}
                />
                <textarea
                  className="input-field min-h-[72px]"
                  placeholder="Short description"
                  value={proj.description}
                  onChange={(e) => {
                    setForm((f) => {
                      const next = [...f.projects];
                      next[pi] = { ...next[pi], description: e.target.value };
                      return { ...f, projects: next };
                    });
                  }}
                />
                <input
                  className="input-field"
                  placeholder="Link (GitHub, demo, case study…)"
                  value={proj.link}
                  onChange={(e) => {
                    setForm((f) => {
                      const next = [...f.projects];
                      next[pi] = { ...next[pi], link: e.target.value };
                      return { ...f, projects: next };
                    });
                  }}
                />
              </div>
            ))}
          </>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
          {step > 0 && (
            <button type="button" className="btn-outline flex-1 py-3 font-bold" onClick={() => setStep((s) => s - 1)}>
              Back
            </button>
          )}
          {step < 2 ? (
            <button type="button" className="btn-primary flex-1 py-3 font-bold flex items-center justify-center gap-2" onClick={() => setStep((s) => s + 1)}>
              Continue <ArrowRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={submit}
              className="btn-primary flex-1 py-3 font-bold flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="animate-spin" size={20} /> : <><Check size={20} /> Save & browse jobs</>}
            </button>
          )}
        </div>
        <p className="text-center text-sm text-slate-500">
          <Link to="/jobs" className="text-sky-600 font-bold">Skip for now</Link>
        </p>
      </motion.div>
    </div>
  );
};

const Field = ({ label, hint, icon, children }) => (
  <div>
    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
      {icon}
      {label}
    </label>
    {children}
    {hint && <p className="text-[11px] text-slate-400 mt-1.5">{hint}</p>}
  </div>
);

export default CandidateOnboarding;
