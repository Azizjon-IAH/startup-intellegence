import Image from "next/image";
import { ArrowDown, ArrowUpRight, Facebook, Gamepad2, Instagram, Layers3, LockKeyhole, MapPin, Radio, Sparkles, Youtube } from "lucide-react";
import Script from "next/script";
import { listPublicProjects } from "@/lib/project-store";
import { ProjectInterestForm } from "@/app/project-interest-form";
import { ProjectImageCarousel } from "@/app/project-image-carousel";
import { ThemeSwitcher } from "@/app/theme-switcher";
import type { Project } from "@/lib/projects";

export const dynamic = "force-dynamic";

function getVideoEmbed(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;

    let videoId = "";
    if (parsed.hostname === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
    } else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(parsed.hostname)) {
      videoId = parsed.searchParams.get("v") || parsed.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] || "";
    }

    if (/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}`;
    }
  } catch {
    return null;
  }
  return null;
}

function getSocialPostType(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    if (
      ["x.com", "www.x.com", "twitter.com", "www.twitter.com"].includes(parsed.hostname) &&
      /^\/[^/]+\/status\/\d+/.test(parsed.pathname)
    ) return "x";
    if (
      ["instagram.com", "www.instagram.com"].includes(parsed.hostname) &&
      /^\/(?:p|reel|tv)\/[A-Za-z0-9_-]+\/?/.test(parsed.pathname)
    ) return "instagram";
  } catch {
    return null;
  }
  return null;
}

function SocialPost({ url }: { url: string }) {
  const postType = getSocialPostType(url);
  if (postType === "x") {
    return (
      <blockquote className="twitter-tweet social-post-embed">
        <a href={url} target="_blank" rel="noopener noreferrer">View post on X</a>
      </blockquote>
    );
  }
  if (postType === "instagram") {
    return (
      <blockquote
        className="instagram-media social-post-embed"
        data-instgrm-permalink={url}
        data-instgrm-version="14"
      >
        <a href={url} target="_blank" rel="noopener noreferrer">View post on Instagram</a>
      </blockquote>
    );
  }
  return (
    <a className="project-external-link" href={url} target="_blank" rel="noopener noreferrer">
      Follow project link <ArrowUpRight size={14} />
    </a>
  );
}

function VideoEmbed({ url, projectName }: { url: string; projectName: string }) {
  const embedUrl = getVideoEmbed(url);
  if (!embedUrl) {
    return <a className="project-external-link" href={url} target="_blank" rel="noopener noreferrer">Watch project video <ArrowUpRight size={14} /></a>;
  }

  return (
    <iframe
      className="project-video"
      src={embedUrl}
      title={`${projectName} video`}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
    />
  );
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project-card">
      <div className="project-visual">
        {project.id === "flosser" ? (
          <ProjectImageCarousel />
        ) : project.imageUrls[0] ? (
          <Image
            src={project.imageUrls[0]}
            alt={`${project.name} project`}
            fill
            unoptimized
            sizes="(max-width: 720px) 100vw, 50vw"
            className="project-image"
          />
        ) : (
          <div className="project-placeholder" aria-hidden="true">
            <Layers3 size={34} strokeWidth={1.3} />
            <span>Project imagery coming soon</span>
          </div>
        )}
        <span className="project-stage">{project.stage}</span>
      </div>
      <div className="project-card-content">
        <div className="eyebrow">IAH project</div>
        <h3>{project.name}</h3>
        <p className="project-tagline">{project.tagline}</p>
        <p className="project-description">{project.description}</p>
        {project.videoUrls[0] && <VideoEmbed url={project.videoUrls[0]} projectName={project.name} />}
        {project.videoUrls.length > 1 && (
          <div className="project-link-list">
            {project.videoUrls.slice(1).map((url) => (
              <a className="project-external-link" href={url} key={url} target="_blank" rel="noopener noreferrer">
                View another video <ArrowUpRight size={14} />
              </a>
            ))}
          </div>
        )}
        {project.socialUrls.length > 0 && (
          <div className="project-link-list">
            {project.socialUrls.map((url) => (
              <SocialPost url={url} key={url} />
            ))}
          </div>
        )}
        <ProjectInterestForm projectId={project.id} projectName={project.name} />
      </div>
    </article>
  );
}

export default async function Home() {
  const projects = await listPublicProjects();
  const socialPostTypes = new Set(projects.flatMap((project) => project.socialUrls.map(getSocialPostType)));

  return (
    <>
      {socialPostTypes.has("x") && <Script src="https://platform.twitter.com/widgets.js" strategy="lazyOnload" />}
      {socialPostTypes.has("instagram") && <Script src="https://www.instagram.com/embed.js" strategy="lazyOnload" />}
      <header className="site-header">
        <div className="site-shell header-inner">
          <a className="brand" href="#home" aria-label="Infinity Axis Holding home">
            <span className="brand-mark">IAH</span>
            <span>INFINITY AXIS <b>HOLDING</b></span>
          </a>
          <nav className="main-nav" aria-label="Main navigation">
            <a href="#about">About</a>
            <a href="#focus">Focus areas</a>
            <a href="#projects">Projects</a>
            <a href="#connect">Connect</a>
          </nav>
          <div className="header-actions">
            <ThemeSwitcher />
            <a className="header-cta" href="#projects">Explore projects <ArrowUpRight size={15} /></a>
          </div>
        </div>
      </header>

      <main id="home">
        <section className="hero-section">
          <div className="site-shell hero-layout">
            <div className="hero-copy">
              <div className="eyebrow hero-eyebrow"><span className="eyebrow-dot" /> An independent company from Uzbekistan</div>
              <h1>Ideas with purpose.<br /><span>Built for what’s next.</span></h1>
              <p className="hero-lede">
                Infinity Axis Holding brings together technology, products and new ventures — from games and everyday carry to digital security and FLOSSER.
              </p>
              <div className="hero-actions">
                <a className="button button-dark" href="#projects">Discover our projects <ArrowUpRight size={16} /></a>
                <a className="text-link" href="#about">Meet IAH <ArrowDown size={15} /></a>
              </div>
              <div className="hero-location"><MapPin size={15} /> Tashkent, Uzbekistan <span>·</span> Infinity Axis Holding Ltd</div>
            </div>
            <div className="hero-art" aria-label="Infinity Axis Holding: ideas moving from concept to creation">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="hero-glow" />
              <div className="hero-core"><span>IAH</span><small>IDEAS IN MOTION</small></div>
              <div className="orbit-node node-top"><Sparkles size={17} /></div>
              <div className="orbit-node node-left"><Radio size={17} /></div>
              <div className="orbit-node node-right"><Gamepad2 size={17} /></div>
              <div className="orbit-label label-top">CREATE</div>
              <div className="orbit-label label-bottom">BUILD · EXPLORE · GROW</div>
            </div>
          </div>
          <div className="hero-bottom-line">
            <div className="site-shell hero-bottom-inner">
              <span>Technology</span><i /><span>Products</span><i /><span>New ventures</span>
              <a href="#focus">What we work on <ArrowDown size={14} /></a>
            </div>
          </div>
        </section>

        <section className="about-section section-pad" id="about">
          <div className="site-shell about-grid">
            <div>
              <div className="eyebrow">About the company</div>
              <h2>One holding company.<br /><span>Many ways to make an impact.</span></h2>
            </div>
            <div className="about-copy">
              <p>
                Infinity Axis Holding Ltd (IAH LTD) is a Tashkent-based company building and exploring projects across consumer products, technology and startups. We bring ideas from early concept toward useful, considered products.
              </p>
              <p>
                Our work spans games, EDC and leather goods, protective NFC/RFID systems, FLOSSER projects and the development of new ventures.
              </p>
              <div className="company-facts">
                <div><span>Headquarters</span><strong>Tashkent, Uzbekistan</strong></div>
                <div><span>Founder</span><strong>Azizjon Akbar o‘g‘li Abdumannabov</strong></div>
              </div>
            </div>
          </div>
        </section>

        <section className="focus-section section-pad" id="focus">
          <div className="site-shell">
            <div className="section-heading">
              <div><div className="eyebrow">Where we focus</div><h2>Curiosity across disciplines.</h2></div>
              <p>We connect practical product thinking with new technology, building a diverse portfolio one project at a time.</p>
            </div>
            <div className="focus-grid">
              <article className="focus-card"><span className="focus-icon"><Gamepad2 /></span><span className="focus-number">01 / PLAY</span><h3>Games & experiences</h3><p>Exploring interactive ideas, game concepts and digital experiences.</p></article>
              <article className="focus-card"><span className="focus-icon"><Layers3 /></span><span className="focus-number">02 / MAKE</span><h3>EDC & leather goods</h3><p>Developing useful everyday-carry and leather products with thoughtful protection.</p></article>
              <article className="focus-card"><span className="focus-icon"><LockKeyhole /></span><span className="focus-number">03 / PROTECT</span><h3>NFC & RFID security</h3><p>Working on protective systems designed to help guard information from unauthorized reading.</p></article>
              <article className="focus-card"><span className="focus-icon"><Sparkles /></span><span className="focus-number">04 / BUILD</span><h3>FLOSSER & new ventures</h3><p>Growing a range of projects, ideas and startups under the IAH umbrella.</p></article>
            </div>
          </div>
        </section>

        <section className="projects-section section-pad" id="projects">
          <div className="site-shell">
            <div className="section-heading projects-heading">
              <div><div className="eyebrow">Selected work</div><h2>Projects in motion.</h2></div>
              <p>Follow a project that interests you. Leave your email to receive a thank-you and occasional launch updates. You can unsubscribe any time.</p>
            </div>
            <div className="projects-grid">
              {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
            </div>
          </div>
        </section>

        <section className="connect-section section-pad" id="connect">
          <div className="site-shell connect-layout">
            <div>
              <div className="eyebrow">Stay in the loop</div>
              <h2>Follow the work<br />as it takes shape.</h2>
              <p>See what we’re building, where we’re exploring, and what comes next.</p>
            </div>
            <div className="social-grid">
              <a className="social-card" href="https://x.com/aziz_build" target="_blank" rel="noopener noreferrer">
                <span className="social-symbol">𝕏</span><span><b>X</b><small>@aziz_build</small></span><ArrowUpRight size={18} />
              </a>
              <a className="social-card" href="https://www.instagram.com/infinity_axis_holdings/" target="_blank" rel="noopener noreferrer">
                <Instagram size={21} /><span><b>Instagram</b><small>@infinity_axis_holdings</small></span><ArrowUpRight size={18} />
              </a>
              <a className="social-card" href="https://www.facebook.com/InfinityAxisHolding" target="_blank" rel="noopener noreferrer">
                <Facebook size={21} /><span><b>Facebook</b><small>InfinityAxisHolding</small></span><ArrowUpRight size={18} />
              </a>
              <a className="social-card" href="https://www.youtube.com/@InfinityAxisHoldings" target="_blank" rel="noopener noreferrer">
                <Youtube className="youtube-mark" size={21} /><span><b>YouTube</b><small>@InfinityAxisHoldings</small></span><ArrowUpRight size={18} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-shell footer-inner">
          <a className="brand footer-brand" href="#home"><span className="brand-mark">IAH</span><span>INFINITY AXIS <b>HOLDING</b></span></a>
          <span>Building ideas in Tashkent, Uzbekistan.</span>
          <a href="#about">About IAH <ArrowUpRight size={14} /></a>
          <small>© {new Date().getFullYear()} Infinity Axis Holding Ltd</small>
        </div>
      </footer>
    </>
  );
}
