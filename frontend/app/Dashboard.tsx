'use client';

import { useState } from 'react';

function Dashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      <aside style={{ width: collapsed ? 72 : 260, minHeight: '100vh', background: 'var(--bg-secondary)', borderRight: '1px solid var(--border-color)', transition: 'width 0.2s ease', display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginBottom: 24, padding: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
            {collapsed ? (
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L6 10l-3 9H2"/></svg>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L6 10l-3 9H2"/></svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>ARIA</h3>
                  <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>Autonomous Recruiting</p>
                </div>
              </div>
            )}
            <button style={{ width: 32, height: 32, border: 'none', background: 'transparent', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setCollapsed(c => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>}
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflow: 'auto' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div key="overview" style={{ position: 'relative' }}>
              <button style={{ width: collapsed ? 48 : 'calc(100% - 24px)', margin: '0 12px', padding: '12px 16px', border: 'none', background: activeTab === 'overview' ? 'rgba(16, 185, 129, 0.15)' : 'transparent', color: activeTab === 'overview' ? '#10b981' : 'var(--text-primary)', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left', textDecoration: 'none', paddingLeft: '12px', paddingRight: '12px', paddingTop: '12px', paddingBottom: '12px' }} onClick={() => setActiveTab('overview')}>
                <span>📊</span>
                {!collapsed && <span style={{ fontWeight: 500 }}>Overview</span>}
              </button>
            </div>
          </div>
        </div>

        {!collapsed && (
          <div style={{ borderTop: '1px solid var(--border-color)', padding: '16px', marginTop: '16px', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }}></span>
                <span style={{ fontSize: '11px', fontWeight: 500 }}>All systems operational</span>
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Last sync: 2 min ago</span>
            </div>
          </div>
        )}
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <header style={{ height: 60, background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', padding: '16px' }}>
          <div style={{ display: 'flex', height: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '20px' }}>Overview</h2>
              <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 500, background: activeTab === 'overview' ? '#10b981' : 'rgba(16, 185, 129, 0.15)', color: activeTab === 'overview' ? 'white' : '#10b981' }}>Live</span>
            </div>
          </div>
        </header>

        <main style={{ flex: 1, padding: 24, maxWidth: 1600, margin: '0 auto', width: '100%' }}>
          <h1>Dashboard</h1>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
