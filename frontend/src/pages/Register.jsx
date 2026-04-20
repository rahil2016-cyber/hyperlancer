import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Loader2, ArrowRight, Briefcase, GraduationCap, KeyRound } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { INDUSTRIES } from '../constants/industries';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'candidate',
    companyName: '',
    companyWebsite: '',
    industry: '',
    phone: ''
  });
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const { register, loading, error } = useAuthStore();
  const navigate = useNavigate();

  const industryOptions = useMemo(() => {
    const set = new Set(INDUSTRIES);
    if (formData.industry && !set.has(formData.industry)) {
      return [formData.industry, ...INDUSTRIES];
    }
    return INDUSTRIES;
  }, [formData.industry]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setOtpError('');
    if (String(otp).trim() !== '123456') {
      setOtpError('Enter the verification code from your email. For this demo, use 123456.');
      return;
    }
    const result = await register(formData);
    if (result.success) {
      if (formData.role === 'candidate') {
        navigate('/onboarding');
      } else {
        navigate('/dashboard');
      }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-64px)] p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl"
      >
        <div className="card p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-900">Create Account</h2>
            <p className="text-slate-500 mt-2">For candidates and hiring teams across every industry</p>
            <p className="text-xs text-slate-400 mt-3 font-medium">
              After filling your details, enter the one-time code we send to your email (demo: <span className="font-bold text-slate-600">123456</span>).
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'candidate' })}
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                  formData.role === 'candidate' 
                  ? 'border-sky-600 bg-sky-50 text-sky-700' 
                  : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                }`}
              >
                <GraduationCap size={24} />
                <span className="font-bold">Candidate</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, role: 'recruiter' })}
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-2 ${
                  formData.role === 'recruiter' 
                  ? 'border-sky-600 bg-sky-50 text-sky-700' 
                  : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                }`}
              >
                <Briefcase size={24} />
                <span className="font-bold">Recruiter</span>
              </button>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Full Name</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <User size={18} />
                </span>
                <input
                  type="text"
                  required
                  className="input-field pl-12"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  required
                  className="input-field pl-12"
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Lock size={18} />
                </span>
                <input
                  type="password"
                  required
                  className="input-field pl-12"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Verification code (OTP)</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <KeyRound size={18} />
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  className="input-field pl-12"
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value);
                    setOtpError('');
                  }}
                />
              </div>
              {otpError ? (
                <p className="text-sm text-red-600 mt-2 font-medium">{otpError}</p>
              ) : (
                <p className="text-xs text-slate-400 mt-2">Demo OTP: <span className="font-black text-slate-600">123456</span></p>
              )}
            </div>

            {formData.role === 'recruiter' && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Company (for verification)</p>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Company name *</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    placeholder="Official company name"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Company website</label>
                  <input
                    type="url"
                    className="input-field"
                    placeholder="https://company.com"
                    value={formData.companyWebsite}
                    onChange={(e) => setFormData({ ...formData, companyWebsite: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Industry</label>
                  <select
                    required
                    className="input-field w-full appearance-none bg-white cursor-pointer"
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  >
                    <option value="">Select industry</option>
                    {industryOptions.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-400 mt-1.5">Choose the sector that best matches your company.</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Work phone (optional)</label>
                  <input
                    type="tel"
                    className="input-field"
                    placeholder="+1 …"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 group"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  Create Account <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <p className="text-center mt-8 text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="text-sky-600 font-bold hover:underline">Sign In</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;
