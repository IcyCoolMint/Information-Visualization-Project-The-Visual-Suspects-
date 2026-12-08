import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { PAGES } from "./components.jsx";
import Intro from "./pages/Intro.jsx";
import Q1Map from "./pages/Q1Map.jsx";
import Q2Scatter from "./pages/Q2Scatter.jsx";
import Q3Airlines from "./pages/Q3Airlines.jsx";
import Q4Seasonality from "./pages/Q4Seasonality.jsx";
import Q5HourOfDay from "./pages/Q5HourOfDay.jsx";
import Q6Routes from "./pages/Q6Routes.jsx";
import Q7Volume from "./pages/Q7Volume.jsx";
import Q8Failures from "./pages/Q8Failures.jsx";
import Conclusion from "./pages/Conclusion.jsx";
import { Q58Provider } from "./q58/shared.jsx";

const CHAPTERS = [Q1Map, Q2Scatter, Q3Airlines, Q4Seasonality, Q5HourOfDay, Q6Routes, Q7Volume, Q8Failures];

function visibleStorySection() {
  const headerBottom = document.querySelector(".topbar").getBoundingClientRect().bottom;
  const sections = [...document.querySelectorAll("[data-story-section]")];
  return (sections.filter(node => node.getBoundingClientRect().top <= headerBottom + 32).at(-1) || sections[0])?.dataset.storySection;
}

function StoryView({ onSectionChange }) {
  const { section = "overview" } = useParams();
  const { key } = useLocation();
  const story = useRef(null);
  const valid = section === "overview" || section === "conclusion" || PAGES.some(p => p.path === `/${section}`);

  useEffect(() => {
    if (!valid) return;
    const root = story.current;
    const target = root.querySelector(`[data-story-section="${section}"]`);
    const scrollWhenReady = () => {
      if ([...root.querySelectorAll(".status")].some(node => node.textContent.trim() === "Loading data…")) return;
      observer.disconnect();
      const headerHeight = document.querySelector(".topbar").offsetHeight;
      window.scrollTo({ top: section === "overview" ? 0 : window.scrollY + target.getBoundingClientRect().top - headerHeight - 16, behavior: "auto" });
      onSectionChange(section);
    };
    const observer = new MutationObserver(scrollWhenReady);
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    scrollWhenReady();
    return () => observer.disconnect();
  }, [section, key, valid, onSectionChange]);

  if (!valid) return <Navigate to="/story" replace />;
  return (
    <div className="story-view" ref={story}>
      <section data-story-section="overview"><Intro story /></section>
      {CHAPTERS.map((Page, i) => (
        <section key={PAGES[i].path} data-story-section={PAGES[i].path.slice(1)}>
          <Page />
          <button type="button" className="back-to-nav" onClick={() => window.scrollTo({ top: 0, behavior: "auto" })}>↑ Back to top</button>
        </section>
      ))}
      <section data-story-section="conclusion">
        <Conclusion />
        <button type="button" className="back-to-nav" onClick={() => window.scrollTo({ top: 0, behavior: "auto" })}>↑ Back to top</button>
      </section>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const inStory = pathname === "/story" || pathname.startsWith("/story/");
  const [visibleSection, setVisibleSection] = useState("overview");
  const nav = useRef(null);
  useEffect(() => {
    if (!inStory) window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, inStory]);
  useEffect(() => {
    const active = nav.current.querySelector(".active");
    if (active) {
      const navBounds = nav.current.getBoundingClientRect();
      const activeBounds = active.getBoundingClientRect();
      if (activeBounds.right > navBounds.right) nav.current.scrollLeft += activeBounds.right - navBounds.right;
      if (activeBounds.left < navBounds.left) nav.current.scrollLeft += activeBounds.left - navBounds.left;
    }
  }, [pathname, inStory, visibleSection]);
  useEffect(() => {
    if (!inStory) return;
    const update = () => {
      const current = visibleStorySection();
      if (current) setVisibleSection(current);
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [inStory]);
  const toView = path => inStory ? `/story${path === "/" ? "" : path}` : path;
  const sectionLink = (path, content) => {
    if (inStory) {
      const active = visibleSection === (path === "/" ? "overview" : path.slice(1));
      return <Link key={path} to={toView(path)} className={active ? "active" : ""} aria-current={active ? "location" : undefined}>{content}</Link>;
    }
    return <NavLink key={path} to={path} end={path === "/"} className={({ isActive }) => (isActive ? "active" : "")}>{content}</NavLink>;
  };
  const switchLayout = () => {
    if (!inStory) {
      navigate(`/story${pathname === "/" ? "" : pathname}`);
      return;
    }
    const section = visibleStorySection() || "overview";
    navigate(section === "overview" ? "/" : `/${section}`);
  };
  return (
    <div className={`app${inStory ? " story-layout" : ""}`}>
      <header className="topbar">
        <div className="brand">
          {inStory ? (
            <><span className="brand-mark" aria-hidden="true">VS</span><span className="brand-story">The Visual Suspects<small>Flight delay explorer</small></span></>
          ) : <>Delayed <span>50 US airports, 2023-2025</span></>}
        </div>
        <button type="button" className="layout-switch" onClick={switchLayout} aria-label={`Switch to ${inStory ? "chapter" : "story"} view`}>
          <span className="switch-prefix">Switch to </span>{inStory ? "chapter" : "story"} view
        </button>
        <nav ref={nav} aria-label="Dashboard sections">
          {sectionLink("/", "Overview")}
          {PAGES.map((p, i) => sectionLink(p.path, <><b>{i + 1}</b> {inStory ? p.navLabel : p.label}</>))}
          {sectionLink("/conclusion", "Conclusion")}
        </nav>
      </header>
      <main>
        <Q58Provider>
          <Routes>
            <Route path="/" element={<Intro />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route path="/volume" element={<Q1Map />} />
            <Route path="/size" element={<Q2Scatter />} />
            <Route path="/airlines" element={<Q3Airlines />} />
            <Route path="/seasons" element={<Q4Seasonality />} />
            <Route path="/hours" element={<Q5HourOfDay />} />
            <Route path="/routes" element={<Q6Routes />} />
            <Route path="/busy" element={<Q7Volume />} />
            <Route path="/failures" element={<Q8Failures />} />
            <Route path="/conclusion" element={<Conclusion />} />
            <Route path="/story/:section?" element={<StoryView onSectionChange={setVisibleSection} />} />
          </Routes>
        </Q58Provider>
      </main>
      <footer className="foot">
        Data: US scheduled-flight records, 2023-2025, top 50 airports by scheduled volume. A delay is an arrival 15+ minutes late.
        <p>AI assistance: Claude and GitHub Copilot assisted with dashboard code; Copilot also assisted with the combined dashboard's summaries and wording.</p>
        <details>
          <summary>AI assistance disclosure</summary>
          <p>As documented by the team, Claude assisted with the Q1-Q4 dashboard frontend and with Q5-Q8 chart code and wording. GitHub Copilot assisted with the Q5-Q8 dashboard. Copilot also helped combine the chapters into this React dashboard, including the Q5-Q8 charts, filters, statistical summaries, explanatory text and feedback-related revisions.</p>
          <p>The team supplied the research questions and data. The dashboard README records the available disclosure; the team still needs to confirm the full breakdown of earlier AI assistance and its own review before submission.</p>
        </details>
      </footer>
    </div>
  );
}
