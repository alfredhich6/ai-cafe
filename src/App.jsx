import './styles.css';

function MenuConnectionState() {
  return (
    <section className="menu-state" aria-labelledby="menu-state-title" aria-live="polite">
      <div className="menu-state-icon" aria-hidden="true">✳</div>
      <p className="eyebrow">THE MENU</p>
      <h2 id="menu-state-title">A little something is brewing.</h2>
      <p className="menu-state-copy">
        The live menu will appear here as soon as the café API is connected.
        No sample dishes or prices are shown.
      </p>
      <span className="connection-note">
        <span className="connection-dot" aria-hidden="true" />
        Waiting for menu service configuration
      </span>
    </section>
  );
}

export default function App() {
  return (
    <main className="site-shell">
      <header className="site-header">
        <a className="brand" href="#home" aria-label="AI Café home">
          <span className="brand-symbol" aria-hidden="true">a</span><span>ai café</span>
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#menu" aria-current="page">Menu</a><a href="#about">Our café</a>
        </nav>
        <a className="header-action" href="#menu">Explore menu <span aria-hidden="true">↗</span></a>
      </header>
      <section className="hero" id="home" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">GOOD FOOD. GOOD COMPANY.</p>
          <h1 id="hero-title">Make room<br />for <em>something</em><br />lovely.</h1>
          <p className="hero-description">A welcoming corner for slow mornings, good coffee and the little moments worth staying for.</p>
          <a className="primary-link" href="#menu">See what’s on the menu <span aria-hidden="true">↓</span></a>
        </div>
        <div className="hero-art" role="img" aria-label="Abstract warm-toned illustration of a coffee cup">
          <div className="sun-disc" /><div className="cup-shadow" />
          <div className="coffee-cup"><div className="coffee" /></div><div className="cup-handle" />
          <div className="steam steam-one" /><div className="steam steam-two" />
          <span className="art-caption">TAKE A MOMENT</span>
        </div>
        <span className="hero-index">01 / A PLACE TO PAUSE</span>
      </section>
      <section className="menu-section" id="menu" aria-labelledby="menu-title">
        <div className="section-intro">
          <div><p className="eyebrow">FRESH FROM THE COUNTER</p><h2 id="menu-title">Today’s menu<span>.</span></h2></div>
          <p className="section-aside">Made with care. Served with a smile.</p>
        </div>
        <MenuConnectionState />
      </section>
      <section className="about-section" id="about">
        <p className="eyebrow">A LITTLE ABOUT US</p>
        <p className="about-line">The best part of the day<br />is the part we <em>share.</em></p>
      </section>
      <footer className="site-footer">
        <a className="brand footer-brand" href="#home"><span className="brand-symbol" aria-hidden="true">a</span><span>ai café</span></a>
        <span>Good things happen around the table.</span><a href="#home">Back to top ↑</a>
      </footer>
    </main>
  );
}
