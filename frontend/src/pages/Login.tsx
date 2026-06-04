import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="login-page relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-[#06060a]">

      {/* Ambient glow orbs */}
      <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)', filter: 'blur(60px)' }} />
      <div className="absolute bottom-[-10%] left-[-5%] w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.14) 0%, transparent 70%)', filter: 'blur(60px)' }} />
      <div className="absolute top-[40%] left-[20%] w-[300px] h-[300px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)', filter: 'blur(80px)' }} />

      {/* Dot grid overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'radial-gradient(circle, rgba(124,58,237,0.12) 1px, transparent 1px)',
        backgroundSize: '28px 28px'
      }} />

      {/* Glass card */}
      <div className="relative z-10 w-full max-w-md mx-4">
        <div className="rounded-3xl border border-white/[0.06] p-8 shadow-2xl"
          style={{
            background: 'rgba(14, 13, 20, 0.75)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            boxShadow: '0 0 0 1px rgba(124,58,237,0.08), 0 32px 80px rgba(0,0,0,0.5), 0 0 60px rgba(124,58,237,0.04)'
          }}>

          {/* Logo + heading */}
          <div className="flex flex-col items-center mb-8">
            <div className="p-3.5 rounded-2xl mb-5 shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                boxShadow: '0 8px 32px rgba(124,58,237,0.5), 0 0 60px rgba(124,58,237,0.2)'
              }}>
              <MessageSquare className="w-8 h-8 text-white" style={{ filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.9))' }} />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">Welcome back</h1>
            <p className="text-sm text-slate-400 mt-1.5 font-medium">Sign in to access your dashboard</p>
          </div>

          <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
            {/* Email field */}
            <div>
              <label htmlFor="email" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" style={{ filter: 'drop-shadow(0 0 4px rgba(167,139,250,0.5))', transition: 'filter .3s' }} />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                  onFocus={e => (e.target.style.border = '1px solid rgba(124,58,237,0.5)')}
                  onBlur={e => (e.target.style.border = '1px solid rgba(255,255,255,0.07)')}
                />
              </div>
            </div>

            {/* Password field */}
            <div>
              <label htmlFor="password" className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" style={{ filter: 'drop-shadow(0 0 4px rgba(167,139,250,0.5))', transition: 'filter .3s' }} />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-11 py-3 rounded-xl text-sm text-slate-100 placeholder-slate-600 outline-none transition-all"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.07)',
                  }}
                  onFocus={e => (e.target.style.border = '1px solid rgba(124,58,237,0.5)')}
                  onBlur={e => (e.target.style.border = '1px solid rgba(255,255,255,0.07)')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                >
                  {showPassword
                    ? <EyeOff className="w-4 h-4" style={{ filter: 'drop-shadow(0 0 4px rgba(167,139,250,0.6))' }} />
                    : <Eye className="w-4 h-4" style={{ filter: 'drop-shadow(0 0 4px rgba(167,139,250,0.6))' }} />}
                </button>
              </div>
            </div>

            {/* Remember + Forgot */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-3.5 h-3.5 accent-violet-600 cursor-pointer" />
                <span className="text-xs text-slate-400 font-medium">Remember me</span>
              </label>
              <a href="#" className="text-xs font-semibold text-violet-400 hover:text-violet-300 transition-colors">
                Forgot password?
              </a>
            </div>

            {/* Sign in button */}
            <div className="pt-2">
              <Link
                to="/admin"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white transition-all cursor-pointer group"
                style={{
                  background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                  boxShadow: '0 4px 20px rgba(124,58,237,0.35)'
                }}
              >
                Sign In
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" style={{ filter: 'drop-shadow(0 0 5px rgba(255,255,255,0.8))' }} />
              </Link>
            </div>
          </form>

          {/* Divider + back link */}
          <div className="mt-6 pt-6 border-t border-white/[0.05] text-center">
            <p className="text-xs text-slate-500 font-medium">
              Not registered?{' '}
              <a href="#" className="text-violet-400 hover:text-violet-300 font-bold transition-colors">
                Start free trial
              </a>
            </p>
          </div>
        </div>

        {/* Trust badge */}
        <p className="text-center text-[10px] text-slate-600 mt-5 font-medium tracking-wide uppercase">
          Secured with AES-256 encryption · SOC 2 Compliant
        </p>
      </div>
    </div>
  );
}
