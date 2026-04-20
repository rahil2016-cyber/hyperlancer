import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, MapPin, Zap, ArrowRight, Sparkles } from 'lucide-react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const FeaturedBanner = () => {
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/jobs/featured');
        if (res.data && Array.isArray(res.data.data)) {
          setFeaturedJobs(res.data.data);
        } else {
          setFeaturedJobs([]);
        }
      } catch (error) {
        console.error('Error fetching featured jobs:', error);
        setFeaturedJobs([]);
      }
    };
    fetchFeatured();
  }, []);

  useEffect(() => {
    if (featuredJobs.length > 0) {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % featuredJobs.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [featuredJobs]);

  if (!featuredJobs || featuredJobs.length === 0) return null;

  const currentJob = featuredJobs[currentIndex];

  return (
    <div className="max-w-7xl mx-auto px-6 mb-12">
      <div className="relative overflow-hidden bg-gradient-to-r from-sky-600 to-blue-700 rounded-[2.5rem] p-8 md:p-12 shadow-2xl shadow-sky-200">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-sky-400/20 rounded-full blur-3xl -ml-10 -mb-10" />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentJob._id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.5 }}
            className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center"
          >
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-sky-400/30 backdrop-blur-md border border-white/20 rounded-full text-white text-xs font-bold uppercase tracking-widest mb-6">
                <Sparkles size={14} className="text-yellow-300" /> Featured Opportunity
              </div>
              <h2 className="text-4xl md:text-5xl font-black text-white leading-tight mb-6">
                {currentJob.title}
              </h2>
              <div className="flex flex-wrap gap-5 text-sky-50 font-medium mb-10">
                <span className="flex items-center gap-2"><Briefcase size={18} /> {currentJob.company}</span>
                <span className="flex items-center gap-2"><MapPin size={18} /> {currentJob.location}</span>
                <span className="flex items-center gap-2"><Zap size={18} /> {currentJob.type}</span>
              </div>
              <Link 
                to={`/jobs`}
                className="inline-flex items-center gap-3 px-8 py-4 bg-white text-sky-600 font-bold rounded-2xl hover:bg-sky-50 transition-all hover:scale-105 active:scale-95 group shadow-xl shadow-sky-900/20"
              >
                Apply Now <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

            <div className="hidden lg:flex justify-end">
              <div className="w-80 h-80 bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 rotate-3 hover:rotate-0 transition-transform duration-500 shadow-2xl">
                <div className="w-full h-full bg-slate-50/10 rounded-2xl border border-dashed border-white/30 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
                      <span className="text-3xl font-black text-sky-600">{currentJob.company.charAt(0)}</span>
                    </div>
                    <p className="text-white font-bold text-xl">{currentJob.company}</p>
                    <p className="text-sky-200 text-sm font-medium mt-1">Directly Hiring</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Indicators */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
          {featuredJobs.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentIndex ? 'w-8 bg-white' : 'w-2 bg-white/30'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default FeaturedBanner;
