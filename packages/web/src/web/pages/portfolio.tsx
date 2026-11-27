import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Menu,
  X,
  MapPin,
  Languages,
  Linkedin,
  Github,
  Compass,
  Sprout,
  ChartNoAxesCombined,
  GraduationCap,
  HeartHandshake,
  Check,
} from "lucide-react";

const navigation = [
  ["about", "About"],
  ["experience", "Experience"],
  ["skills", "Skills"],
  ["highlights", "Highlights"],
  ["tools", "Tools & Calculators"],
  ["resources", "Resources"],
  ["contact", "Contact"],
];
const experience = [
  {
    role: "Financial Planner, Imperial Service",
    company: "CIBC",
    place: "Newmarket, Ontario",
    date: "May 2016 — Present",
    uncertain: true,
    bullets: [
      "Developed comprehensive financial plans aligned with individual goals, retirement priorities and investment needs.",
      "Built long-term relationships through clear communication and a thoughtful understanding of each client’s situation.",
    ],
  },
  {
    role: "Financial Service Representative",
    company: "CIBC",
    place: "Newmarket, Ontario",
    date: "December 2013 — December 2015",
    uncertain: true,
    bullets: [
      "Led discovery conversations to understand financial needs and explain appropriate options.",
      "Supported day-to-day client needs with accurate documentation and attentive service.",
    ],
  },
  {
    role: "Financial Sales Representative",
    company: "SDI Marketing",
    place: "Montreal, Quebec",
    date: "December 2011 — December 2013",
    uncertain: true,
    bullets: [
      "Explained financial-service offerings through conversations focused on client needs.",
      "Developed client relationships through consistent follow-up and straightforward communication.",
    ],
  },
  {
    role: "Customer Service Representative",
    company: "Sears",
    place: "Montreal, Quebec",
    date: "December 2009 — December 2011",
    bullets: [
      "Provided front-line customer support and resolved service requests in a high-volume environment.",
    ],
  },
  {
    role: "Dealer Network Business Developer",
    company: "Toyota Motor Corporation",
    place: "Iran",
    date: "December 2006 — December 2009",
    uncertain: true,
    bullets: [
      "Supported dealer network development and evaluated operational performance.",
      "Prepared market assessments to help inform business decisions.",
    ],
  },
  {
    role: "Financial Advisor",
    company: "Parsian Bank",
    place: "Iran",
    date: "December 1999 — December 2003",
    uncertain: true,
    bullets: ["Helped individuals understand financial options and plan around their needs."],
  },
];
const skillGroups = [
  {
    number: "01",
    icon: Compass,
    title: "Financial planning",
    text: "Putting the pieces together.",
    items: [
      "Retirement planning",
      "Investment planning",
      "Saving & budgeting",
      "Education savings",
      "Major life changes",
    ],
  },
  {
    number: "02",
    icon: HeartHandshake,
    title: "Client relationships",
    text: "People before the numbers.",
    items: [
      "Understanding individual goals",
      "Clear communication",
      "Long-term relationships",
      "Professional ethics",
      "Thoughtful progress reviews",
    ],
  },
  {
    number: "03",
    icon: ChartNoAxesCombined,
    title: "Analysis & perspective",
    text: "Informed, considered decisions.",
    items: [
      "Financial analysis",
      "Risk awareness",
      "Portfolio strategy",
      "Market assessment",
      "Business development",
    ],
  },
];

