import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, User, Bell, Briefcase, MessageSquare, Menu, X, Send, Sparkles, ClipboardList, Shield } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { resolveUploadUrl } from '../utils/resolveUploadUrl';

const Navbar = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/80 backdrop-blur-xl border-b border-slate-200/80 shadow-sm shadow-sky-100/50'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-200 group-hover:scale-105 transition-transform">
                <Send size={20} className="text-white -rotate-45 translate-x-0.5 -translate-y-0.5" />
              </div>
              <Sparkles size={12} className="absolute -top-1 -right-1 text-sky-400 animate-pulse" />
            </div>
            <span className="text-xl font-black tracking-tight text-slate-900">
              Hyper<span className="text-sky-500">lancer</span>
            </span>
          </Link>

          {/* Desktop Center Links */}
          {user && (
            <div className="hidden md:flex items-center gap-1">
              <NavLink to="/jobs" icon={<Briefcase size={16} />}>Jobs</NavLink>
              {user.role === 'candidate' && (
                <NavLink to="/profile" icon={<ClipboardList size={16} />}>Profile</NavLink>
              )}
              <NavLink to="/chat" icon={<MessageSquare size={16} />}>Messages</NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin-dashboard" icon={<Shield size={16} />}>Admin</NavLink>
              )}
            </div>
          )}

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <button className="p-2 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-xl transition-all">
                  <Bell size={20} />
                </button>
                <button
                  onClick={() => navigate('/profile')}
                  className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors group"
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-500 flex items-center justify-center text-white font-bold text-sm overflow-hidden">
                    {user.avatarUrl ? (
                      <img src={resolveUploadUrl(user.avatarUrl)} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      user.name.charAt(0)
                    )}
                  </div>
                  <span className="text-sm font-semibold text-slate-700 group-hover:text-slate-900">{(user.name || 'Me').split(' ')[0]}</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-slate-700 font-semibold text-sm hover:text-sky-600 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="btn-gradient text-sm py-2.5 px-5"
                >
                  Get Started →
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            className="md:hidden p-2 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-xl transition-all"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white px-4 py-4 space-y-2 shadow-xl border-t border-slate-100">
          {user ? (
            <>
              <MobileNavLink to="/jobs" onClick={() => setMobileOpen(false)} icon={<Briefcase size={18} />}>Jobs</MobileNavLink>
              {user.role === 'candidate' && (
                <MobileNavLink to="/profile" onClick={() => setMobileOpen(false)} icon={<ClipboardList size={18} />}>Profile</MobileNavLink>
              )}
              <MobileNavLink to="/chat" onClick={() => setMobileOpen(false)} icon={<MessageSquare size={18} />}>Messages</MobileNavLink>
              {user.role === 'admin' && (
                <MobileNavLink to="/admin-dashboard" onClick={() => setMobileOpen(false)} icon={<Shield size={18} />}>Admin</MobileNavLink>
              )}
              {user.role !== 'candidate' && (
                <MobileNavLink to="/profile" onClick={() => setMobileOpen(false)} icon={<User size={18} />}>My Profile</MobileNavLink>
              )}
              <button
                onClick={() => { handleLogout(); setMobileOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-red-500 font-semibold rounded-xl hover:bg-red-50 transition-colors"
              >
                <LogOut size={18} /> Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileOpen(false)} className="block w-full text-center py-3 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors">
                Log in
              </Link>
              <Link to="/register" onClick={() => setMobileOpen(false)} className="block btn-gradient text-center text-sm">
                Get Started →
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

const NavLink = ({ to, children, icon }) => (
  <Link
    to={to}
    className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-slate-600 rounded-xl hover:text-sky-600 hover:bg-sky-50 transition-all"
  >
    {icon}
    {children}
  </Link>
);

const MobileNavLink = ({ to, children, icon, onClick }) => (
  <Link
    to={to}
    onClick={onClick}
    className="flex items-center gap-3 px-4 py-3 text-slate-700 font-semibold rounded-xl hover:bg-sky-50 hover:text-sky-600 transition-colors"
  >
    {icon}
    {children}
  </Link>
);

export default Navbar;
