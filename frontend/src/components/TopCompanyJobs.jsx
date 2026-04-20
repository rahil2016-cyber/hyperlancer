import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Building2, Briefcase, MapPin, ArrowRight, Loader2 } from 'lucide-react';
import { formatIndiaSalary } from '../utils/jobDisplay';

/**
 * Roles from employers with the most open listings on HyperLancer (GET /jobs/top-companies).
 */
const TopCompanyJobs = ({ jobs = [], loading = false }) => {
  if (loading) {
    return (
      <section
        className="mb-12 rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm"
        aria-label="Jobs by top companies"
      >
        <div className="flex items-center gap-4 text-slate-600">
          <Loader2 className="animate-spin text-amber-600 shrink-0" size={28} />
          <div>
            <p className="font-black text-slate-900 text-lg">Jobs by top companies</p>
            <p className="text-sm font-medium mt-1">Loading roles from high-volume employers…</p>
          </div>
        </div>
      </section>
    );
  }

  if (!jobs.length) {
    return null;
  }

  return (
    <section
      id="top-companies"
      className="mb-12 scroll-mt-24 rounded-3xl border border-amber-100 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/40 p-6 sm:p-10 shadow-sm"
      aria-label="Jobs by top companies"
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-200">
            <Building2 size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Jobs by top companies</h2>
            <p className="text-slate-600 text-sm mt-1 font-medium max-w-xl">
              Employers with the most open roles on HyperLancer right now — one highlighted job per company.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-5 overflow-x-auto pb-2 -mx-1 px-1">
        {jobs.map((job) => (
          <motion.article
            key={job._id}
            whileHover={{ y: -4 }}
            className="min-w-[280px] max-w-[300px] flex flex-col p-6 bg-white border border-amber-100/80 rounded-2xl shadow-sm hover:shadow-md hover:border-amber-200 transition-all group"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-100 px-2 py-0.5 rounded-md">
                Top hirer
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center font-black text-lg text-amber-800 mb-4">
              {job.company?.charAt(0) || '?'}
            </div>
            <h3 className="font-bold text-slate-900 text-lg leading-snug line-clamp-2">{job.title}</h3>
            <p className="text-sm font-semibold text-amber-900 mt-1 line-clamp-1">{job.company}</p>
            <p className="text-sm font-semibold text-slate-800 mt-3">{formatIndiaSalary(job)}</p>

            <div className="space-y-2 mt-4 text-xs text-slate-500 font-semibold">
              <div className="flex items-center gap-2">
                <MapPin size={14} className="text-amber-500 shrink-0" />
                <span className="line-clamp-1">{job.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Briefcase size={14} className="text-amber-500 shrink-0" />
                {job.type}
              </div>
            </div>

            <Link
              to={`/jobs/${String(job._id)}`}
              className="mt-auto pt-5 w-full py-3 bg-amber-50 text-amber-900 font-bold rounded-xl group-hover:bg-amber-600 group-hover:text-white transition-all flex items-center justify-center gap-2 text-sm"
            >
              View job <ArrowRight size={16} />
            </Link>
          </motion.article>
        ))}
      </div>
    </section>
  );
};

export default TopCompanyJobs;
