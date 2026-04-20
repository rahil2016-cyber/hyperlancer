import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import api from '../services/api';
import { motion } from 'framer-motion';
import { Users, Plus, ChevronRight, MapPin, Clock } from 'lucide-react';
import RecruiterApplicantsPanel from '../components/RecruiterApplicantsPanel';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [data, setData] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, active: 0 });
  const [applicantsJob, setApplicantsJob] = useState(null);

  useEffect(() => {
    if (user?.role !== 'recruiter') {
      setApplicantsJob(null);
    }
  }, [user?.role]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (user.role === 'recruiter') {
          const res = await api.get('/jobs/my-jobs');
          const jobs = res.data.data || [];
          setData(jobs);
          const totalApps = jobs.reduce((sum, j) => sum + (Number(j.applicantCount) || 0), 0);
          setStats({
            total: jobs.length,
            pending: totalApps,
            active: jobs.filter((j) => j.status === 'open').length
          });
        } else {
          // Candidates see applications or suggested jobs
          const res = await api.get('/jobs');
          setData(res.data.data);
          setStats({ total: res.data.data.length, pending: 0, active: res.data.data.length });
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [user]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Welcome, {user.name} 👋</h1>
          <p className="text-slate-500 mt-1">Here's what's happening with your {user.role === 'recruiter' ? 'hiring' : 'career'} today.</p>
        </div>
        {user.role === 'recruiter' && (
          <button
            type="button"
            onClick={() => navigate('/post-job')}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={20} /> Post New Job
          </button>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
        <div className="card border-l-4 border-l-sky-600">
          <p className="text-slate-500 text-sm font-medium">Total {user.role === 'recruiter' ? 'Job Postings' : 'Jobs Available'}</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.total}</p>
        </div>
        <div className="card border-l-4 border-l-blue-500">
          <p className="text-slate-500 text-sm font-medium">
            {user.role === 'recruiter' ? 'Total applications' : 'Pending Applications'}
          </p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{stats.pending}</p>
        </div>
        <div className="card border-l-4 border-l-emerald-500">
          <p className="text-slate-500 text-sm font-medium">Active Conversations</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">5</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            {user.role === 'recruiter' ? 'Your Recent Postings' : 'Recommended Jobs'}
            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded-full">New</span>
          </h2>

          <div className="space-y-4">
            {data.map((item, i) => (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="card group hover:border-sky-200 transition-colors"
              >
                <div className="flex gap-4 min-w-0">
                  <div className="w-12 h-12 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center font-bold text-sky-600 shrink-0">
                    {item.company.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-slate-900 group-hover:text-sky-600 transition-colors">{item.title}</h3>
                    <p className="text-sm text-slate-600">{item.company}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin size={14} /> {item.location}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={14} /> {item.type}
                      </span>
                      {user.role === 'recruiter' ? (
                        <span className="flex items-center gap-1 font-semibold text-sky-700">
                          <Users size={14} />
                          {Number(item.applicantCount) || 0} applicant
                          {(Number(item.applicantCount) || 0) === 1 ? '' : 's'}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  {user.role !== 'recruiter' ? (
                    <ChevronRight className="text-slate-300 group-hover:text-sky-400 mt-2 shrink-0 hidden sm:block" />
                  ) : null}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {user.role === 'recruiter' ? (
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-24 space-y-4">
              <div className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-b from-indigo-50/90 to-white p-5 shadow-sm shadow-indigo-100/40">
                <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Users className="text-indigo-600 shrink-0" size={22} />
                  Applicants
                </h2>
                <p className="text-sm text-slate-600 mt-1 font-medium leading-snug">
                  Review candidates and resumes for each role — pick a job below.
                </p>
              </div>
              <div className="card border-indigo-100 p-0 overflow-hidden">
                <div className="px-4 py-3 bg-indigo-600/5 border-b border-indigo-100">
                  <p className="text-xs font-black uppercase tracking-wider text-indigo-800">By job listing</p>
                </div>
                <ul className="divide-y divide-slate-100 max-h-[min(70vh,32rem)] overflow-y-auto">
                  {data.length === 0 ? (
                    <li className="p-6 text-sm text-slate-500 text-center font-medium">Post a job to receive applicants.</li>
                  ) : (
                    data.map((job) => {
                      const n = Number(job.applicantCount) || 0;
                      return (
                        <li key={`applicants-${job._id}`}>
                          <button
                            type="button"
                            onClick={() => setApplicantsJob(job)}
                            className="w-full text-left p-4 hover:bg-indigo-50/60 transition-colors flex items-start gap-3 group"
                          >
                            <div className="w-10 h-10 rounded-xl bg-white border border-indigo-100 flex items-center justify-center font-bold text-indigo-600 shrink-0 text-sm">
                              {job.company?.charAt(0) || '?'}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-slate-900 text-sm leading-snug group-hover:text-indigo-700 line-clamp-2">
                                {job.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-0.5 truncate">{job.company}</p>
                              <div className="flex items-center justify-between gap-2 mt-2">
                                <span
                                  className={`text-[11px] font-black uppercase tracking-wide px-2 py-0.5 rounded-md ${
                                    n > 0 ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {n} {n === 1 ? 'applicant' : 'applicants'}
                                </span>
                                <span className="text-xs font-bold text-indigo-600 flex items-center gap-0.5 shrink-0">
                                  View
                                  <ChevronRight size={14} />
                                </span>
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-1">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Recent Messages</h2>
            <div className="card p-0 overflow-hidden">
              {[1, 2, 3].map((m) => (
                <div
                  key={m}
                  className="p-4 border-b border-slate-50 flex items-center gap-3 hover:bg-slate-50 cursor-pointer transition-colors last:border-0"
                >
                  <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center font-bold text-sky-600">
                    {m === 1 ? 'JD' : m === 2 ? 'AS' : 'RK'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <p className="text-sm font-bold text-slate-900 truncate">John Doe</p>
                      <span className="text-[10px] text-slate-400 font-medium">12:45 PM</span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      Hey, I&apos;ve reviewed your application and would like to...
                    </p>
                  </div>
                </div>
              ))}
              <div className="p-3 bg-slate-50 text-center">
                <button type="button" className="text-xs font-bold text-sky-600 hover:text-sky-700">
                  View All Messages
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {user.role === 'recruiter' ? (
        <RecruiterApplicantsPanel
          job={applicantsJob}
          open={!!applicantsJob}
          onClose={() => setApplicantsJob(null)}
        />
      ) : null}
    </div>
  );
};

export default Dashboard;
