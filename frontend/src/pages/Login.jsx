import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, Loader2, ArrowRight, User, Building2 } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('candidate');
  const { login, loading, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(email, password, role);
    if (result.success) {
      if (result.user.role === 'admin') {
        navigate('/admin-dashboard');
      } else if (result.user.role === 'candidate') {
        navigate('/jobs');
      } else {
        navigate('/dashboard');
      }
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-64px)] p-4 bg-slate-50/50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl grid grid-cols-1 lg:grid-cols-5 gap-0 overflow-hidden bg-white rounded-[2rem] shadow-2xl border border-slate-100"
      >
        <div className="lg:col-span-2 bg-gradient-to-br from-sky-600 to-blue-700 p-10 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16" />
          <div className="relative z-10">
            <h3 className="text-2xl font-black mb-4">HyperLancer</h3>
            <p className="text-sky-100 font-medium leading-relaxed">Join thousands of professionals finding their next big break.</p>
          </div>
          <div className="relative z-10 mt-10">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                  <ArrowRight size={16} />
                </div>
                <span className="text-sm font-bold">Direct Communication</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                  <ArrowRight size={16} />
                </div>
                <span className="text-sm font-bold">AI Job Matching</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 p-10">
          <div className="mb-8">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Welcome Back</h2>
            <p className="text-slate-500 font-medium mt-1">Sign in with the email and password you used when you registered.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            <button
              type="button"
              onClick={() => setRole('candidate')}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all gap-2 ${
                role === 'candidate'
                  ? 'border-sky-500 bg-sky-50/50 text-sky-700'
                  : 'border-slate-100 bg-white text-slate-400 hover:border-sky-200'
              }`}
            >
              <User size={24} />
              <span className="text-xs font-bold uppercase tracking-wider">Candidate</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('recruiter')}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all gap-2 ${
                role === 'recruiter'
                  ? 'border-sky-500 bg-sky-50/50 text-sky-700'
                  : 'border-slate-100 bg-white text-slate-400 hover:border-sky-200'
              }`}
            >
              <Building2 size={24} />
              <span className="text-xs font-bold uppercase tracking-wider">Company</span>
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Email Address</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-sky-500 transition-all font-medium text-slate-900"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Password</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Lock size={18} />
                </span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-sky-500 transition-all font-medium text-slate-900"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-sky-600 text-white font-black rounded-xl hover:bg-sky-700 transition-all flex items-center justify-center gap-2 group shadow-lg shadow-sky-100 active:scale-95"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <>
                  Sign in <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <p className="text-center mt-8 text-slate-500 text-sm font-medium">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-sky-600 font-bold hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;
