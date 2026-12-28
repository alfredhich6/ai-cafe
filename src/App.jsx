import { useEffect, useState } from 'react';
import { isApiConfigured } from './lib/api.js';

const sections = [
  ['overview', 'Overview', '⌂'], ['orders', 'Orders', '▤'], ['kitchen', 'Kitchen', '♨'],
  ['menu', 'Menu', '☷'], ['tables', 'Tables', '▦'], ['team', 'Team', '♙'], ['settings', 'Settings', '⚙'],
];
const copy = {
  overview: ['YOUR CAFÉ, AT A GLANCE', 'Good morning.', 'Your operations workspace. Connect the café service to start managing live activity.'],
  orders: ['FRONT OF HOUSE', 'Orders', 'Review incoming orders, track preparation, and keep service moving.'],
  kitchen: ['BACK OF HOUSE', 'Kitchen display', 'A focused view for the kitchen team to follow active tickets and preparation status.'],
  menu: ['CATALOGUE', 'Menu management', 'Manage the dishes, drinks, categories, availability, and prices shown to customers.'],
  tables: ['FLOOR MANAGEMENT', 'Tables', 'Keep track of table availability and service across your café.'],
  team: ['PEOPLE', 'Team', 'Manage staff access and the roles used across the café workspace.'],
  settings: ['WORKSPACE', 'Settings', 'Configure the connection between this application and your café service.'],
};
const sectionIds = new Set(sections.map(([id]) => id));
function sectionFromHash() {
  if (!window.location.hash.startsWith('#staff')) return 'public';
  const requested = window.location.hash.split('/')[1] || 'overview';
  return sectionIds.has(requested) ? requested : 'overview';
}

const empty = {
  orders: ['No live orders yet', 'Orders will appear here when the café API is connected and order data is available.'],
  kitchen: ['Kitchen queue is unavailable', 'Live kitchen tickets and preparation updates require a connected order service.'],
  menu: ['Your menu is not connected', 'Menu items, prices, and availability will load from the café service. No sample products are displayed.'],
  tables: ['Table data is unavailable', 'Your floor plan and table statuses will appear when the café service provides them.'],
  team: ['Team directory is unavailable', 'Staff accounts and permissions must come from the secured café service.'],
};

