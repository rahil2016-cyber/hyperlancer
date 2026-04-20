import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Briefcase, Filter, ChevronRight, Loader2, X, Sparkles, MessagesSquare } from 'lucide-react';
import SuggestedJobs from '../components/SuggestedJobs';
import TopCompanyJobs from '../components/TopCompanyJobs';
import useAuthStore from '../store/useAuthStore';
import { resolveUploadUrl } from '../utils/resolveUploadUrl';
import {
  isCandidateProfileComplete,
  getCandidateProfileCompletionPercent,
  getProfileEducationHeadline,
  getProfileEducationInstitution
} from '../utils/candidateProfile';
import { ProfileCompletionRing } from '../components/ProfileCompletionRing';
import { formatIndiaSalary } from '../utils/jobDisplay';

function formatProfileRelativeDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const days = Math.floor((Date.now() - d.getTime()) / 864e5);
  if (days < 1) return 'Last updated today';
  if (days === 1) return 'Last updated 1d ago';
  return `Last updated ${days}d ago`;
}

const Jobs = () => {
  const { user } = useAuthStore();
  const [meProfile, setMeProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [bannerData, setBannerData] = useState({
    tagline: 'Featured roles',
    headline: 'Promote your open jobs here',
    subline: '',
    imageUrl: '',
    ctaLabel: 'Post',
    ctaUrl: '/register'
  });
  const [suggestedJobs, setSuggestedJobs] = useState([]);
  const [suggestedLoading, setSuggestedLoading] = useState(true);
  const [topCompanyJobs, setTopCompanyJobs] = useState([]);
  const [topCompanyLoading, setTopCompanyLoading] = useState(true);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/jobs?keyword=${search}&location=${location}`);
      setJobs(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    fetchBanner();
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'candidate' || user.isMock) {
      setMeProfile(null);
      setProfileLoading(false);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      setProfileLoading(true);
      try {
        const res = await api.get('/profiles/me');
        if (!cancelled) setMeProfile(res.data?.data ?? null);
      } catch {
        if (!cancelled) setMeProfile(null);
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== 'candidate' || user.isMock) {
      setSuggestedJobs([]);
      setSuggestedLoading(false);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      setSuggestedLoading(true);
      try {
        const res = await api.get('/jobs/suggested');
        if (!cancelled) setSuggestedJobs(res.data.data || []);
      } catch {
        if (!cancelled) setSuggestedJobs([]);
      } finally {
        if (!cancelled) setSuggestedLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setTopCompanyLoading(true);
      try {
        const res = await api.get('/jobs/top-companies');
        if (!cancelled) setTopCompanyJobs(res.data.data || []);
      } catch {
        if (!cancelled) setTopCompanyJobs([]);
      } finally {
        if (!cancelled) setTopCompanyLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") fetchBanner();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const fetchBanner = async () => {
    try {
      const res = await api.get('/banner/hero');
      if (res.data?.data) {
        setBannerData((prev) => ({ ...prev, ...res.data.data }));
      }
    } catch (err) {
      console.error('Error loading banner data:', err);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchJobs();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-12">
        <h1 className="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">Tinder for job search</h1>
        <p className="text-slate-500 max-w-2xl">
          Browse open roles across India. Sign in as a candidate to see roles suggested from your profile and resume.
        </p>
      </div>

      <NaukriStyleBanner
        bannerData={bannerData}
        user={user}
        meProfile={meProfile}
        profileLoading={profileLoading}
      />

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex flex-col md:flex-row items-center gap-4 mb-8 p-3 bg-white shadow-xl shadow-indigo-100/50 border border-slate-100 rounded-3xl">
        <div className="flex-1 w-full relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search job titles, companies, or keywords" 
            className="w-full pl-12 pr-4 py-4 bg-transparent outline-none text-slate-700 font-medium"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="hidden md:block w-px h-8 bg-slate-100" />
        <div className="flex-1 w-full relative">
          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Location (e.g. Remote, New York)" 
            className="w-full pl-12 pr-4 py-4 bg-transparent outline-none text-slate-700 font-medium"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary py-4 px-10 w-full md:w-auto text-lg">
          Search
        </button>
      </form>

      <SuggestedJobs jobs={suggestedJobs} loading={suggestedLoading} />

      <TopCompanyJobs jobs={topCompanyJobs} loading={topCompanyLoading} />

      <div className="mb-10 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">All listings</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filters Sidebar */}
        <div className="hidden lg:block space-y-8">
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Filter size={18} className="text-indigo-600" /> Filters
            </h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold text-slate-700 mb-3">Job Type</p>
                {['Full-time', 'Part-time', 'Contract', 'Remote'].map(type => (
                  <label key={type} className="flex items-center gap-3 py-1 cursor-pointer group">
                    <input type="checkbox" className="w-5 h-5 rounded border-slate-300 text-indigo-600" />
                    <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors">{type}</span>
                  </label>
                ))}
              </div>
              <div className="pt-4 border-t border-slate-100">
                <p className="text-sm font-semibold text-slate-700 mb-3">Experience Level</p>
                {['Entry Level', 'Mid Level', 'Senior Level', 'Director'].map(level => (
                  <label key={level} className="flex items-center gap-3 py-1 cursor-pointer group">
                    <input type="checkbox" className="w-5 h-5 rounded border-slate-300 text-indigo-600" />
                    <span className="text-sm text-slate-600 group-hover:text-slate-900 transition-colors">{level}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Jobs List */}
        <div className="lg:col-span-3">
          {loading && jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
              <Loader2 className="animate-spin text-indigo-600 mb-4" size={40} />
              <p className="text-slate-500 font-medium font-medium">Finding best matches for you...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {jobs.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                  <p className="text-slate-500">No jobs found matching your criteria.</p>
                </div>
              ) : (
                jobs.map((job, i) => (
                  <motion.div
                    key={job._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="card group hover:scale-[1.01] border-slate-100 hover:border-indigo-200 hover:shadow-xl shadow-indigo-100/20 active:scale-[0.99] transition-all scroll-mt-24"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                      <Link to={`/jobs/${job._id}`} className="flex gap-5 min-w-0 text-left flex-1">
                        <div className="w-16 h-16 bg-white border border-slate-100 rounded-2xl flex items-center justify-center font-bold text-2xl text-indigo-600 shadow-sm shrink-0">
                          {job.company.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                              {job.title}
                            </h3>
                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[10px] font-bold uppercase rounded-md tracking-wider">
                              New
                            </span>
                          </div>
                          <p className="text-slate-600 font-medium mb-3">{job.company}</p>
                          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <MapPin size={16} className="text-slate-300" /> {job.location}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Briefcase size={16} className="text-slate-300" /> {job.type}
                            </span>
                            <span className="font-semibold text-slate-900">{formatIndiaSalary(job)}</span>
                          </div>
                        </div>
                      </Link>
                      <Link
                        to={`/jobs/${job._id}`}
                        className="btn-secondary px-6 font-bold flex items-center gap-2 self-start sm:self-center shrink-0"
                      >
                        View job <ChevronRight size={16} />
                      </Link>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Jobs;

/** Stock photos for Jobs sidebar cards; swap for files in `public/images/` if you prefer local assets */
const JOBS_SIDEBAR_CAREER_IMG =
  'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=960&q=80&auto=format&fit=crop';
const JOBS_SIDEBAR_INTERVIEW_IMG =
  'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=960&q=80&auto=format&fit=crop';

const NaukriStyleBanner = ({ bannerData, user, meProfile, profileLoading }) => {
  const [careerOpen, setCareerOpen] = useState(false);
  const [jobTitleInput, setJobTitleInput] = useState('');
  const [careerLoading, setCareerLoading] = useState(false);
  const [careerRoadmap, setCareerRoadmap] = useState('');
  const [careerSource, setCareerSource] = useState('');
  const [careerError, setCareerError] = useState(null);

  const [interviewOpen, setInterviewOpen] = useState(false);
  const [interviewTitleInput, setInterviewTitleInput] = useState('');
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewContent, setInterviewContent] = useState('');
  const [interviewSource, setInterviewSource] = useState('');
  const [interviewError, setInterviewError] = useState(null);

  const interviewAppRole = user?.role === 'recruiter' ? 'recruiter' : 'candidate';

  const showCandidateCard = user?.role === 'candidate';
  const candidateLoading = showCandidateCard && !user.isMock && profileLoading;
  const mockCandidate = showCandidateCard && user?.isMock;

  const fetchCareerRoadmap = async () => {
    const title = jobTitleInput.trim();
    if (!title) return;
    setCareerLoading(true);
    setCareerError(null);
    try {
      const { data } = await api.post('/ai/career-roadmap', { jobTitle: title });
      if (data.success && data.data?.roadmap) {
        setCareerRoadmap(data.data.roadmap);
        setCareerSource(data.data.source || '');
      } else {
        setCareerError('No roadmap returned. Try again.');
      }
    } catch (err) {
      setCareerError(err.response?.data?.message || 'Could not generate roadmap.');
    } finally {
      setCareerLoading(false);
    }
  };

  const fetchInterviewPrep = async () => {
    setInterviewLoading(true);
    setInterviewError(null);
    try {
      const { data } = await api.post('/ai/interview-prep', {
        appRole: interviewAppRole,
        focusTitle: interviewTitleInput.trim()
      });
      if (data.success && data.data?.content) {
        setInterviewContent(data.data.content);
        setInterviewSource(data.data.source || '');
      } else {
        setInterviewError('No content returned. Try again.');
      }
    } catch (err) {
      setInterviewError(err.response?.data?.message || 'Could not generate interview prep.');
    } finally {
      setInterviewLoading(false);
    }
  };

  return (
    <section className="mb-10 grid grid-cols-1 xl:grid-cols-[230px_1fr_230px] gap-4 xl:items-start">
      <div className="order-2 xl:order-1 bg-white rounded-2xl border border-slate-100 p-4 shadow-sm">
        {showCandidateCard ? (
          <>
            {candidateLoading ? (
              <div className="flex flex-col items-center gap-2 py-6">
                <Loader2 className="animate-spin text-indigo-600" size={28} />
                <p className="text-center text-xs text-slate-500 font-medium">Loading profile…</p>
              </div>
            ) : mockCandidate ? (
              <>
                <div className="relative w-16 h-16 rounded-full bg-slate-100 border border-slate-200 mx-auto mb-3 overflow-hidden flex items-center justify-center text-lg font-black text-indigo-600">
                  {(user.name || 'U').charAt(0)}
                </div>
                <p className="text-center text-sm font-bold text-slate-900">Try HyperLancer</p>
                <p className="text-center text-xs text-slate-500 mt-1">Create an account for saved jobs and a full profile.</p>
                <Link to="/register" className="mt-4 w-full btn-primary py-2.5 text-sm block text-center">
                  Get started
                </Link>
              </>
            ) : (
              <>
                {(() => {
                  const displayPct = meProfile ? getCandidateProfileCompletionPercent(meProfile, user) : 0;
                  const complete = meProfile && isCandidateProfileComplete(meProfile, user);
                  const eduLine = getProfileEducationHeadline(meProfile);
                  const instLine = getProfileEducationInstitution(meProfile);
                  const titleLine = String(meProfile?.title || '').trim();
                  const sum = String(meProfile?.summary || '').trim();
                  const line1 =
                    eduLine ||
                    titleLine ||
                    (sum ? sum.slice(0, 48) + (sum.length > 48 ? '…' : '') : '');
                  const line2 = eduLine ? instLine : '';

                  return (
                    <>
                      <ProfileCompletionRing percent={displayPct}>
                        {user?.avatarUrl ? (
                          <img src={resolveUploadUrl(user.avatarUrl)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-lg font-black text-indigo-600">{(user.name || 'U').charAt(0)}</span>
                        )}
                      </ProfileCompletionRing>
                      <p className="text-center text-sm font-black text-green-600 tabular-nums -mt-0.5 mb-2">{displayPct}%</p>
                      <p className="text-center text-[15px] font-black text-slate-900 leading-tight px-0.5 line-clamp-2">
                        {user?.name || 'Candidate'}
                      </p>
                      {line1 ? (
                        <p className="text-center text-xs text-slate-700 font-semibold mt-2 leading-snug line-clamp-2 px-0.5">
                          {line1}
                        </p>
                      ) : null}
                      {line2 ? (
                        <p className="text-center text-xs text-slate-500 mt-0.5 line-clamp-2 px-0.5">{line2}</p>
                      ) : null}
                      {meProfile?.updatedAt ? (
                        <p className="text-center text-[11px] text-slate-400 mt-2 font-medium">
                          {formatProfileRelativeDate(meProfile.updatedAt)}
                        </p>
                      ) : null}

                      {complete ? (
                        <Link
                          to="/profile"
                          className="mt-4 block text-center text-xs font-bold text-sky-600 hover:text-sky-800 hover:underline"
                        >
                          View profile
                        </Link>
                      ) : (
                        <>
                          <p className="text-center text-[11px] text-slate-500 mt-3 font-medium px-1">
                            Add details for better job matches
                          </p>
                          <Link to="/onboarding" className="mt-2 w-full btn-primary py-2.5 text-sm block text-center">
                            Complete profile
                          </Link>
                        </>
                      )}
                    </>
                  );
                })()}
              </>
            )}
            <div className="mt-5 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 border border-slate-100">
                <p className="text-xs text-slate-500">Searches</p>
                <p className="font-black text-slate-900">17</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 border border-slate-100">
                <p className="text-xs text-slate-500">Actions</p>
                <p className="font-black text-slate-900">5</p>
              </div>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm font-bold text-slate-900 text-center">
              {user ? 'Find talent or post roles' : 'Sign in to personalize'}
            </p>
            <p className="text-xs text-slate-500 mt-2 text-center">
              {user ? 'Open your dashboard to manage jobs.' : 'Save searches and apply faster.'}
            </p>
            <Link
              to={user ? '/dashboard' : '/login'}
              className="mt-4 w-full btn-primary py-2.5 text-sm block text-center"
            >
              {user ? 'Dashboard' : 'Log in'}
            </Link>
          </>
        )}
      </div>

      <div className="order-1 xl:order-2 bg-white rounded-2xl border border-slate-100 p-2.5 sm:p-3 shadow-sm">
        {bannerData.imageUrl ? (
          <div className="relative w-full min-h-[180px] sm:min-h-[300px] md:min-h-[360px] max-h-[min(56vh,560px)] rounded-2xl overflow-hidden border border-slate-100 bg-slate-950">
            <img
              src={toAbsoluteBannerImage(bannerData.imageUrl)}
              alt=""
              className="absolute inset-0 w-full h-full object-contain sm:object-cover object-center"
            />
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden min-h-[140px] bg-gradient-to-r from-fuchsia-500 to-orange-400 relative p-5 text-white flex flex-col justify-center">
            <p className="text-xs font-black uppercase tracking-wider">{bannerData.tagline}</p>
            <p className="text-lg sm:text-xl font-black mt-1">{bannerData.headline}</p>
            {bannerData.ctaLabel ? (
              <span className="mt-4 self-start px-4 py-2 rounded-xl bg-slate-900/80 text-xs font-black">{bannerData.ctaLabel}</span>
            ) : null}
          </div>
        )}
      </div>

      <div className="order-3 space-y-4 min-w-0">
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="relative h-[132px] sm:h-[148px] overflow-hidden bg-slate-200">
            <img
              src={JOBS_SIDEBAR_CAREER_IMG}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-center"
              loading="lazy"
              decoding="async"
            />
            <div
              className="absolute inset-0 bg-gradient-to-br from-amber-500/65 via-orange-400/40 to-amber-600/25"
              aria-hidden
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" aria-hidden />
          </div>
          <div className="p-3">
            <p className="text-base font-black text-slate-900">Career guide</p>
            <p className="text-sm text-slate-500 mt-1">Get a personalised learning roadmap for the role you want.</p>
            <button
              type="button"
              onClick={() => {
                setCareerOpen(true);
                setCareerError(null);
              }}
              className="mt-3 text-blue-600 font-bold text-sm hover:text-blue-800"
            >
              Read more
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="relative h-[132px] sm:h-[148px] overflow-hidden bg-slate-200">
            <img
              src={JOBS_SIDEBAR_INTERVIEW_IMG}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-center"
              loading="lazy"
              decoding="async"
            />
            <div
              className="absolute inset-0 bg-gradient-to-br from-violet-600/60 via-purple-500/40 to-indigo-600/30"
              aria-hidden
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" aria-hidden />
          </div>
          <div className="p-3">
            <p className="text-base font-black text-slate-900">AI Interview preparation</p>
            <p className="text-sm text-slate-500 mt-1">
              {interviewAppRole === 'recruiter'
                ? 'Screening questions and what strong answers look like for roles you hire.'
                : 'Common questions and sample answers tailored to the role you target.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setInterviewOpen(true);
                setInterviewError(null);
                setInterviewTitleInput(
                  String(meProfile?.title || '').trim() || jobTitleInput.trim()
                );
              }}
              className="mt-3 text-indigo-600 font-bold text-sm hover:text-indigo-800"
            >
              Get questions &amp; answers
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {careerOpen && (
          <motion.div
            className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCareerOpen(false)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[88vh] overflow-hidden flex flex-col border border-slate-100"
            >
              <div className="p-5 border-b border-slate-100 flex justify-between gap-3 items-start shrink-0">
                <div>
                  <p className="text-xs font-black text-amber-600 uppercase tracking-widest flex items-center gap-1.5">
                    <Sparkles size={14} /> Career roadmap
                  </p>
                  <h3 className="text-lg font-black text-slate-900 mt-1">What should you learn?</h3>
                  <p className="text-sm text-slate-500 mt-1">Type the job or role title — we will suggest what to learn next.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCareerOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close"
                >
                  <X size={22} />
                </button>
              </div>
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    className="input-field flex-1"
                    placeholder="e.g. Junior Data Analyst, HR Executive"
                    value={jobTitleInput}
                    onChange={(e) => setJobTitleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        fetchCareerRoadmap();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={fetchCareerRoadmap}
                    disabled={careerLoading || !jobTitleInput.trim()}
                    className="btn-primary px-6 py-3 font-bold rounded-xl shrink-0 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {careerLoading ? <Loader2 className="animate-spin" size={20} /> : null}
                    Get roadmap
                  </button>
                </div>
                {careerError ? (
                  <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{careerError}</p>
                ) : null}
                {careerRoadmap ? (
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
                      {careerSource === 'openai' || careerSource === 'openrouter'
                        ? 'AI-generated roadmap'
                        : 'Suggested roadmap'}
                    </p>
                    <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans leading-relaxed">{careerRoadmap}</pre>
                  </div>
                ) : (
                  !careerLoading && (
                    <p className="text-xs text-slate-400 font-medium">
                      Tip: set <code className="text-slate-600">OPENAI_API_KEY</code> in the server <code className="text-slate-600">.env</code> for fuller AI answers; otherwise you still get a practical India-focused plan.
                    </p>
                  )
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {interviewOpen && (
          <motion.div
            className="fixed inset-0 z-[201] flex items-end sm:items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInterviewOpen(false)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[88vh] overflow-hidden flex flex-col border border-slate-100"
            >
              <div className="p-5 border-b border-slate-100 flex justify-between gap-3 items-start shrink-0">
                <div>
                  <p className="text-xs font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1.5">
                    <MessagesSquare size={14} /> AI Interview preparation
                  </p>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    {interviewAppRole === 'recruiter' ? 'Questions to ask candidates' : 'Questions you may face'}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    {interviewAppRole === 'recruiter'
                      ? 'Tailored to the role you are hiring for. Add a title for sharper questions.'
                      : 'Common questions with sample answers. Add a target role for more relevant prep.'}
                  </p>
                  <p className="mt-2 inline-flex items-center rounded-full bg-indigo-50 text-indigo-800 text-[11px] font-black uppercase tracking-wide px-3 py-1">
                    {interviewAppRole === 'recruiter' ? 'Hiring / recruiter view' : 'Job seeker view'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInterviewOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close"
                >
                  <X size={22} />
                </button>
              </div>
              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    className="input-field flex-1"
                    placeholder={
                      interviewAppRole === 'recruiter'
                        ? 'e.g. Senior React Developer, Sales Manager'
                        : 'e.g. Product Analyst, Graduate Engineer Trainee'
                    }
                    value={interviewTitleInput}
                    onChange={(e) => setInterviewTitleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        fetchInterviewPrep();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={fetchInterviewPrep}
                    disabled={interviewLoading}
                    className="btn-primary px-6 py-3 font-bold rounded-xl shrink-0 flex items-center justify-center gap-2 disabled:opacity-50 bg-indigo-600 hover:bg-indigo-700 border-0"
                  >
                    {interviewLoading ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={18} />}
                    Generate
                  </button>
                </div>
                {interviewError ? (
                  <p className="text-sm font-medium text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{interviewError}</p>
                ) : null}
                {interviewContent ? (
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
                      {interviewSource === 'openai' || interviewSource === 'openrouter'
                        ? 'AI-generated prep'
                        : 'Suggested prep'}
                    </p>
                    <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans leading-relaxed">{interviewContent}</pre>
                  </div>
                ) : (
                  !interviewLoading && (
                    <p className="text-xs text-slate-400 font-medium">
                      {interviewAppRole === 'recruiter'
                        ? 'Recruiters see screening prompts and what to listen for. Set OPENAI_API_KEY on the server for richer AI output.'
                        : 'Candidates see typical questions with concise sample answers. Set OPENAI_API_KEY on the server for fuller AI output.'}
                    </p>
                  )
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

const toAbsoluteBannerImage = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const backendBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
  return `${backendBase}${url.startsWith('/') ? '' : '/'}${url}`;
};

