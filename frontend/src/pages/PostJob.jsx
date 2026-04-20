import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Loader2,
  MapPin,
  IndianRupee,
  ListChecks,
  Sparkles
} from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import { INDUSTRIES } from '../constants/industries';

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Freelance', 'Internship'];

const splitLines = (text) =>
  String(text || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

const splitSkills = (text) =>
  String(text || '')
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

const PostJob = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const defaultCompany = useMemo(
    () => (user?.companyName ? String(user.companyName).trim() : ''),
    [user?.companyName]
  );

  const defaultIndustry = useMemo(
    () => (user?.industry ? String(user.industry).trim() : ''),
    [user?.industry]
  );

  const [form, setForm] = useState({
    title: '',
    company: defaultCompany,
    industry: '',
    location: '',
    type: 'Full-time',
    description: '',
    salaryMin: '',
    salaryMax: '',
    experienceMin: '',
    experienceMax: '',
    skillsText: '',
    requirementsText: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (defaultIndustry && !form.industry) {
      setForm((f) => ({ ...f, industry: defaultIndustry }));
    }
  }, [defaultIndustry, form.industry]);

  const industryOptions = useMemo(() => {
    const set = new Set(INDUSTRIES);
    if (form.industry && !set.has(form.industry)) {
      return [form.industry, ...INDUSTRIES];
    }
    return INDUSTRIES;
  }, [form.industry]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setError('');
  };

  if (user?.isMock) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="card p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 mb-2">Posting requires a full account</h1>
          <p className="text-slate-600 mb-6">
            Demo (mock OTP) sign-in cannot call the hiring API. Register as a recruiter with email and password, or sign in
            with an existing recruiter account, then post your job.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link to="/register" className="btn-primary inline-flex px-6 py-2.5">
              Register as recruiter
            </Link>
            <Link to="/login" className="btn-outline inline-flex px-6 py-2.5">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const requirements = [];
      const expMin = form.experienceMin.trim();
      const expMax = form.experienceMax.trim();
      if (expMin || expMax) {
        if (expMin && expMax) {
          requirements.push(`Experience: ${expMin}–${expMax} years`);
        } else if (expMin) {
          requirements.push(`Experience: ${expMin}+ years`);
        } else {
          requirements.push(`Experience: up to ${expMax} years`);
        }
      }
      requirements.push(...splitLines(form.requirementsText));

      const skills = splitSkills(form.skillsText);
      const salaryMinNum = form.salaryMin.trim() ? Number(form.salaryMin) : null;
      const salaryMaxNum = form.salaryMax.trim() ? Number(form.salaryMax) : null;

      const payload = {
        title: form.title.trim(),
        company: form.company.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        type: form.type,
        skills,
        requirements,
        salary: {
          min: Number.isFinite(salaryMinNum) ? salaryMinNum : null,
          max: Number.isFinite(salaryMaxNum) ? salaryMaxNum : null,
          currency: 'INR'
        },
        status: 'open',
        industry: form.industry.trim()
      };

      const { data } = await api.post('/jobs', payload);
      if (!data.success) throw new Error(data.message || 'Could not post job');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to post job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-sky-600 mb-6"
      >
        <ArrowLeft size={18} /> Back to dashboard
      </Link>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Briefcase className="text-sky-600" size={32} />
            Post a new job
          </h1>
          <p className="text-slate-500 mt-2">
            Same essentials as a typical hiring flow: role, company, location, description, skills, and compensation.
          </p>
        </div>

        <div className="card p-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Job title *</label>
              <input
                type="text"
                required
                className="input-field"
                placeholder="e.g. Senior Full Stack Developer"
                value={form.title}
                onChange={handleChange('title')}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <Building2 size={16} className="text-slate-400" />
                  Company name *
                </label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="As shown to candidates"
                  value={form.company}
                  onChange={handleChange('company')}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <MapPin size={16} className="text-slate-400" />
                  Location *
                </label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="City, state or Remote"
                  value={form.location}
                  onChange={handleChange('location')}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Industry *</label>
              <p className="text-xs text-slate-500 mb-2">Select the sector this role belongs to — same list as company registration.</p>
              <select
                required
                className="input-field w-full appearance-none bg-white cursor-pointer"
                value={form.industry}
                onChange={handleChange('industry')}
              >
                <option value="">Select industry</option>
                {industryOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Employment type *</label>
                <select
                  required
                  className="input-field w-full appearance-none bg-white cursor-pointer"
                  value={form.type}
                  onChange={handleChange('type')}
                >
                  {JOB_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Experience (years)</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="number"
                    min={0}
                    className="input-field flex-1"
                    placeholder="Min"
                    value={form.experienceMin}
                    onChange={handleChange('experienceMin')}
                  />
                  <span className="text-slate-400 font-medium">to</span>
                  <input
                    type="number"
                    min={0}
                    className="input-field flex-1"
                    placeholder="Max"
                    value={form.experienceMax}
                    onChange={handleChange('experienceMax')}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <IndianRupee size={16} className="text-slate-400" />
                Salary range (INR / year, optional)
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="number"
                  min={0}
                  className="input-field flex-1"
                  placeholder="Minimum"
                  value={form.salaryMin}
                  onChange={handleChange('salaryMin')}
                />
                <span className="text-slate-400 font-medium">–</span>
                <input
                  type="number"
                  min={0}
                  className="input-field flex-1"
                  placeholder="Maximum"
                  value={form.salaryMax}
                  onChange={handleChange('salaryMax')}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Job description *</label>
              <textarea
                required
                rows={6}
                className="input-field resize-y min-h-[140px]"
                placeholder="Responsibilities, team context, what success looks like…"
                value={form.description}
                onChange={handleChange('description')}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <Sparkles size={16} className="text-slate-400" />
                Key skills
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Comma-separated, e.g. React, Node.js, PostgreSQL"
                value={form.skillsText}
                onChange={handleChange('skillsText')}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <ListChecks size={16} className="text-slate-400" />
                Additional requirements (one per line)
              </label>
              <textarea
                rows={4}
                className="input-field resize-y min-h-[100px]"
                placeholder="Education, certifications, notice period…"
                value={form.requirementsText}
                onChange={handleChange('requirementsText')}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : 'Publish job'}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default PostJob;
