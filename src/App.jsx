const workstreams = [
  {
    number: '01',
    title: 'Public café menu',
    description: 'Connect the customer-facing menu to verified backend endpoints.',
    status: 'Next priority',
  },
  {
    number: '02',
    title: 'Staff workspace',
    description: 'Build responsive sign-in and order entry where supported by existing APIs.',
    status: 'Planned',
  },
  {
    number: '03',
    title: 'Manager workspace',
    description: 'Add management workflows after the API contract and roles are audited.',
    status: 'Planned',
  },
];

export default function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="AI Café home">
          <span className="wordmark-mark" aria-hidden="true">a</span>
          <span>ai café</span>
        </a>
        <span className="topbar-note">Frontend workspace</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">THE CAFÉ, CONNECTED</p>
        <h1 id="page-title">A better day<br />starts <em>here.</em></h1>
        <p className="intro-copy">
          The frontend foundation is in place. We’ll connect real café workflows
          after checking the existing backend API contract.
        </p>
        <span className="status-pill"><span aria-hidden="true" /> Foundation initialized</span>
      </section>

      <section className="work-section" aria-labelledby="work-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">BUILDING IN SEQUENCE</p>
            <h2 id="work-title">What’s taking shape</h2>
          </div>
          <span className="section-count">01 — 03</span>
        </div>
        <div className="work-list">
          {workstreams.map((item) => (
            <article className="work-card" key={item.number}>
              <span className="work-number">{item.number}</span>
              <div className="work-copy">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
              <span className={item.status === 'Next priority' ? 'work-status next' : 'work-status'}>
                {item.status}
              </span>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <span>AI CAFÉ · FRONTEND</span>
        <span>Built for every seat at the table.</span>
      </footer>
    </main>
  );
}