function ConnectionPill({ configured }) {
  return <span className={`status-pill ${configured ? 'status-configured' : 'status-offline'}`}><i aria-hidden="true" />{configured ? 'API address set' : 'Service not connected'}</span>;
}
function PublicSite({ onStaff }) {
  return <div className="site-shell">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header">
      <a className="brand" href="#home" aria-label="AI Café home"><span className="brand-symbol">a</span><span>ai café</span></a>
      <nav className="main-nav" aria-label="Main navigation"><a href="#menu">Menu</a><a href="#about">Our café</a></nav>
      <button className="header-action" onClick={onStaff}>Staff workspace <span aria-hidden="true">↗</span></button>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="hero" id="home" aria-labelledby="hero-title">
        <div className="hero-copy"><p className="eyebrow">GOOD FOOD. GOOD COMPANY.</p><h1 id="hero-title">Make room<br />for <em>something</em><br />lovely.</h1><p className="hero-description">A welcoming corner for slow mornings, good coffee and the little moments worth staying for.</p><a className="primary-link" href="#menu">See what’s on the menu <span aria-hidden="true">↓</span></a></div>
        <div className="hero-art" role="img" aria-label="Abstract warm-toned illustration of a coffee cup"><div className="sun-disc" /><div className="cup-shadow" /><div className="coffee-cup"><div className="coffee" /></div><div className="cup-handle" /><div className="steam steam-one" /><div className="steam steam-two" /><span className="art-caption">TAKE A MOMENT</span></div>
        <span className="hero-index">01 / A PLACE TO PAUSE</span>
      </section>
      <section className="menu-section" id="menu" aria-labelledby="menu-title"><div className="section-intro"><div><p className="eyebrow">FRESH FROM THE COUNTER</p><h2 id="menu-title">Today’s menu<span>.</span></h2></div><p className="section-aside">Made with care. Served with a smile.</p></div><div className="menu-state"><div className="menu-state-icon" aria-hidden="true">✳</div><p className="eyebrow">THE MENU</p><h2>A little something is brewing.</h2><p className="menu-state-copy">The live menu will appear here as soon as the café API is connected. No sample dishes or prices are shown.</p><span className="connection-note">Waiting for API connection</span></div></section>
      <section className="about-section" id="about" aria-labelledby="about-title"><p className="eyebrow" id="about-title">A LITTLE ABOUT US</p><p className="about-line">The best part of the day<br />is the part we <em>share.</em></p></section>
    </main>
    <footer className="site-footer"><a className="brand footer-brand" href="#home"><span className="brand-symbol">a</span><span>ai café</span></a><span>Good things happen around the table.</span><button className="footer-workspace-link" onClick={onStaff}>Staff workspace ↗</button></footer>
  </div>;
}
function StaffWorkspace({ section, navigate, onPublic }) {
  const configured = isApiConfigured();
  const [eyebrow, title, description] = copy[section] || copy.overview;
  return <div className="staff-app">
    <a className="skip-link" href="#workspace-main">Skip to workspace</a>
    <aside className="staff-sidebar">
      <button className="staff-brand" onClick={() => navigate('overview')}><span className="brand-symbol">a</span><span>ai café<small>OPERATIONS</small></span></button>
      <p className="sidebar-label">WORKSPACE</p>
      <nav className="staff-nav" aria-label="Staff workspace navigation">{sections.map(([id, label, icon]) => <button key={id} className={`staff-nav-item ${section === id ? 'active' : ''}`} aria-current={section === id ? 'page' : undefined} onClick={() => navigate(id)}><span className="nav-icon" aria-hidden="true">{icon}</span>{label}</button>)}</nav>
      <div className="sidebar-bottom"><ConnectionPill configured={configured} /><button className="back-public" onClick={onPublic}>← Public café site</button></div>
    </aside>
    <div className="staff-main-column">
      <header className="staff-topbar"><div><span>AI CAFÉ / OPERATIONS</span><b>·</b>{title}</div><span>Workspace preview</span></header>
      <main className="staff-content" id="workspace-main" tabIndex={-1}>
        <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div><ConnectionPill configured={configured} /></div>
        {section === 'overview' ? <>
          <section className="welcome-panel"><div><p className="eyebrow">WORKSPACE STATUS</p><h2>Your café workspace is ready for setup.</h2><p>Connect the backend service to bring orders, menu information, and team activity into one place.</p></div><span className="welcome-symbol" aria-hidden="true">a.</span></section>
          <div className="overview-grid">{sections.slice(1, 6).map(([id, label]) => <button className="workspace-card" key={id} onClick={() => navigate(id)}><span className="workspace-card-arrow">↗</span><strong>{label}</strong><span>{copy[id][2]}</span><small>Open workspace</small></button>)}</div>
          <div className="setup-note"><b aria-hidden="true">i</b><div><strong>Live operations are not connected yet</strong><p>This workspace contains no sample orders, sales figures, menu items, or staff accounts. Connect a verified API before enabling operational actions.</p></div></div>
        </> : section === 'settings' ? <section className="settings-panel">
          <div className="settings-row"><div><strong>Backend API address</strong><p>Configured at build time using the VITE_API_BASE_URL environment variable.</p></div><ConnectionPill configured={configured} /></div>
          <div className="settings-row"><div><strong>Operational data</strong><p>Orders, menu, tables, and staff data require a connected backend API.</p></div><span>Not connected</span></div>
          <p className="settings-help">For security, credentials and secrets must be configured in the deployment environment, not entered into this public page.</p>
        </section> : <section className="workspace-empty"><div className="empty-mark" aria-hidden="true">{section === 'kitchen' ? '♨' : section === 'tables' ? '▦' : '✳'}</div><p className="eyebrow">WAITING FOR LIVE DATA</p><h2>{empty[section][0]}</h2><p>{empty[section][1]}</p><span>No demo data · Nothing has been saved</span></section>}
        <footer className="staff-footer"><span>AI CAFÉ OPERATIONS</span><span>Customer and staff experiences are kept separate.</span></footer>
      </main>
    </div>
  </div>;
}
export default function App() {
  const [section, setSection] = useState(sectionFromHash);
  useEffect(() => {
    const sync = () => setSection(sectionFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  const navigate = (next) => { setSection(next); window.location.hash = next === 'public' ? 'home' : `staff/${next}`; };
  return section === 'public' ? <PublicSite onStaff={() => navigate('overview')} /> : <StaffWorkspace section={section} navigate={navigate} onPublic={() => navigate('public')} />;
}
