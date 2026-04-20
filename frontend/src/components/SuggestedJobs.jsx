import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Briefcase, MapPin, ArrowRight, Loader2, UserCircle } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { formatIndiaSalary } from '../utils/jobDisplay';

/**
 * Profile-based job matches (GET /jobs/suggested). Rendered as a dedicated section on /jobs.
 */
const SuggestedJobs = ({ jobs = [], loading = false }) => {
  const { user } = useAuthStore();

  if (!user || user.role !== 'candidate') {
    return (
      <section className="mb-12 rounded-3xl border border-slate-200 bg-slate-50/80 p-6 sm:p-8" aria-label="Profile-based jobs">
        <p className="text-slate-600 text-sm sm:text-base font-medium">
          <Link to="/login" className="text-indigo-600 font-bold hover:underline">
            Sign in as a candidate
          </Link>{' '}
          to see jobs matched to your profile, skills, and preferences.
        </p>
      </section>
    );
  }

  if (user.isMock) {
    return (
      <section
        className="mb-12 rounded-3xl border border-amber-200 bg-amber-50/90 p-6 sm:p-8"
        aria-label="Profile-based jobs"
      >
        <p className="text-amber-950 text-sm font-medium">
          Use a full candidate account (email &amp; password) to load jobs based on your profile.
        </p>
      </section>
    );
  }

  if (loading) {
    return (
      <section
        id="suggested-for-you"
        className="mb-12 scroll-mt-24 rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/40 p-8 sm:p-10 shadow-sm"
        aria-label="Jobs based on your profile"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-slate-600">
          <Loader2 className="animate-spin text-indigo-600 shrink-0" size={28} />
          <div>
            <p className="font-black text-slate-900 text-lg">Jobs based on your profile</p>
            <p className="text-sm font-medium mt-1">Finding roles that fit your skills and preferences…</p>
          </div>
        </div>
      </section>
    );
  }

  if (jobs.length === 0) {
    return (
      <section
        id="suggested-for-you"
        className="mb-12 scroll-mt-24 rounded-3xl border border-dashed border-indigo-200 bg-indigo-50/30 p-8 text-center"
        aria-label="Jobs based on your profile"
      >
        <UserCircle className="mx-auto text-indigo-300 mb-3" size={40} />
        <h2 className="text-lg font-black text-slate-900">Jobs based on your profile</h2>
        <p className="text-slate-600 text-sm mt-2 max-w-md mx-auto">
          We don&apos;t have strong matches yet. Add your title, skills, and preferred locations to get recommendations.
        </p>
        <Link
          to="/onboarding"
          className="mt-5 inline-flex btn-primary px-8 py-3 text-sm font-bold rounded-2xl"
        >
          Complete your profile
        </Link>
      </section>
    );
  }

  return (
    <section
      id="suggested-for-you"
      className="mb-12 scroll-mt-24 rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/50 p-6 sm:p-10 shadow-sm shadow-indigo-100/40"
      aria-label="Jobs based on your profile"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <Sparkles size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Jobs based on your profile</h2>
            <p className="text-slate-600 text-sm mt-1 font-medium max-w-xl">
              Roles selected from your HyperLancer profile — skills, job title, industry, and locations — not just your
              latest search.
            </p>
          </div>
        </div>
        <Link
          to="/profile"
          className="text-sm font-bold text-indigo-600 hover:text-indigo-800 shrink-0 self-start"
        >
          Edit profile
        </Link>
      </div>

      <div className="flex gap-5 overflow-x-auto pb-2 -mx-1 px-1">
        {jobs.map((job) => (
          <motion.article
            key={job._id}
            whileHover={{ y: -4 }}
            className="min-w-[280px] max-w-[300px] flex flex-col p-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-lg hover:border-indigo-200 transition-all group"
          >
            <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center font-black text-lg text-indigo-600 mb-4">
              {job.company?.charAt(0) || '?'}
            </div>
            <h3 className="font-bold text-slate-900 text-lg leading-snug line-clamp-2">{job.title}</h3>
            <p className="text-sm font-semibold text-indigo-700 mt-1 line-clamp-1">{job.company}</p>
            <p className="text-sm font-semibold text-slate-800 mt-3">{formatIndiaSalary(job)}</p>

            <div className="space-y-2 mt-4 text-xs text-slate-500 font-semibold">
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-indigo-400 shrink-0" />
                <span className="line-clamp-1">{job.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Briefcase size={14} className="text-indigo-400 shrink-0" />
                {job.type}
              </div>
            </div>

            <Link
              to={`/jobs/${String(job._id)}`}
              className="mt-auto pt-5 w-full py-3 bg-indigo-50 text-indigo-700 font-bold rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all flex items-center justify-center gap-2 text-sm"
            >
              View job <ArrowRight size={16} />
            </Link>
          </motion.article>
        ))}
      </div>
    </section>
  );
};

export default SuggestedJobs;
