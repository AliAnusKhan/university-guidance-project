import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Brain,
  BrainCircuit,
  ChartColumn,
  Check,
  ChevronDown,
  Cpu,
  FlaskConical,
  GraduationCap,
  Layers,
  type LucideIcon,
  MessageSquareText,
  MessagesSquare,
  Microscope,
  MonitorPlay,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { CountUp } from "@/components/count-up";
import { CircuitGraphic } from "@/components/landing/circuit-graphic";
import { SiteHeader } from "@/components/site-header";
import { courses, offerings, siteConfig, type Course } from "@/config/site";
import { getPlatformStats, type PlatformStats } from "@/lib/stats";
import { cn } from "@/lib/utils";

const COURSE_ICONS: Record<Course["icon"], LucideIcon> = {
  brain: Brain,
  cpu: Cpu,
  chart: ChartColumn,
  layers: Layers,
  message: MessageSquareText,
};

const ACCENTS: Record<Course["accent"], { icon: string; glow: string; bar: string }> = {
  blue: { icon: "bg-primary/15 text-primary ring-primary/30", glow: "group-hover:shadow-glow", bar: "from-primary" },
  cyan: { icon: "bg-cyber/10 text-cyber ring-cyber/30", glow: "group-hover:shadow-[0_0_0_1px_rgba(34,211,238,0.35),0_8px_30px_-6px_rgba(34,211,238,0.45)]", bar: "from-cyber" },
  green: { icon: "bg-neon/10 text-neon ring-neon/30", glow: "group-hover:shadow-neon", bar: "from-neon" },
  violet: { icon: "bg-violet-500/15 text-violet-300 ring-violet-400/30", glow: "group-hover:shadow-[0_0_0_1px_rgba(167,139,250,0.35),0_8px_30px_-6px_rgba(139,92,246,0.45)]", bar: "from-violet-400" },
  sky: { icon: "bg-sky-500/15 text-sky-300 ring-sky-400/30", glow: "group-hover:shadow-[0_0_0_1px_rgba(56,189,248,0.35),0_8px_30px_-6px_rgba(56,189,248,0.45)]", bar: "from-sky-400" },
};

const WHY = [
  { icon: Microscope, title: "Researcher-led mentoring", description: "Learn from practitioners who publish, build and supervise AI research." },
  { icon: Rocket, title: "Project-based learning", description: "Every program is built around hands-on projects you can show employers." },
  { icon: FlaskConical, title: "End-to-end research support", description: "From topic selection and literature review to analysis and publication." },
  { icon: MessagesSquare, title: "Real-time collaboration", description: "Chat with your mentor, share files and track progress live." },
  { icon: ShieldCheck, title: "Confidential & secure", description: "Your data, drafts and research stay private to you and your expert." },
  { icon: MonitorPlay, title: "Flexible & online", description: "Learn and get guidance from anywhere, on a schedule that suits you." },
];

const FAQ = [
  {
    q: "Who can join FutureMind?",
    a: "Students, graduates and professionals who want to learn AI and data skills — and researchers who need guidance with an FYP, thesis or paper.",
  },
  {
    q: "How does research support work?",
    a: "Create an account, post your request with files, budget and deadline. An admin assigns a matching expert and you collaborate through live chat until delivery.",
  },
  {
    q: "Can I ask for changes to delivered work?",
    a: "Yes. Review every delivery and either accept it or request a revision with written feedback.",
  },
  {
    q: "Is my research kept private?",
    a: "Files are stored in private storage and chats are visible only to you, your assigned expert and platform admins.",
  },
];

