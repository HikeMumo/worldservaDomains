import { FormEvent, useState } from 'react';
import { ArrowRight, Globe2, Search, ShieldCheck } from 'lucide-react';

const extensions = ['.com', '.co.ke', '.org', '.net', '.africa', '.io'];

function App() {
  const [domain, setDomain] = useState('');
  const [submittedDomain, setSubmittedDomain] = useState('');
  const [message, setMessage] = useState('');

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/$/, '');
    if (
      !clean ||
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z]{2,})+$/.test(clean)
    ) {
      setSubmittedDomain('');
      setMessage('Enter a valid domain name, such as example.com.');
      return;
    }
    setSubmittedDomain(clean);
    setMessage(
      'Live registrar availability checks are not connected yet. No availability claim or registration has been made.'
    );
  }

  function chooseExtension(extension: string) {
    const base = domain
      .trim()
      .split('.')[0]
      .replace(/[^a-z0-9-]/gi, '')
      .toLowerCase();
    if (base) setDomain(base + extension);
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Worldserva Domains home">
          <span className="brand-mark">
            <Globe2 size={27} strokeWidth={1.6} />
          </span>
          <span>
            <strong>WORLDSERVA</strong>
            <small>DOMAINS</small>
          </span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#extensions">Extensions</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <a className="nav-cta" href="#search">
          Find a domain <ArrowRight size={15} />
        </a>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" /> YOUR NAME. YOUR PLACE ONLINE.
            </p>
            <h1>
              Make the internet
              <br />
              <em>know your name.</em>
            </h1>
            <p className="hero-description">
              Find the domain that gives your idea, business, or next chapter a
              home.
            </p>
            <form className="domain-search" id="search" onSubmit={handleSearch}>
              <label className="sr-only" htmlFor="domain-input">
                Search a domain name
              </label>
              <Search size={20} />
              <input
                id="domain-input"
                autoComplete="off"
                spellCheck={false}
                value={domain}
                onChange={event => {
                  setDomain(event.target.value);
                  setMessage('');
                }}
                placeholder="Enter the name you have in mind"
              />
              <button type="submit">
                Search <ArrowRight size={17} />
              </button>
            </form>
            <div
              className="extension-picks"
              aria-label="Popular domain extensions"
            >
              <span>Popular:</span>
              {extensions.map(extension => (
                <button
                  key={extension}
                  type="button"
                  onClick={() => chooseExtension(extension)}
                >
                  {extension}
                </button>
              ))}
            </div>
            {message && (
              <div className="search-message" role="status">
                {message}
              </div>
            )}
            {submittedDomain && (
              <div className="domain-result" aria-live="polite">
                <div>
                  <span className="result-kicker">YOUR SEARCH</span>
                  <strong>{submittedDomain}</strong>
                </div>
                <span className="coming-soon">Registration coming soon</span>
              </div>
            )}
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="globe-core">
              <Globe2 size={146} strokeWidth={0.65} />
            </div>
            <span className="orbit-label label-com">.COM</span>
            <span className="orbit-label label-ke">.CO.KE</span>
            <span className="orbit-label label-africa">.AFRICA</span>
            <span className="orbit-label label-net">.NET</span>
          </div>
        </section>

        <section className="trust-strip">
          <div>
            <ShieldCheck size={18} />
            <span>Clear, honest domain search</span>
          </div>
          <span className="strip-divider" />
          <p>
            Availability and registration will activate after registrar
            connectivity is ready.
          </p>
        </section>

        <section className="extensions-section" id="extensions">
          <div className="section-heading">
            <p className="eyebrow">FIND YOUR FIT</p>
            <h2>A name for every ambition.</h2>
          </div>
          <div className="extension-grid">
            {extensions.map((extension, index) => (
              <button
                className="extension-tile"
                key={extension}
                type="button"
                onClick={() => chooseExtension(extension)}
              >
                <span className="tile-number">0{index + 1}</span>
                <strong>{extension}</strong>
                <span className="tile-caption">Availability check soon</span>
                <ArrowRight className="tile-arrow" size={17} />
              </button>
            ))}
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div>
            <p className="eyebrow">A SIMPLE START</p>
            <h2>
              Your next address
              <br />
              <em>starts with a name.</em>
            </h2>
          </div>
          <div className="steps">
            <article>
              <span>01</span>
              <h3>Search your idea</h3>
              <p>Type the name you want to bring online.</p>
            </article>
            <article>
              <span>02</span>
              <h3>Check availability</h3>
              <p>
                Live checks will appear once our registrar connection is active.
              </p>
            </article>
            <article>
              <span>03</span>
              <h3>Make it yours</h3>
              <p>
                Registration, transfers, and domain management are coming next.
              </p>
            </article>
          </div>
        </section>
      </main>

      <footer>
        <a className="brand footer-brand" href="#home">
          <span className="brand-mark">
            <Globe2 size={21} strokeWidth={1.6} />
          </span>
          <span>
            <strong>WORLDSERVA</strong>
            <small>DOMAINS</small>
          </span>
        </a>
        <p>One name. A world of possibility.</p>
        <span className="footer-note">
          Domain registration service · Launching soon
        </span>
      </footer>
    </div>
  );
}

export default App;
