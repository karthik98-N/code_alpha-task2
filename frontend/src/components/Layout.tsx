import { Outlet, Link, useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { Moon, Sun, MessageSquare, LayoutDashboard, LogOut } from 'lucide-react';

export default function Layout() {
  const { theme, toggleTheme } = useStore();
  const location = useLocation();
  const isDark = theme === 'dark';

  const isActive = (path: string) => location.pathname === path;

  return (
    <div
      className={theme === 'dark' ? 'dark' : ''}
      style={{ display: 'flex', height: '100%', width: '100%', overflow: 'hidden' }}
    >
      {/* ── SIDEBAR ── */}
      <aside style={{
        width: 220, flexShrink: 0, display: 'flex', flexDirection: 'column',
        background: isDark ? 'rgba(10, 9, 18, 0.85)' : 'rgba(248,246,255,0.95)',
        backdropFilter: 'blur(20px)',
        borderRight: isDark ? '1px solid rgba(255,255,255,0.05)' : '1px solid rgba(0,0,0,0.07)',
        transition: 'background .3s',
      }}>
        {/* Logo */}
        <div style={{ padding: '22px 20px 16px', borderBottom: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid rgba(0,0,0,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              padding: 8, borderRadius: 10, flexShrink: 0,
              background: 'linear-gradient(135deg,#7c3aed,#4f46e5)',
              boxShadow: '0 4px 20px rgba(124,58,237,0.55), 0 0 40px rgba(124,58,237,0.2)',
            }}>
              <MessageSquare style={{ width: 18, height: 18, color: '#fff', filter: 'drop-shadow(0 0 6px rgba(255,255,255,0.8))' }} />
            </div>
            <span style={{
              fontWeight: 900, fontSize: 16, letterSpacing: '-0.03em',
              background: 'linear-gradient(135deg,#c4b5fd,#818cf8)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>SmartFAQ AI</span>
          </div>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <NavLink to="/" icon={<MessageSquare style={{ width: 17, height: 17, filter: isActive('/') ? 'drop-shadow(0 0 6px rgba(167,139,250,0.9))' : 'none', transition: 'filter .3s' }} />} label="Chat Assistant" active={isActive('/')} isDark={isDark} />
          <NavLink to="/admin" icon={<LayoutDashboard style={{ width: 17, height: 17, filter: isActive('/admin') ? 'drop-shadow(0 0 6px rgba(167,139,250,0.9))' : 'none', transition: 'filter .3s' }} />} label="Admin Dashboard" active={isActive('/admin')} isDark={isDark} />
        </nav>

        {/* Bottom actions */}
        <div style={{ padding: '12px', borderTop: isDark ? '1px solid rgba(255,255,255,0.04)' : '1px solid rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <button
            onClick={toggleTheme}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10,
              background: 'none', border: 'none', cursor: 'pointer',
              color: isDark ? '#6b7280' : '#0a0a0a',
              fontSize: 13, fontWeight: 600, transition: 'all .2s', width: '100%', textAlign: 'left',
            }}
            onMouseOver={e => { e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'; e.currentTarget.style.color = isDark ? '#d4d0f0' : '#0a0a0a'; }}
            onMouseOut={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = isDark ? '#6b7280' : '#0a0a0a'; }}
          >
            {theme === 'dark'
              ? <Sun style={{ width: 16, height: 16, color: '#fbbf24', filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.85))' }} />
              : <Moon style={{ width: 16, height: 16, color: '#818cf8', filter: 'drop-shadow(0 0 6px rgba(129,140,248,0.85))' }} />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>

          <Link to="/login" style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10,
            color: '#ef4444', fontSize: 13, fontWeight: 600, textDecoration: 'none', transition: 'all .2s',
          }}
            onMouseOver={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.08)')}
            onMouseOut={e => (e.currentTarget.style.background = 'none')}
          >
            <LogOut style={{ width: 16, height: 16, filter: 'drop-shadow(0 0 5px rgba(239,68,68,0.7))' }} /> Logout
          </Link>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <main style={{
        flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0,
        position: 'relative',
        background: theme === 'dark'
          ? 'radial-gradient(circle at 80% 20%, #110e20 0%, #040407 100%)'
          : 'radial-gradient(circle at 80% 20%, #f6f5fa 0%, #eceaf3 100%)',
      }}>
        {/* Ambient glows */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '-10%', right: '-5%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.07) 0%, transparent 70%)', filter: 'blur(60px)' }} />
          <div style={{ position: 'absolute', bottom: '-10%', left: '-5%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.05) 0%, transparent 70%)', filter: 'blur(60px)' }} />
          {/* Grid overlay */}
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: 'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }} />
        </div>

        {/* Page content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, position: 'relative', zIndex: 1, overflow: 'hidden' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function NavLink({ to, icon, label, active, isDark }: { to: string; icon: React.ReactNode; label: string; active: boolean; isDark: boolean }) {
  const inactiveColor = isDark ? '#6b7280' : '#0a0a0a';
  const hoverBg      = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
  const hoverColor   = isDark ? '#d4d0f0' : '#0a0a0a';
  return (
    <Link to={to} style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 10,
      fontSize: 13, fontWeight: 600, textDecoration: 'none', transition: 'all .2s',
      background: active ? 'rgba(124,58,237,0.12)' : 'none',
      color: active ? '#c4b5fd' : inactiveColor,
      borderLeft: active ? '3px solid #7c3aed' : '3px solid transparent',
    }}
      onMouseOver={e => { if (!active) { e.currentTarget.style.background = hoverBg; e.currentTarget.style.color = hoverColor; } }}
      onMouseOut={e => { if (!active) { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = inactiveColor; } }}
    >
      {icon} {label}
    </Link>
  );
}

