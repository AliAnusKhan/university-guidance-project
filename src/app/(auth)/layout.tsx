import { BrainCircuit, FlaskConical, GraduationCap, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand";
import { CircuitGraphic } from "@/components/landing/circuit-graphic";
import { siteConfig } from "@/config/site";

const POINTS = [
  { icon: GraduationCap, text: "Mentor-led AI, ML & Data Science programs" },
  { icon: FlaskConical, text: "FYP, thesis and research paper guidance" },
  { icon: ShieldCheck, text: "Private, real-time collaboration with experts" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    // TODO(step 5): move to the light design system and drop the `dark` wrapper.
    <div className="dark grid min-h-svh bg-navy-950 text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Form column */}
      <div className="relative flex flex-col px-6 py-8 sm:px-10">
        <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-50 mask-[radial-gradient(ellipse_at_top_left,black,transparent_60%)]" />
        <Logo className="relative" />
        <div className="relative flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="relative font-mono text-[11px] text-muted-foreground">
          © {siteConfig.shortName} · Secured by Supabase Auth
        </p>
      </div>

      {/* Brand column */}
      <div className="relative hidden overflow-hidden border-l border-white/5 bg-navy-900 lg:block">
        <div aria-hidden className="bg-grid absolute inset-0 mask-[radial-gradient(ellipse_at_center,black,transparent_75%)]" />
        <div aria-hidden className="absolute -top-32 -right-32 size-[520px] rounded-full bg-primary/25 blur-[120px]" />
        <div aria-hidden className="absolute -bottom-40 -left-20 size-[420px] rounded-full bg-neon/10 blur-[120px]" />

        <div className="relative flex h-full flex-col justify-center px-14 py-14">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-[11px] tracking-wider text-cyber uppercase">
            <BrainCircuit className="size-3.5" /> {siteConfig.subName}
          </span>
          <h2 className="mt-5 max-w-lg text-4xl leading-tight font-bold">
            Empowering minds.{" "}
            <span className="bg-linear-to-r from-cyber to-primary bg-clip-text text-transparent">
              Building the future
            </span>{" "}
            with <span className="text-neon">AI</span> &amp; research.
          </h2>
          <ul className="mt-8 max-w-md space-y-3.5">
            {POINTS.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-sm text-muted-foreground">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-cyber ring-1 ring-primary/25">
                  <p.icon className="size-4" />
                </span>
                {p.text}
              </li>
            ))}
          </ul>
          <CircuitGraphic className="mt-6 w-full max-w-md self-center opacity-90" />
        </div>
      </div>
    </div>
  );
}