export default function Home() {
  return (
    // TODO(step 5): move to the light design system and drop the `dark` wrapper.
    <div className="dark flex min-h-svh flex-col bg-navy-950 font-sans text-foreground">


      <SiteHeader />

      <main className="flex-1">
        {/* ================= HERO ================= */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="bg-grid absolute inset-0 mask-[radial-gradient(ellipse_80%_70%_at_60%_30%,black,transparent)]" />
            <div className="absolute -top-40 right-[-10%] size-[720px] rounded-full bg-primary/20 blur-[140px]" />
            <div className="absolute bottom-[-20%] left-[-10%] size-[520px] rounded-full bg-cyber/10 blur-[120px]" />
          </div>

          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-16 pb-28 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20 lg:pb-36">
            <div className="text-center lg:text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-[11px] tracking-wider text-cyber uppercase">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-neon opacity-70" />
                  <span className="relative inline-flex size-2 rounded-full bg-neon" />
                </span>
                AI · Research · Education
              </span>

              <h1 className="mt-6 text-4xl leading-[1.05] font-bold sm:text-5xl xl:text-[4rem]">
                <span className="block text-foreground">Empowering Minds.</span>
                <span className="text-glow mt-1 block bg-linear-to-r from-cyber via-primary to-[#5b8cff] bg-clip-text text-transparent">
                  Building the Future
                </span>
                <span className="block">
                  with <span className="text-neon">AI</span> &amp; Research.
                </span>
              </h1>

              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground lg:mx-0">
                Learn industry-ready AI skills and get expert guidance on your final year project,
                thesis and research publications — {siteConfig.name} brings education and
                research excellence under one roof.
              </p>

              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <a
                  href="#courses"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-primary to-[#3b82f6] px-6 font-semibold text-white shadow-glow transition-all hover:brightness-110"
                >
                  <GraduationCap className="size-5" /> Explore Courses
                </a>
                <a
                  href="#services"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-neon/40 bg-neon/5 px-6 font-semibold text-neon transition-all hover:bg-neon/10 hover:shadow-neon"
                >
                  Our Services <ArrowRight className="size-4" />
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground lg:justify-start">
                {["Hands-on AI projects", "FYP & thesis mentoring", "Publication support"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="size-4 text-neon" strokeWidth={2.5} /> {t}
                  </li>
                ))}
              </ul>
            </div>

            <CircuitGraphic className="mx-auto w-full max-w-[560px]" />
          </div>

          {/* ================= LIVE STATS BAR ================= */}
          <div className="relative mx-auto -mt-16 max-w-7xl px-4 pb-8 sm:px-6">
            <Suspense fallback={<StatsBar live={null} />}>
              <LiveStats />
            </Suspense>
          </div>
        </section>

        {/* ================= DUAL OFFERINGS ================= */}
        <section id="services" className="relative scroll-mt-20 py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="What we offer"
              title={
                <>
                  Education &amp; Research Excellence{" "}
                  <span className="bg-linear-to-r from-cyber to-primary bg-clip-text text-transparent">Under One Roof</span>
                </>
              }
              description="Whether you're starting your AI journey or finishing a dissertation, our mentors and researchers guide you every step of the way."
            />

            <div className="mt-14 grid gap-6 lg:grid-cols-2">
              <OfferingCard
                icon={BookOpenCheck}
                tone="blue"
                label="01"
                title={offerings.education.title}
                description={offerings.education.description}
                items={offerings.education.items}
                cta={{ href: "#courses", label: "Browse courses" }}
              />
              <OfferingCard
                icon={FlaskConical}
                tone="green"
                label="02"
                title={offerings.research.title}
                description={offerings.research.description}
                items={offerings.research.items}
                cta={{ href: "/signup", label: "Request research support" }}
              />
            </div>
          </div>
        </section>

        {/* ================= COURSES ================= */}
        <section id="courses" className="relative scroll-mt-20 border-y border-white/5 bg-navy-900/60 py-24">
          <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-40 mask-[linear-gradient(to_bottom,black,transparent)]" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
              <SectionHeading
                align="left"
                eyebrow="Popular programs"
                title="Popular AI Courses"
                description="Structured, mentor-led programs built around real projects and modern tooling."
              />
              <Link
                href="/signup"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-cyber hover:text-foreground"
              >
                Start learning today <ArrowUpRight className="size-4" />
              </Link>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => (
                <CourseCard key={c.slug} course={c} />
              ))}
              <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-6">
                <div>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
                    <Sparkles className="size-5" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">Not sure where to start?</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Tell us your background and goals — we&apos;ll recommend the right learning path for you.
                  </p>
                </div>
                <Link
                  href="/signup"
                  className="mt-6 inline-flex h-10 w-fit items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-glow hover:brightness-110"
                >
                  Get guidance <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ================= WHY CHOOSE US ================= */}
        <section id="why-us" className="scroll-mt-20 py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHeading
                align="left"
                eyebrow="Why choose us"
                title="An academy built by researchers, for future innovators"
                description="We combine rigorous research culture with practical, industry-focused teaching — so you don't just learn AI, you apply it."
              />
              <div className="mt-8 rounded-2xl border border-primary/20 bg-linear-to-br from-primary/15 via-card to-card p-6 shadow-glow">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-neon/10 text-neon ring-1 ring-neon/30">
                    <BrainCircuit className="size-5" />
                  </span>
                  <div>
                    <p className="font-semibold">Learn → Build → Publish</p>
                    <p className="text-sm text-muted-foreground">One platform for your entire journey.</p>
                  </div>
                </div>
                <Link
                  href="/signup"
                  className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:brightness-110"
                >
                  Create free account <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {WHY.map((w, i) => (
                <div
                  key={w.title}
                  className="group relative overflow-hidden rounded-2xl border bg-card p-6 transition-all hover:-translate-y-0.5 hover:border-primary/40"
                >
                  <span className="absolute top-5 right-5 font-mono text-xs text-muted-foreground/60">0{i + 1}</span>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-cyber ring-1 ring-primary/25 transition-shadow group-hover:shadow-glow">
                    <w.icon className="size-5" strokeWidth={1.75} />
                  </span>
                  <h3 className="mt-5 font-semibold">{w.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{w.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= FAQ ================= */}
        <section id="faq" className="scroll-mt-20 border-t border-white/5 py-24">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHeading eyebrow="FAQ" title="Questions, answered" />
            <div className="mt-12 space-y-3">
              {FAQ.map((f) => (
                <details
                  key={f.q}
                  className="group rounded-xl border bg-card px-6 py-5 transition-colors open:border-primary/40 [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {f.q}
                    <ChevronDown className="size-4 shrink-0 text-cyber transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ================= CTA ================= */}
        <section className="px-4 pb-24 sm:px-6">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-primary/30 bg-linear-to-br from-[#0b2a6b] via-navy-900 to-navy-950 px-6 py-16 text-center shadow-glow sm:px-12">
            <div aria-hidden className="bg-grid absolute inset-0 mask-[radial-gradient(ellipse_at_center,black,transparent_70%)]" />
            <div aria-hidden className="absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full bg-primary/40 blur-[100px]" />
            <h2 className="relative mx-auto max-w-2xl text-3xl font-bold sm:text-4xl">
              Ready to build the future with <span className="text-neon">AI</span>?
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-muted-foreground">
              Join {siteConfig.shortName} today — start a course or get expert support for your research.
            </p>
            <div className="relative mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-navy-950 transition-all hover:bg-cyan-50"
              >
                Get Started Free <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/signup?role=expert"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-6 font-semibold text-white transition-colors hover:bg-white/5"
              >
                <Users className="size-4" /> Join as an Expert
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

/* ---------------------------------------------------------------- */

async function LiveStats() {
  const live = await getPlatformStats();
  return <StatsBar live={live} />;
}

function StatsBar({ live }: { live: PlatformStats | null }) {
  const o = siteConfig.stats;
  const finished = live && live.cancelled !== undefined ? live.completed + live.cancelled : 0;
  const successLive = live && finished > 0 ? Math.round((live.completed / finished) * 100) : null;

  const items: { label: string; value: number | null; suffix?: string; liveBacked: boolean; tone: string }[] = [
    { label: "Students Trained", value: o.studentsTrained ?? live?.students ?? null, suffix: o.studentsTrained ? "+" : "", liveBacked: true, tone: "text-cyber" },
    { label: "Projects Completed", value: o.projectsCompleted ?? live?.completed ?? null, suffix: o.projectsCompleted ? "+" : "", liveBacked: true, tone: "text-primary" },
    { label: "Research Papers Published", value: o.researchPapersPublished, suffix: "+", liveBacked: false, tone: "text-neon" },
    { label: "Success Rate", value: o.successRatePercent ?? successLive, suffix: "%", liveBacked: true, tone: "text-neon" },
    { label: "Countries Reached", value: o.countriesReached, suffix: "+", liveBacked: false, tone: "text-cyber" },
  ];
  const visible = items.filter((i) => i.value !== null || i.liveBacked);

  return (
    <div className="glass relative overflow-hidden rounded-2xl border border-primary/25 shadow-glow">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-cyber to-transparent" />
      <dl
        className={cn(
          "grid grid-cols-2 divide-white/5 max-md:[&>*:nth-child(n+3)]:border-t max-md:[&>*:nth-child(n+3)]:border-white/5 md:divide-x",
          visible.length >= 5 ? "md:grid-cols-5" : visible.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"
        )}
      >
        {visible.map((s) => (
          <div key={s.label} className="px-4 py-6 text-center sm:px-6">
            <dd className={cn("font-heading text-3xl font-bold tracking-tight sm:text-4xl", s.tone)}>
              {s.value !== null ? <CountUp value={s.value} suffix={s.suffix} duration={1600} /> : "—"}
            </dd>
            <dt className="mt-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">{s.label}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}

function OfferingCard({
  icon: Icon,
  tone,
  label,
  title,
  description,
  items,
  cta,
}: {
  icon: LucideIcon;
  tone: "blue" | "green";
  label: string;
  title: string;
  description: string;
  items: string[];
  cta: { href: string; label: string };
}) {
  const blue = tone === "blue";
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-3xl border bg-card p-8 transition-all sm:p-10",
        blue ? "hover:border-primary/50 hover:shadow-glow" : "hover:border-neon/40 hover:shadow-neon"
      )}
    >
      <div
        aria-hidden
        className={cn("absolute -top-24 -right-24 size-64 rounded-full blur-[90px]", blue ? "bg-primary/25" : "bg-neon/15")}
      />
      <div className="relative flex items-start justify-between">
        <span
          className={cn(
            "flex size-14 items-center justify-center rounded-2xl ring-1",
            blue ? "bg-primary/15 text-primary ring-primary/30" : "bg-neon/10 text-neon ring-neon/30"
          )}
        >
          <Icon className="size-7" strokeWidth={1.6} />
        </span>
        <span className="font-mono text-sm text-muted-foreground/60">{label}</span>
      </div>
      <h3 className="relative mt-6 text-2xl font-bold">{title}</h3>
      <p className="relative mt-2 text-muted-foreground">{description}</p>
      <ul className="relative mt-7 grid gap-3 sm:grid-cols-2">
        {items.map((it) => (
          <li key={it} className="flex items-center gap-2.5 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5 text-sm">
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full",
                blue ? "bg-primary/20 text-primary" : "bg-neon/15 text-neon"
              )}
            >
              <Check className="size-3" strokeWidth={3} />
            </span>
            {it}
          </li>
        ))}
      </ul>
      <Link
        href={cta.href}
        className={cn(
          "relative mt-8 inline-flex items-center gap-1.5 text-sm font-semibold",
          blue ? "text-primary hover:text-cyber" : "text-neon hover:text-foreground"
        )}
      >
        {cta.label} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}

function CourseCard({ course: c }: { course: Course }) {
  const Icon = COURSE_ICONS[c.icon];
  const a = ACCENTS[c.accent];
  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border bg-card p-6 transition-all hover:-translate-y-1",
        a.glow
      )}
    >
      <div aria-hidden className={cn("absolute inset-x-0 top-0 h-0.5 bg-linear-to-r to-transparent", a.bar)} />
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-11 items-center justify-center rounded-xl ring-1", a.icon)}>
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[10px] tracking-wide text-muted-foreground uppercase">
          {c.level}
        </span>
      </div>
      <h3 className="mt-5 text-lg font-semibold">{c.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
      <ul className="mt-5 flex flex-wrap gap-1.5">
        {c.topics.map((t) => (
          <li key={t} className="rounded-md bg-white/[0.04] px-2 py-1 text-[11px] text-muted-foreground ring-1 ring-white/5">
            {t}
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-5">
        <span className="text-xs text-muted-foreground">Mentor-led · Project-based</span>
        <Link href="/signup" className="inline-flex items-center gap-1 text-sm font-semibold text-cyber hover:text-foreground">
          Enroll <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <p className="font-mono text-xs font-medium tracking-[0.2em] text-cyber uppercase">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-bold text-balance sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-lg text-pretty text-muted-foreground">{description}</p>}
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="relative border-t border-white/5 bg-[#030816]">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/60 to-transparent" />
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">{siteConfig.description}</p>
          <Link
            href="/signup"
            className="mt-6 inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-glow hover:brightness-110"
          >
            Get started <ArrowRight className="size-4" />
          </Link>
        </div>
        <FooterCol title="Courses" links={courses.map((c) => ({ href: "/#courses", label: c.title }))} />
        <FooterCol
          title="Research Services"
          links={offerings.research.items.map((s) => ({ href: "/#services", label: s }))}
        />
        <FooterCol
          title="Platform"
          links={[
            { href: "/login", label: "Log in" },
            { href: "/signup", label: "Create account" },
            { href: "/signup?role=expert", label: "Become an expert" },
            { href: "/dashboard", label: "Dashboard" },
            { href: "/#faq", label: "FAQ" },
          ]}
        />
      </div>
      <div className="border-t border-white/5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <p>
            © <CopyrightYear /> {siteConfig.name}. All rights reserved.
          </p>
          <p className="flex items-center gap-2 font-mono">
            <span className="size-1.5 rounded-full bg-neon shadow-[0_0_8px_#39ff88]" /> Learn · Build · Publish
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="font-mono text-xs font-semibold tracking-[0.18em] text-foreground uppercase">{title}</p>
      <ul className="mt-5 space-y-3 text-sm">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="text-muted-foreground transition-colors hover:text-cyber">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function CopyrightYear() {
  "use cache";
  return new Date().getFullYear();
}
