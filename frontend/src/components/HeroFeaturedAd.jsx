import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, Briefcase, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import axios from 'axios';

const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const defaultSlide = {
  tagline: 'Featured roles',
  headline: 'Promote your open jobs here',
  subline: '',
  imageUrl: '',
  ctaLabel: 'Post',
  ctaUrl: '/register',
  showCta: true
};

const isExternal = (url) => /^https?:\/\//i.test(url || '');

const BannerCta = ({ label, url, show, className }) => {
  if (!show || !label?.trim()) return null;
  const cls = className || 'shrink-0 self-center inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-black text-sky-600 hover:bg-sky-50';
  if (isExternal(url)) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={cls}>
        {label} <ArrowRight size={14} />
      </a>
    );
  }
  return (
    <Link to={url || '/register'} className={cls}>
      {label} <ArrowRight size={14} />
    </Link>
  );
};

const ImageSlide = ({ slide }) => {
  const img = (
    <img
      src={toAbsoluteImageUrl(slide.imageUrl)}
      alt=""
      className="absolute inset-0 w-full h-full object-contain sm:object-cover object-center"
    />
  );
  if (slide.showCta && slide.ctaUrl?.trim()) {
    if (isExternal(slide.ctaUrl)) {
      return (
        <a
          href={slide.ctaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-0 block"
          aria-label={slide.ctaLabel || 'Open sponsor link'}
        >
          {img}
        </a>
      );
    }
    return (
      <Link to={slide.ctaUrl} className="absolute inset-0 block" aria-label={slide.ctaLabel || 'Open link'}>
        {img}
      </Link>
    );
  }
  return img;
};

const TextSlide = ({ slide }) => (
  <div className="mb-3 rounded-2xl border border-sky-200/80 bg-gradient-to-r from-sky-600 to-blue-600 p-3.5 shadow-lg shadow-sky-200/40">
    <div className="flex items-center gap-3">
      <div className="shrink-0 w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
        <Megaphone className="text-white" size={20} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-black uppercase tracking-widest text-sky-100">
          {slide.tagline || 'Featured roles'}
        </p>
        <p className="text-sm font-bold text-white leading-snug">{slide.headline || 'Promote your open jobs here'}</p>
        {slide.subline ? (
          <p className="text-[11px] font-medium text-sky-100 mt-0.5 line-clamp-2">{slide.subline}</p>
        ) : null}
      </div>
      <BannerCta label={slide.ctaLabel} url={slide.ctaUrl} show={slide.showCta} />
    </div>
  </div>
);

const HeroFeaturedAd = () => {
  const [jobs, setJobs] = useState([]);
  const [jobIdx, setJobIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [preferFeaturedJobs, setPreferFeaturedJobs] = useState(true);
  const [slides, setSlides] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const loadBanner = async () => {
      try {
        const res = await axios.get(`${apiBase}/banner/hero`);
        const d = res.data?.data;
        if (cancelled || !d) return;
        setPreferFeaturedJobs(d.preferFeaturedJobs !== false);
        const list = Array.isArray(d.slides) ? d.slides : [];
        setSlides(list.map((s) => ({ ...defaultSlide, ...s })));
      } catch {
        if (!cancelled) {
          setPreferFeaturedJobs(true);
          setSlides([]);
        }
      }
    };
    loadBanner();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await axios.get(`${apiBase}/jobs/featured`);
        const list = res.data?.data;
        if (!cancelled && Array.isArray(list)) setJobs(list);
      } catch {
        if (!cancelled) setJobs([]);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (jobs.length <= 1) return undefined;
    const t = setInterval(() => setJobIdx((i) => (i + 1) % jobs.length), 4500);
    return () => clearInterval(t);
  }, [jobs.length]);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const t = setInterval(() => setSlideIdx((i) => (i + 1) % slides.length), 5500);
    return () => clearInterval(t);
  }, [slides.length]);

  const showFeaturedJobCarousel = useMemo(
    () => slides.length === 0 && preferFeaturedJobs && jobs.length > 0,
    [slides.length, preferFeaturedJobs, jobs.length]
  );

  const currentSlide = slides[slideIdx] || null;

  if (slides.length > 0) {
    return (
      <div className="mb-3 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide?.id || slideIdx}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {currentSlide?.imageUrl ? (
              <div className="relative w-full min-h-[190px] sm:min-h-[300px] max-h-[min(50vh,520px)] rounded-2xl overflow-hidden border border-sky-200/80 bg-slate-950 shadow-lg shadow-sky-200/40">
                <ImageSlide slide={currentSlide} />
              </div>
            ) : (
              <TextSlide slide={currentSlide} />
            )}
          </motion.div>
        </AnimatePresence>
        {slides.length > 1 && (
          <div className="flex justify-center gap-1.5 mt-2">
            {slides.map((s, i) => (
              <button
                key={s.id || i}
                type="button"
                aria-label={`Banner ${i + 1}`}
                onClick={() => setSlideIdx(i)}
                className={`h-1 rounded-full transition-all ${i === slideIdx ? 'w-4 bg-sky-600' : 'w-1.5 bg-slate-300'}`}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!showFeaturedJobCarousel) {
    return <TextSlide slide={defaultSlide} />;
  }

  const job = jobs[jobIdx];

  return (
    <div className="mb-3 rounded-2xl border border-sky-200/80 bg-gradient-to-r from-sky-600 to-blue-600 p-3.5 shadow-lg shadow-sky-200/40 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
      <div className="relative flex items-start gap-3">
        <div className="shrink-0 w-10 h-10 rounded-xl bg-white flex items-center justify-center font-black text-sky-600 text-sm">
          {job.company?.charAt(0) || '?'}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-widest text-sky-100 flex items-center gap-1">
            <Sparkles size={12} className="text-amber-200" /> Featured roles
          </p>
          <AnimatePresence mode="wait">
            <motion.div
              key={job._id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
            >
              <p className="text-sm font-black text-white leading-tight line-clamp-2">{job.title}</p>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-[11px] font-semibold text-sky-100">
                <span className="flex items-center gap-1 truncate max-w-[140px]">
                  <Briefcase size={11} className="shrink-0" /> {job.company}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin size={11} className="shrink-0" /> {job.location}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
          {jobs.length > 1 && (
            <div className="flex gap-1 mt-2">
              {jobs.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Featured job ${i + 1}`}
                  onClick={() => setJobIdx(i)}
                  className={`h-1 rounded-full transition-all ${i === jobIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/35'}`}
                />
              ))}
            </div>
          )}
        </div>
        <BannerCta label="Apply" url="/jobs" show />
      </div>
    </div>
  );
};

export default HeroFeaturedAd;

const toAbsoluteImageUrl = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const backendBase = apiBase.replace(/\/api\/?$/, '');
  return `${backendBase}${url.startsWith('/') ? '' : '/'}${url}`;
};
