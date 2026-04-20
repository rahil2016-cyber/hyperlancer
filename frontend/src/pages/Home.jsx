import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import {
  MessageSquare, ShieldCheck, Users, ArrowRight,
  Star, Zap, TrendingUp, CheckCircle2, ChevronRight,
  MapPin, Briefcase, Clock, Send, Sparkles
} from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import FeaturedBanner from '../components/FeaturedBanner';
import HeroFeaturedAd from '../components/HeroFeaturedAd';

// ─── Animation variants ───────────────────────────────────────────────────────
const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1], delay }
  })
};

const fadeIn = {
  hidden: { opacity: 0 },
  visible: (delay = 0) => ({
    opacity: 1,
    transition: { duration: 0.5, delay }
  })
};

// ─── Realtime Activity Feed ───────────────────────────────────────────────────
const LiveActivityFeed = () => {
  const [activities, setActivities] = useState([]);
  
  const names = ['Alex', 'Sarah', 'Jordan', 'Emma', 'Liam', 'Olivia', 'Noah', 'Ava'];
  const actions = ['just logged in', 'joined as a Recruiter', 'applied for a Sales role', 'hired a Designer', 'updated their profile'];

  useEffect(() => {
    const interval = setInterval(() => {
      const newActivity = {
        id: Date.now(),
        name: names[Math.floor(Math.random() * names.length)],
        action: actions[Math.floor(Math.random() * actions.length)],
        time: 'just now'
      };
      
      setActivities(prev => [newActivity, ...prev].slice(0, 3));
      
      setTimeout(() => {
        setActivities(prev => prev.filter(a => a.id !== newActivity.id));
      }, 5000);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden sm:flex fixed bottom-4 sm:bottom-6 left-3 sm:left-6 z-50 flex-col gap-2.5 sm:gap-3 pointer-events-none max-w-[calc(100vw-1.5rem)]">
      <AnimatePresence>
        {activities.map(activity => (
          <motion.div
            key={activity.id}
            initial={{ opacity: 0, x: -40, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -20, scale: 0.9 }}
            className="glass px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-sky-100/50"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold">
              {activity.name.charAt(0)}
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-900">
                {activity.name} <span className="font-medium text-slate-500">{activity.action}</span>
              </p>
              <p className="text-[9px] text-sky-500 font-bold uppercase tracking-wider mt-0.5 flex items-center gap-1">
                <span className="w-1 h-1 bg-sky-500 rounded-full animate-pulse" /> Real-time
              </p>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// ─── Mock UI: Job Card ────────────────────────────────────────────────────────
const MockJobCard = ({ title, company, location, salary, tag, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, x: 30 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex items-start gap-4"
  >
    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-100 to-blue-100 flex items-center justify-center font-black text-sky-700 text-lg shrink-0">
      {company.charAt(0)}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-900 leading-tight">{title}</p>
          <p className="text-xs text-slate-500 mt-0.5">{company}</p>
        </div>
        {tag && (
          <span className="shrink-0 px-2 py-0.5 bg-sky-50 text-sky-600 text-[10px] font-bold rounded-lg border border-sky-100">{tag}</span>
        )}
      </div>
      <div className="flex items-center gap-3 mt-2.5 text-[11px] text-slate-400 font-medium">
        <span className="flex items-center gap-1"><MapPin size={11} /> {location}</span>
        <span className="flex items-center gap-1"><Briefcase size={11} /> {salary}</span>
      </div>
    </div>
  </motion.div>
);

// ─── Mock UI: Chat Bubble ─────────────────────────────────────────────────────
const MockChatBubble = ({ text, isMe, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9, y: 10 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ delay, duration: 0.4 }}
    className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
  >
    <div
      className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-xs font-medium leading-relaxed shadow-sm ${
        isMe
          ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white rounded-tr-sm'
          : 'bg-white text-slate-700 border border-slate-100 rounded-tl-sm'
      }`}
    >
      {text}
    </div>
  </motion.div>
);

// ─── Hero Mock Panel ──────────────────────────────────────────────────────────
const HeroMockPanel = () => (
  <div className="relative w-full max-w-md mx-auto lg:max-w-none">

    {/* Glow rings */}
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-sky-400/20 rounded-full blur-3xl pointer-events-none" />
    <div className="absolute top-1/4 right-8 w-40 h-40 bg-blue-400/15 rounded-full blur-2xl pointer-events-none" />

    {/* Main job card panel */}
    <div className="animate-float relative z-10 bg-white/70 backdrop-blur-xl border border-slate-200/80 rounded-3xl p-5 shadow-2xl shadow-sky-100/40">
      <HeroFeaturedAd />
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-bold text-slate-900">Top Matches For You</p>
        <span className="flex items-center gap-1 text-[11px] text-sky-600 font-bold">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse-glow" /> Live
        </span>
      </div>
      <div className="space-y-3">
        <MockJobCard title="Key Account Manager" company="TCS" location="Bengaluru" salary="₹18–24 LPA" tag="New" delay={0.3} />
        <MockJobCard title="Product Designer" company="Razorpay" location="Bengaluru" salary="₹22–30 LPA" tag="Hot" delay={0.5} />
        <MockJobCard title="Senior Software Engineer" company="Infosys" location="Hyderabad" salary="₹28–38 LPA" delay={0.7} />
      </div>
    </div>

    {/* Floating chat card */}
    <div className="animate-float-reverse absolute -bottom-14 -left-6 z-20 w-64 bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-4 shadow-xl shadow-slate-200/60">
      <div className="flex items-center gap-2.5 mb-3 pb-3 border-b border-slate-100">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-500 to-blue-500 flex items-center justify-center text-white font-bold text-xs">S</div>
        <div>
          <p className="text-xs font-bold text-slate-900">Sarah (Stripe)</p>
          <span className="flex items-center gap-1 text-[10px] text-emerald-500 font-semibold"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block" /> Online</span>
        </div>
      </div>
      <div className="space-y-2">
        <MockChatBubble text="Hi! Your profile is very impressive 👋" isMe={false} delay={0.6} />
        <MockChatBubble text="Thank you! I'd love to discuss the role." isMe={true} delay={0.9} />
      </div>
      <div className="mt-2 flex items-center gap-2 pt-2.5 border-t border-slate-50">
        <div className="flex-1 h-6 rounded-lg bg-slate-50 border border-slate-100" />
        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-sky-600 to-blue-600 flex items-center justify-center">
          <ArrowRight size={12} className="text-white" />
        </div>
      </div>
    </div>

    {/* Floating stat badge */}
    <div className="absolute -top-5 -right-4 z-20 bg-white rounded-2xl px-4 py-3 shadow-xl border border-slate-100 flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
        <TrendingUp size={18} className="text-emerald-500" />
      </div>
      <div>
        <p className="text-[11px] text-slate-500 font-medium">This Month</p>
        <p className="text-sm font-black text-slate-900">+2,400 Hires</p>
      </div>
    </div>

  </div>
);

// ─── Feature Card ─────────────────────────────────────────────────────────────
const FeatureCard = ({ icon, title, description, gradient, delay }) => (
  <motion.div
    variants={fadeUp}
    custom={delay}
    className="feature-card group"
  >
    <div className={`w-14 h-14 rounded-2xl ${gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
      {icon}
    </div>
    <h3 className="text-xl font-bold text-slate-900 mb-3 group-hover:text-sky-700 transition-colors">{title}</h3>
    <p className="text-slate-500 leading-relaxed text-[15px]">{description}</p>
    <div className="mt-6 flex items-center gap-1.5 text-sm font-semibold text-sky-600 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0 duration-300">
      Learn more <ChevronRight size={16} />
    </div>
  </motion.div>
);

// ─── Stat Item ────────────────────────────────────────────────────────────────
const StatItem = ({ value, label }) => (
  <div className="text-center">
    <p className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">{value}</p>
    <p className="text-slate-500 text-sm font-semibold mt-1">{label}</p>
  </div>
);

// ─── Real Job Card ────────────────────────────────────────────────────────────
const RealJobCard = ({ title, company, location, salary, type, tags, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ delay, duration: 0.5 }}
    className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:border-sky-200 transition-all group cursor-default"
  >
    <div className="flex justify-between items-start mb-4">
      <div className="flex gap-4">
        <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center font-bold text-sky-600 text-xl group-hover:scale-110 transition-transform">
          {company.charAt(0)}
        </div>
        <div>
          <h4 className="font-bold text-slate-900 group-hover:text-sky-600 transition-colors">{title}</h4>
          <p className="text-sm text-slate-500 font-medium">{company}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 justify-end">
        {tags.map(tag => (
          <span key={tag} className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
            tag === 'New' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
            tag === 'Hot' ? 'bg-orange-50 text-orange-600 border border-orange-100' :
            'bg-sky-50 text-sky-600 border border-sky-100'
          }`}>
            {tag}
          </span>
        ))}
      </div>
    </div>
    <div className="flex items-center gap-4 text-xs text-slate-400 font-medium mb-6">
      <span className="flex items-center gap-1"><MapPin size={14} /> {location}</span>
      <span className="flex items-center gap-1"><Clock size={14} /> {type}</span>
      <span className="flex items-center gap-1 font-bold text-slate-600">{salary}</span>
    </div>
    <button className="w-full py-2.5 bg-slate-50 text-slate-900 font-bold rounded-xl border border-slate-200 hover:bg-sky-600 hover:text-white hover:border-sky-600 transition-all">
      Apply Now
    </button>
  </motion.div>
);

// ─── Main Home Page ───────────────────────────────────────────────────────────
const Home = () => {
  const featuresRef = useRef(null);
  const featuresInView = useInView(featuresRef, { once: true, margin: '-80px' });
  const [onlineCount, setOnlineCount] = useState(1240);

  useEffect(() => {
    const interval = setInterval(() => {
      setOnlineCount(prev => prev + Math.floor(Math.random() * 5) - 2);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="overflow-x-hidden selection:bg-sky-100 selection:text-sky-900">
      <LiveActivityFeed />

      {/* ================================================================= */}
      {/* HERO SECTION                                                        */}
      {/* ================================================================= */}
      <section className="hero-gradient min-h-[86vh] sm:min-h-[92vh] flex items-center relative overflow-hidden">

        {/* Decorative elements */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-sky-100/40 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-100/30 rounded-full blur-[120px]" />
        </div>

        {/* Decorative grid */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'linear-gradient(#0ea5e9 1px, transparent 1px), linear-gradient(90deg, #0ea5e9 1px, transparent 1px)',
            backgroundSize: '80px 80px'
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 w-full relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center">

            {/* ── Left: Copy ── */}
            <div>
              {/* Badge */}
              <motion.div variants={fadeIn} custom={0} initial="hidden" animate="visible">
                <span className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 mb-6 sm:mb-8 text-xs sm:text-sm font-bold text-sky-700 bg-sky-50 border border-sky-100 rounded-full shadow-sm">
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                  </span>
                  {onlineCount.toLocaleString()} users online right now
                </span>
              </motion.div>

              {/* Headline */}
              <motion.h1
                variants={fadeUp}
                custom={0.1}
                initial="hidden"
                animate="visible"
                className="text-4xl sm:text-6xl xl:text-8xl font-black tracking-tight leading-[0.98] sm:leading-[0.95] text-slate-900"
              >
                Tinder For{' '}
                <span className="relative inline-block mt-2">
                  <span className="gradient-text">Job Search</span>
                  <svg className="absolute -bottom-4 left-0 w-full" viewBox="0 0 300 12" fill="none" preserveAspectRatio="none">
                    <path d="M2 10 Q75 2 150 8 Q225 14 298 6" stroke="#0ea5e9" strokeWidth="4" strokeLinecap="round" fill="none"/>
                  </svg>
                </span>
              </motion.h1>

              {/* Subtext */}
              <motion.p
                variants={fadeUp}
                custom={0.2}
                initial="hidden"
                animate="visible"
                className="mt-7 sm:mt-10 text-base sm:text-xl text-slate-600 leading-relaxed max-w-lg font-medium"
              >
                HyperLancer is the modern workspace where companies find, chat, and hire <strong className="text-slate-900 font-bold">talent for every kind of role</strong>—from sales and operations to design, finance, and tech—in real-time.
              </motion.p>

              {/* CTA Buttons */}
              <motion.div
                variants={fadeUp}
                custom={0.3}
                initial="hidden"
                animate="visible"
                className="mt-8 sm:mt-12 flex flex-col sm:flex-row items-center gap-3 sm:gap-4"
              >
                <Link to="/register" className="btn-gradient text-base sm:text-lg px-7 sm:px-10 py-3.5 sm:py-5 flex items-center gap-3 group w-full sm:w-auto justify-center">
                  Get Started for Free
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link to="/jobs" className="btn-outline text-base sm:text-lg px-7 sm:px-10 py-3.5 sm:py-5 flex items-center gap-3 w-full sm:w-auto justify-center">
                  <Briefcase size={20} />
                  Browse Jobs
                </Link>
              </motion.div>

              {/* Trust Indicators */}
              <motion.div
                variants={fadeUp}
                custom={0.45}
                initial="hidden"
                animate="visible"
                className="mt-10 sm:mt-14 pt-6 sm:pt-8 border-t border-slate-100 flex flex-wrap items-center gap-5 sm:gap-8"
              >
                <div className="flex items-center gap-2 text-sm text-slate-400 font-bold">
                  <CheckCircle2 size={18} className="text-sky-500" />
                  NO MIDDLEMAN
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400 font-bold">
                  <CheckCircle2 size={18} className="text-sky-500" />
                  REAL-TIME CHAT
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-400 font-bold">
                  <CheckCircle2 size={18} className="text-sky-500" />
                  ZERO FEES
                </div>
              </motion.div>
            </div>

            {/* ── Right: Mock UI ── */}
            <motion.div
              variants={fadeIn}
              custom={0.3}
              initial="hidden"
              animate="visible"
              className="relative hidden lg:block"
            >
              <HeroMockPanel />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* STATS STRIP                                                         */}
      {/* ================================================================= */}
      <section className="bg-white py-12 sm:py-16 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-12">
            <StatItem value="15k+" label="Active Jobs" />
            <StatItem value="250k+" label="Professionals" />
            <StatItem value="12min" label="Avg. Response Time" />
            <StatItem value="₹0" label="Platform Fees" />
          </div>
        </div>
      </section>
      
      <FeaturedBanner />

      {/* ================================================================= */}
      {/* FEATURED JOBS                                                       */}
      {/* ================================================================= */}
      <section className="py-28 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
            <div className="max-w-2xl">
              <span className="text-sky-600 font-black text-xs uppercase tracking-widest mb-4 block">Newest Opportunities</span>
              <h2 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">
                Latest roles for <span className="text-sky-600 underline decoration-sky-100 decoration-8 underline-offset-4">you</span>
              </h2>
            </div>
            <Link to="/jobs" className="flex items-center gap-2 text-sky-600 font-bold hover:gap-3 transition-all group">
              View all 2,400+ jobs <ArrowRight size={18} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <RealJobCard
              title="Senior Frontend Engineer"
              company="Flipkart"
              location="Bengaluru"
              type="Full-time"
              salary="₹35–48 LPA"
              tags={['New', 'Remote']}
              delay={0}
            />
            <RealJobCard
              title="Enterprise Sales Manager"
              company="Zoho"
              location="Chennai"
              type="Full-time"
              salary="₹22–32 LPA + incentives"
              tags={['Hot']}
              delay={0.1}
            />
            <RealJobCard
              title="Product Designer"
              company="Swiggy"
              location="Bengaluru"
              type="Contract"
              salary="₹18–26 LPA"
              tags={['Design']}
              delay={0.2}
            />
            <RealJobCard
              title="Financial Analyst"
              company="HDFC Bank"
              location="Mumbai"
              type="Full-time"
              salary="₹12–18 LPA"
              tags={['High Growth']}
              delay={0.3}
            />
            <RealJobCard
              title="HR Business Partner"
              company="Wipro"
              location="Pune"
              type="Full-time"
              salary="₹15–22 LPA"
              tags={['New']}
              delay={0.4}
            />
            <RealJobCard
              title="Supply Chain Executive"
              company="Delhivery"
              location="Gurugram"
              type="Full-time"
              salary="₹8–12 LPA"
              tags={['Remote']}
              delay={0.5}
            />
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* HOW IT WORKS                                                        */}
      {/* ================================================================= */}
      <section className="bg-slate-50 py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            className="text-center max-w-2xl mx-auto mb-20"
          >
            <motion.p variants={fadeUp} custom={0} className="text-sm font-bold text-sky-600 uppercase tracking-widest mb-4">
              How It Works
            </motion.p>
            <motion.h2 variants={fadeUp} custom={0.1} className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Your career journey,{' '}
              <span className="gradient-text">simplified</span>
            </motion.h2>
            <motion.p variants={fadeUp} custom={0.2} className="mt-6 text-lg text-slate-500 leading-relaxed">
              From profile creation to first message in minutes, not days.
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Connecting line (desktop) */}
            <div className="hidden md:block absolute top-10 left-[calc(16.66%+24px)] right-[calc(16.66%+24px)] h-px bg-gradient-to-r from-sky-200 via-blue-200 to-sky-200" />

            {[
              {
                step: '01',
                title: 'Build Your Profile',
                desc: 'Add skills, experience, and a resume link. Our AI highlights your strongest attributes for recruiters.',
                color: 'from-sky-500 to-blue-600'
              },
              {
                step: '02',
                title: 'Discover Opportunities',
                desc: "Browse AI-matched jobs or let companies find you. Filter by role, salary, location, and more.",
                color: 'from-blue-500 to-indigo-600'
              },
              {
                step: '03',
                title: 'Chat & Get Hired',
                desc: 'Chat in real-time with hiring managers. No email delays — decisions happen at the speed of conversation.',
                color: 'from-indigo-600 to-sky-600'
              }
            ].map((item, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="text-center relative"
              >
                <div className={`mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white font-black text-xl mb-6 shadow-xl`}>
                  {item.step}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{item.title}</h3>
                <p className="text-slate-500 leading-relaxed text-[15px]">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* FEATURES SECTION                                                    */}
      {/* ================================================================= */}
      <section ref={featuresRef} className="bg-white py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            animate={featuresInView ? 'visible' : 'hidden'}
            className="text-center max-w-2xl mx-auto mb-20"
          >
            <motion.p variants={fadeUp} custom={0} className="text-sm font-bold text-sky-600 uppercase tracking-widest mb-4">
              Platform Features
            </motion.p>
            <motion.h2 variants={fadeUp} custom={0.1} className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Built for the way talent{' '}
              <span className="gradient-text">works today</span>
            </motion.h2>
          </motion.div>

          <motion.div
            initial="hidden"
            animate={featuresInView ? 'visible' : 'hidden'}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            <FeatureCard
              delay={0.1}
              gradient="bg-gradient-to-br from-sky-500 to-blue-600"
              icon={<MessageSquare size={26} className="text-white" />}
              title="Instant Real-Time Chat"
              description="Talk directly with recruiters or candidates the moment there's interest. Typing indicators, online status, and zero email lag — just real conversation."
            />
            <FeatureCard
              delay={0.2}
              gradient="bg-gradient-to-br from-blue-500 to-sky-600"
              icon={<Users size={26} className="text-white" />}
              title="AI-Verified Talent"
              description="Our skill verification system ensures every profile shows real expertise. Recruiters save hours filtering noise — get matched with people who actually qualify."
            />
            <FeatureCard
              delay={0.3}
              gradient="bg-gradient-to-br from-sky-400 to-blue-500"
              icon={<ShieldCheck size={26} className="text-white" />}
              title="Private by Default"
              description="You control who sees your profile and contact details. Stealth mode, visibility settings, and end-to-end encrypted messages keep your job search private."
            />
          </motion.div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* CTA BANNER                                                          */}
      {/* ================================================================= */}
      <section className="py-28 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden bg-gradient-to-br from-sky-600 via-blue-600 to-sky-500 rounded-3xl px-10 py-16 text-center shadow-2xl shadow-sky-100"
          >
            {/* Background decoration */}
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-sky-300 rounded-full blur-3xl" />
            </div>

            <div className="relative z-10">
              <p className="text-sky-100 text-sm font-bold uppercase tracking-widest mb-4">
                Ready to level up?
              </p>
              <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-6">
                Your dream role is one conversation away
              </h2>
              <p className="text-sky-100 text-lg max-w-xl mx-auto leading-relaxed mb-10 font-medium">
                Join over 50,000 professionals who found their next opportunity on HyperLancer. It's free to get started.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to="/register"
                  className="px-8 py-4 bg-white text-sky-700 font-bold rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all text-base flex items-center gap-2 group"
                >
                  Create Free Account
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  to="/jobs"
                  className="px-8 py-4 bg-white/10 backdrop-blur text-white font-bold rounded-xl border border-white/20 hover:bg-white/20 active:scale-95 transition-all text-base"
                >
                  Explore Jobs
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* FOOTER                                                              */}
      {/* ================================================================= */}
      <footer className="bg-white border-t border-slate-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2 group">
              <div className="relative">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-100 group-hover:scale-105 transition-transform">
                  <Send size={18} className="text-white -rotate-45 translate-x-0.5 -translate-y-0.5" />
                </div>
                <Sparkles size={10} className="absolute -top-1 -right-1 text-sky-400 animate-pulse" />
              </div>
              <span className="text-lg font-black tracking-tight text-slate-900">
                Hyper<span className="text-sky-500">lancer</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 font-medium">
              © {new Date().getFullYear()} HyperLancer. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              {['Privacy', 'Terms', 'Contact'].map(l => (
                <a key={l} href="#" className="text-sm text-slate-500 hover:text-sky-600 font-medium transition-colors">{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default Home;