export default function Portfolio() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("");
  const [draftReady, setDraftReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08 },
    );
    document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
    const sectionObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        }),
      { rootMargin: "-18% 0px -55% 0px" },
    );
    document
      .querySelectorAll("main section[id]")
      .forEach((element) => sectionObserver.observe(element));
    // Links like /#contact from other pages arrive before this page renders, so scroll once it exists.
    const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
    if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "start", behavior: "instant" }));
    return () => {
      observer.disconnect();
      sectionObserver.disconnect();
    };
  }, []);
  function prepareEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`Financial planning enquiry from ${data.get("name")}`);
    const body = encodeURIComponent(
      `Name: ${data.get("name")}\nEmail: ${data.get("email")}\n\n${data.get("message")}`,
    );
    window.location.href = `mailto:alireza.yaraghi@gmail.com?subject=${subject}&body=${body}`;
    setDraftReady(true);
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="nav-inner container">
          <a href="#home" className="brand" aria-label="Ali-Reza Yaraghi home">
            <span className="monogram">
              AY<span>.</span>
            </span>
            <span className="brand-name">
              ALI-REZA YARAGHI<span>FINANCIAL PLANNER</span>
            </span>
          </a>
          <button
            className="menu-toggle"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav
            id="navigation"
            className={menuOpen ? "nav-links open" : "nav-links"}
            aria-label="Main navigation"
          >
            {navigation.map(([id, label]) => (
              <a
                key={id}
                href={id === "tools" || id === "resources" ? `/${id}` : `#${id}`}
                aria-current={active === id ? "location" : undefined}
                className={`${active === id ? "active" : ""} ${id === "contact" ? "nav-contact" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                {id === "contact" ? "Let’s Connect" : label}
                {id === "contact" && <ArrowUpRight size={15} />}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="portfolio-page">
        <section className="hero container" id="home">
          <div className="hero-copy entrance">
            <p className="eyebrow">
              <span className="small-dot" /> A PERSONAL APPROACH TO FINANCIAL PLANNING
            </p>
            <h1>
              A clear plan for
              <br />
              your{" "}
              <em>
                financial
                <br className="desktop-break" /> future.
              </em>
            </h1>
            <p className="hero-name">
              Ali-Reza Yaraghi <span> / </span> Financial Planner
            </p>
            <p className="hero-tagline">
              Helping individuals and families make informed financial decisions, prepare for
              retirement, and work toward what matters most.
            </p>
            <div className="hero-actions">
              <a className="button primary" href="#contact">
                Let’s Connect <ArrowUpRight size={18} />
              </a>
              <a className="text-link" href="#about">
                Meet Ali <ArrowRight size={17} />
              </a>
            </div>
            <p className="hero-location">
              <MapPin size={15} /> Aurora · Newmarket · York Region, Ontario
            </p>
          </div>
          <div className="hero-visual entrance">
            <div className="portrait-frame">
              <div className="portrait-lines" aria-hidden="true" />
              <span className="portrait-label">CLARITY. CONFIDENCE. DIRECTION.</span>
              <img
                src="/images/ali-portrait.png"
                alt="Ali-Reza Yaraghi in a suit"
                width="400"
                height="400"
                fetchPriority="high"
              />
              <div className="portrait-caption">
                <span>Hi, I’m Ali.</span>
                <p>Your goals. A thoughtful plan.</p>
              </div>
            </div>
            <div className="credential-float">
              <span className="credential-icon">
                <GraduationCap size={22} />
              </span>
              <div>
                <strong>PFP · QAFP · MBA</strong>
                <span>Experience with perspective.</span>
              </div>
            </div>
            <div className="visual-note">
              <span>PERSONAL FINANCIAL PLANNING</span>
              <span>01 /</span>
            </div>
          </div>
        </section>
        <div className="credentials-strip">
          <div className="container credential-grid">
            <div>
              <span>PROFESSIONAL DESIGNATIONS</span>
              <strong>
                PFP <i> / </i> QAFP
              </strong>
            </div>
            <div>
              <span>EDUCATION</span>
              <strong>
                Graduate Diploma in Finance <small>McGill University</small>
              </strong>
            </div>
            <div>
              <span>BUSINESS PERSPECTIVE</span>
              <strong>Master of Business Administration</strong>
            </div>
            <div>
              <span>LET’S TALK</span>
              <strong>English & Persian (Farsi)</strong>
            </div>
          </div>
        </div>

        <section id="about" className="section container about-section reveal">
          <div className="section-side">
            <p className="eyebrow">01 / ABOUT ALI</p>
            <h2>
              Good planning
              <br />
              starts with <em>you.</em>
            </h2>
            <div className="about-note">
              <Sprout size={25} strokeWidth={1.4} />
              <p>
                Real conversations.
                <br />
                Thoughtful decisions.
                <br />A plan that feels like yours.
              </p>
            </div>
          </div>
          <div className="about-copy">
            <p className="large-copy">
              I’m Ali, a financial planner who believes understanding your life is just as important
              as understanding your finances.
            </p>
            <p>
              My background spans financial planning, client relationships and business development,
              supported by PFP and QAFP designations, a Graduate Diploma in Finance from McGill
              University, and an MBA. Based in Aurora and connected to Newmarket and York Region,
              Ontario, I bring a thoughtful, personal approach to helping individuals and families
              understand their finances, clarify their goals and plan for the future in English or
              Persian (Farsi).
            </p>
            <div className="about-meta">
              <span>
                <MapPin size={16} /> York Region, Ontario
              </span>
              <span>
                <Languages size={17} /> English · Persian (Farsi)
              </span>
            </div>
          </div>
        </section>

        <section id="experience" className="experience-section">
          <div className="container section">
            <div className="section-heading reveal">
              <div>
                <p className="eyebrow">02 / EXPERIENCE</p>
                <h2>
                  A career built
                  <br />
                  around <em>people.</em>
                </h2>
              </div>
              <p>
                From everyday financial conversations to long-term planning, a consistent focus on
                understanding what matters.
              </p>
            </div>
            <div className="timeline">
              {experience.map((item, index) => (
                <article className="timeline-item reveal" key={item.company + item.role}>
                  <div className="timeline-date">
                    <span>{item.date}</span>
                    {item.uncertain && <small>Dates to confirm</small>}
                    <span className="timeline-index">0{index + 1}</span>
                  </div>
                  <div className="timeline-detail">
                    <h3>{item.role}</h3>
                    <p className="company">
                      {item.company}
                      <span> / </span>
                      {item.place}
                    </p>
                    <ul>
                      {item.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
            <p className="source-note">
              Employment history follows the supplied résumé. Marked dates differ from the supplied
              professional profile and need confirmation. Employer names are included for background
              only, not endorsement.
            </p>
          </div>
        </section>

        <section id="skills" className="section container">
          <div className="section-heading reveal">
            <div>
              <p className="eyebrow">03 / SKILLS & FOCUS</p>
              <h2>
                The whole picture.
                <br />
                <em>Not just the numbers.</em>
              </h2>
            </div>
            <p>
              Areas of expertise that help connect today’s decisions with tomorrow’s priorities.
            </p>
          </div>
          <div className="skills-grid">
            {skillGroups.map((group) => (
              <article className="skill-group reveal" key={group.title}>
                <div className="skill-top">
                  <group.icon size={27} strokeWidth={1.5} />
                  <span>{group.number}</span>
                </div>
                <h3>{group.title}</h3>
                <p>{group.text}</p>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>
                      <span className="tiny-dot" />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="source-note">
            These are areas of professional focus, not an offer of specific financial products or a
            statement of product authorization.
          </p>
        </section>

        <section id="highlights" className="highlights-section">
          <div className="container section">
            <div className="section-heading reveal">
              <div>
                <p className="eyebrow">04 / SELECTED HIGHLIGHTS</p>
                <h2>
                  Thoughtful work.
                  <br />
                  <em>Meaningful direction.</em>
                </h2>
              </div>
              <p>A few threads from my professional background, with room to share more.</p>
            </div>
            <div className="highlights-grid">
              <article className="highlight feature reveal">
                <span className="eyebrow">PROFESSIONAL FOCUS</span>
                <div className="highlight-symbol">
                  <Compass size={54} strokeWidth={1} />
                </div>
                <h3>
                  Connecting goals
                  <br />
                  with a practical plan.
                </h3>
                <p>
                  Experience developing comprehensive financial plans that bring retirement
                  priorities and investment needs into one clear conversation.
                </p>
                <span className="highlight-footer">
                  FINANCIAL PLANNING <ArrowUpRight size={20} />
                </span>
              </article>
              <div className="highlight-stack">
                <article className="highlight reveal">
                  <span className="eyebrow">A BROADER PERSPECTIVE</span>
                  <h3>
                    Financial knowledge.
                    <br />A business-minded lens.
                  </h3>
                  <p>
                    Financial planning experience complemented by finance education, an MBA and a
                    background in business development.
                  </p>
                </article>
                <article className="highlight placeholder reveal">
                  <span className="placeholder-label">PLACEHOLDER · TO BE ADDED</span>
                  <h3>A project worth sharing.</h3>
                  <p>
                    Add an approved project title, your contribution and a short description here.
                    No client details or results have been assumed.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="section container contact-section reveal">
          <div>
            <p className="eyebrow">05 / LET’S CONNECT</p>
            <h2>
              Your next chapter
              <br />
              starts with a<br />
              <em>conversation.</em>
            </h2>
            <p className="contact-intro">
              Have a question or want to introduce yourself?
              <br />
              I’d be happy to hear what’s on your mind.
            </p>
            <a className="email-link" href="mailto:alireza.yaraghi@gmail.com">
              alireza.yaraghi@gmail.com <ArrowUpRight size={19} />
            </a>
            <div className="social-links">
              <a
                href="https://www.linkedin.com/in/ali-reza-yaraghi-97291420"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Linkedin size={17} /> LinkedIn <ArrowUpRight size={14} />
              </a>
              <span>
                <Github size={17} /> GitHub <small>Link to be added</small>
              </span>
            </div>
          </div>
          <form onSubmit={prepareEmail} className="contact-form">
            <h3>A simple hello is a good start.</h3>
            <p>
              This form prepares an email draft in your email app. You review and send it yourself.
            </p>
            <div className="form-row">
              <label htmlFor="name">
                Your name
                <input
                  id="name"
                  aria-label="Your name"
                  name="name"
                  placeholder="Full name"
                  autoComplete="name"
                  required
                  maxLength={100}
                />
              </label>
              <label htmlFor="email">
                Your email
                <input
                  id="email"
                  aria-label="Your email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  maxLength={200}
                />
              </label>
            </div>
            <label htmlFor="message">
              Your message
              <textarea
                id="message"
                aria-label="Your message"
                name="message"
                placeholder="What would you like to talk about?"
                rows={4}
                required
                maxLength={2000}
              />
            </label>
            <p className="privacy-note">
              Please don’t include account numbers or sensitive financial information.
            </p>
            <button className="button primary" type="submit">
              Prepare email <ArrowUpRight size={18} />
            </button>
            {draftReady && (
              <output className="form-feedback" aria-live="polite">
                <Check size={18} /> Email draft requested. Nothing has been sent. If your email app
                didn’t open, use the email link.
              </output>
            )}
          </form>
        </section>
      </main>
      <footer>
        <div className="container footer-inner">
          <a className="footer-brand" href="#home">
            Ali-Reza Yaraghi<span>Financial Planner · PFP · QAFP · MBA</span>
          </a>
          <p>
            © {new Date().getFullYear()} Ali-Reza Yaraghi
            <br />
            Personal professional profile.
          </p>
          <a className="back-top" href="#home">
            Back to top <ArrowUpRight size={16} />
          </a>
        </div>
      </footer>
    </>
  );
}
