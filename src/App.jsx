import { useState } from "react";
import { ArrowUpRight, Film, Globe2, Layers3, LockKeyhole, Menu, X } from "lucide-react";
import { supabase, supabaseConfigured } from "./lib/supabase";

const areas = [
  ["Film & Production", "Develop stories, produce films and manage creative projects.", Film],
  ["Business & Partnerships", "Build partnerships, explore opportunities and grow the company.", Globe2],
  ["Studio & Services", "Discover our catalogue, capabilities and creative services.", Layers3]
];

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(event) {
    event.preventDefault();
    if (!supabaseConfigured) {
      setNotice("Supabase setup is not finished. Add your project URL and publishable key to the deployment environment.");
      return;
    }
    setBusy(true);
    setNotice("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    setNotice(error ? error.message : "Signed in. Your secure workspace will load in the next build step.");
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#home"><span className="brand-mark">29</span><span>2944KNIGHT<small>LIMITED</small></span></a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X /> : <Menu />}</button>
        <nav className={menuOpen ? "nav open" : "nav"}>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <a href="#work" onClick={() => setMenuOpen(false)}>Our work</a>
          <a href="#opportunities" onClick={() => setMenuOpen(false)}>Opportunities</a>
          <button className="nav-login" onClick={() => setLoginOpen(true)}><LockKeyhole size={15}/> Team login</button>
        </nav>
      </header>

      <section className="hero" id="home">
        <div className="hero-glow" />
        <div className="eyebrow"><span /> RWANDA · WORKING WORLDWIDE</div>
        <h1>Ideas into stories.<br/><em>Stories into impact.</em></h1>
        <p className="hero-copy">2944KNIGHT LTD is a creative company building stories, productions and opportunities with a global outlook.</p>
        <div className="hero-actions">
          <a className="primary-btn" href="#work">Explore our work <ArrowUpRight size={17}/></a>
          <a className="text-btn" href="#about">Discover the company</a>
        </div>
        <div className="hero-foot"><span>INDEPENDENT THINKING</span><span>CREATIVE EXECUTION</span><span>GLOBAL AMBITION</span></div>
      </section>

      <section className="section intro" id="about">
        <div className="section-label">01 / WHO WE ARE</div>
        <div><h2>Built to create.<br/><em>Ready to collaborate.</em></h2><p>We bring people, ideas and resources together to develop meaningful creative work and business opportunities. Our platform will make it easier to discover our work and connect with our team.</p></div>
      </section>

      <section className="section work-section" id="work">
        <div className="section-label">02 / WHAT WE DO</div>
        <div className="section-content"><h2>One company.<br/><em>Many possibilities.</em></h2>
          <div className="area-grid">{areas.map(([title, description, Icon]) => <article className="area-card" key={title}><Icon size={23}/><h3>{title}</h3><p>{description}</p><span className="card-line"/></article>)}</div>
        </div>
      </section>

      <section className="opportunity" id="opportunities">
        <div><div className="section-label">03 / CONNECT WITH US</div><h2>Good work starts<br/>with a <em>conversation.</em></h2><p>Explore future projects, partnerships and ways to work with 2944KNIGHT LTD.</p></div>
        <a className="primary-btn" href="mailto:info@2944knight.com">Contact the company <ArrowUpRight size={17}/></a>
      </section>

      <footer><a className="brand" href="#home"><span className="brand-mark">29</span><span>2944KNIGHT<small>LIMITED</small></span></a><span>© {new Date().getFullYear()} 2944KNIGHT LTD. All rights reserved.</span><a href="#home">Back to top ↑</a></footer>

      {loginOpen && <div className="modal-backdrop" role="presentation" onClick={() => setLoginOpen(false)}><section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title" onClick={e => e.stopPropagation()}><button className="close-modal" onClick={() => setLoginOpen(false)} aria-label="Close"><X/></button><div className="section-label">PRIVATE ACCESS</div><h2 id="login-title">Team <em>sign in.</em></h2><p>For the CEO and authorized team members only.</p><form onSubmit={signIn}><label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username"/></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password"/></label><button className="primary-btn full" disabled={busy}>{busy ? "Please wait…" : "Sign in securely"} <ArrowUpRight size={17}/></button></form>{notice && <p className="notice" role="status">{notice}</p>}</section></div>}
    </main>
  );
}