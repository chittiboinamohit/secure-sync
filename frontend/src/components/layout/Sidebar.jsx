import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Menu, ChevronLeft, LayoutDashboard, FileText, 
  MessageSquare, Sparkles, LogOut, Settings, Radio 
} from 'lucide-react';

export const Sidebar = () => {
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  // Define sidebar navigation directories
  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'AI Assistant', path: '/ai-copilot', icon: Sparkles, badge: 'PRO' },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <motion.aside
      animate={{ width: collapsed ? 80 : 260 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      className="glass-panel"
      style={{
        height: 'calc(100vh - 2rem)',
        margin: '1rem 0 1rem 1rem',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        position: 'relative',
        border: '1px solid rgba(167, 139, 250, 0.15)',
        boxShadow: '0 8px 32px 0 rgba(124, 58, 237, 0.15)',
        zIndex: 10
      }}
    >
      {/* Background Cyberpunk Neon Glow Grid */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '4px',
        background: 'linear-gradient(90deg, #7c3aed, #ec4899, #06b6d4)',
        boxShadow: '0 2px 10px rgba(124, 58, 237, 0.5)'
      }} />

      {/* Top Header Section */}
      <div>
        <div style={{
          display: 'flex',
          justifyContent: collapsed ? 'center' : 'space-between',
          alignItems: 'center',
          padding: '1.5rem 1.25rem',
          borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
        }}>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="gradient-text"
              style={{ fontWeight: 800, fontSize: '1.25rem', letterSpacing: '-0.025em' }}
            >
              SYNCSPACE
            </motion.span>
          )}

          <motion.button
            whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.05)' }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setCollapsed(!collapsed)}
            style={{
              background: 'none',
              border: 'none',
              color: 'hsl(var(--foreground))',
              cursor: 'pointer',
              padding: '0.375rem',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {collapsed ? <Menu size={18} /> : <ChevronLeft size={18} />}
          </motion.button>
        </div>

        {/* Menu Navigation Items */}
        <nav style={{ padding: '1rem 0.75rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <motion.div
                key={item.name}
                whileHover={{ x: 4 }}
                onClick={() => navigate(item.path)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: collapsed ? 'center' : 'space-between',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius)',
                  cursor: 'pointer',
                  backgroundColor: isActive ? 'rgba(124, 58, 237, 0.15)' : 'transparent',
                  border: isActive ? '1px solid rgba(167, 139, 250, 0.25)' : '1px solid transparent',
                  transition: 'background-color 0.2s',
                  position: 'relative'
                }}
              >
                {/* Active side-border pointer */}
                {isActive && (
                  <motion.div
                    layoutId="active-indicator"
                    style={{
                      position: 'absolute',
                      left: 0,
                      width: '3px',
                      height: '60%',
                      backgroundColor: '#a78bfa',
                      borderRadius: '0 4px 4px 0'
                    }}
                  />
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                  <Icon size={18} style={{ color: isActive ? '#a78bfa' : 'hsl(var(--muted-foreground))' }} />
                  {!collapsed && (
                    <span style={{
                      fontSize: '0.875rem',
                      fontWeight: isActive ? 600 : 500,
                      color: isActive ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))'
                    }}>
                      {item.name}
                    </span>
                  )}
                </div>

                {!collapsed && item.badge && (
                  <span style={{
                    fontSize: '0.65rem',
                    backgroundColor: 'rgba(236, 72, 153, 0.15)',
                    color: '#f472b6',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontWeight: 700,
                    border: '1px solid rgba(236, 72, 153, 0.25)'
                  }}>
                    {item.badge}
                  </span>
                )}
              </motion.div>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile Section */}
      <div style={{
        padding: '1rem 0.75rem',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem'
      }}>
        {/* Network Connection Indicator */}
        <div style={{
          display: 'flex',
          justifyContent: collapsed ? 'center' : 'space-between',
          alignItems: 'center',
          padding: '0 0.5rem',
          fontSize: '0.75rem',
          color: 'hsl(var(--muted-foreground))'
        }}>
          {!collapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <Radio size={12} style={{ color: connected ? '#10b981' : '#ef4444' }} />
              <span>{connected ? 'Realtime Grid Link' : 'Offline pipe'}</span>
            </div>
          )}
          <div style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: connected ? '#10b981' : '#ef4444',
            boxShadow: connected ? '0 0 8px #10b981' : '0 0 8px #ef4444'
          }} />
        </div>

        {/* User Card */}
        <div className="glass-panel" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          padding: '0.625rem',
          borderRadius: 'var(--radius)',
          backgroundColor: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.05)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="presence-avatar" style={{
              width: '32px',
              height: '32px',
              fontSize: '0.75rem',
              borderWidth: '1.5px',
              animation: 'none'
            }}>
              {user?.username?.substring(0, 2).toUpperCase()}
            </div>
            {!collapsed && (
              <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '120px', overflow: 'hidden' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {user?.username}
                </span>
                <span style={{ fontSize: '0.65rem', color: 'hsl(var(--muted-foreground))', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {user?.email}
                </span>
              </div>
            )}
          </div>

          {!collapsed && (
            <motion.button
              whileHover={{ scale: 1.1, color: 'hsl(var(--destructive))' }}
              whileTap={{ scale: 0.9 }}
              onClick={logout}
              style={{
                background: 'none',
                border: 'none',
                color: 'hsl(var(--muted-foreground))',
                cursor: 'pointer',
                padding: '0.25rem',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <LogOut size={16} />
            </motion.button>
          )}
        </div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
