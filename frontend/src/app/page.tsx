"use client";

import { useRef, useState, useCallback, type MouseEvent } from "react";
import dynamic from "next/dynamic";
import {
  motion,
  useScroll,
  useTransform,
  useInView,
  AnimatePresence,
} from "framer-motion";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  FileText,
  Github,
  Layers,
  Lightbulb,
  Play,
  Rocket,
  Sparkles,
  TestTube2,
  Twitter,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/* ── Lazy load Beams (three.js is heavy — SSR-unsafe) ──────────── */
const Beams = dynamic(() => import("@/components/ui/beams-background"), {
  ssr: false,
});

/* ------------------------------------------------------------------ */
/*  Animation variants                                                 */
/* ------------------------------------------------------------------ */

const ease = [0.16, 1, 0.3, 1]; // expo-out

const fadeUp = {
  hidden: { opacity: 0, y: 40, filter: "blur(10px)" },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { delay: i * 0.12, duration: 0.8, ease },
  }),
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const cardReveal = {
  hidden: { opacity: 0, y: 30, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.7, ease },
  },
};

const floatCard = {
  hidden: { opacity: 0, y: 50, rotateX: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    rotateX: 0,
    transition: { delay: i * 0.1, duration: 0.8, ease },
  }),
};

const scrollReveal = {
  hidden: { opacity: 0, y: 60, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease },
  },
};

/* ------------------------------------------------------------------ */
/*  Ripple button helper                                               */
/* ------------------------------------------------------------------ */

function RippleButton({
  children,
  className = "",
  href,
  variant = "primary",
}: {
  children: React.ReactNode;
  className?: string;
  href: string;
  variant?: "primary" | "outline";
}) {
  const [ripples, setRipples] = useState<
    { x: number; y: number; id: number }[]
  >([]);
  const btnRef = useRef<HTMLAnchorElement>(null);

  const handleClick = useCallback((e: MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();
    setRipples((prev) => [...prev, { x, y, id }]);
    setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== id)), 800);
  }, []);

  const isPrimary = variant === "primary";

  return (
    <Link href={href} ref={btnRef} onClick={handleClick}>
      <motion.span
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className={`group relative inline-flex items-center justify-center overflow-hidden rounded-full font-semibold text-[15px] h-14 px-10 transition-all duration-300 ${
          isPrimary
            ? "bg-white text-black shadow-[0_0_40px_-8px_rgba(255,255,255,0.35)] hover:shadow-[0_0_60px_-8px_rgba(255,255,255,0.5)]"
            : "border border-white/15 bg-white/[0.04] backdrop-blur-xl text-white hover:bg-white/[0.08] hover:border-white/25"
        } ${className}`}
      >
        {/* Shimmer sweep on primary */}
        {isPrimary && (
          <span className="pointer-events-none absolute inset-0 -top-2 -bottom-2 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />
        )}

        {/* Ripple effects */}
        <AnimatePresence>
          {ripples.map((r) => (
            <motion.span
              key={r.id}
              initial={{ scale: 0, opacity: 0.5 }}
              animate={{ scale: 4, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={`pointer-events-none absolute rounded-full w-8 h-8 ${
                isPrimary ? "bg-black/20" : "bg-white/20"
              }`}
              style={{ left: r.x - 16, top: r.y - 16 }}
            />
          ))}
        </AnimatePresence>

        <span className="relative z-10 flex items-center gap-2">{children}</span>
      </motion.span>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/*  Data                                                               */
/* ------------------------------------------------------------------ */

const agents = [
  {
    icon: FileText,
    title: "AI Product Manager",
    desc: "Transforms raw ideas into structured PRDs with user stories, acceptance criteria, and prioritized roadmaps.",
    color: "from-violet-500 to-purple-600",
    glow: "bg-violet-500/20",
    glowColor: "rgba(139,92,246,0.4)",
    tag: "Planning",
  },
  {
    icon: Layers,
    title: "AI System Architect",
    desc: "Designs scalable architecture, database schemas, API contracts, and infrastructure topology.",
    color: "from-rose-500 to-pink-600",
    glow: "bg-rose-500/20",
    glowColor: "rgba(244,63,94,0.4)",
    tag: "Design",
  },
  {
    icon: Code2,
    title: "AI Developer",
    desc: "Writes clean, idiomatic, production-quality code across the full stack with proper project structure.",
    color: "from-sky-500 to-cyan-600",
    glow: "bg-sky-500/20",
    glowColor: "rgba(14,165,233,0.4)",
    tag: "Build",
  },
  {
    icon: TestTube2,
    title: "AI QA Tester",
    desc: "Generates comprehensive unit, integration, and E2E tests with edge-case coverage.",
    color: "from-emerald-500 to-green-600",
    glow: "bg-emerald-500/20",
    glowColor: "rgba(16,185,129,0.4)",
    tag: "Test",
  },
];

const steps = [
  {
    num: "01",
    label: "Idea",
    icon: Lightbulb,
    desc: "Describe your project in plain English",
  },
  {
    num: "02",
    label: "Requirements",
    icon: FileText,
    desc: "AI PM generates detailed specs",
  },
  {
    num: "03",
    label: "Code",
    icon: Code2,
    desc: "Developer agent writes your codebase",
  },
  {
    num: "04",
    label: "Tests",
    icon: TestTube2,
    desc: "QA agent ensures quality & coverage",
  },
];

const terminalLines = [
  {
    text: "Analyzing project requirements...",
    color: "text-purple-400",
    delay: 0,
  },
  {
    text: "\u2713 Generated 12 user stories with acceptance criteria",
    color: "text-green-400",
    delay: 0.6,
  },
  {
    text: "Designing system architecture...",
    color: "text-pink-400",
    delay: 1.2,
  },
  {
    text: "\u2713 Microservices + REST API architecture designed",
    color: "text-green-400",
    delay: 1.8,
  },
  {
    text: "Writing implementation code...",
    color: "text-sky-400",
    delay: 2.4,
  },
  {
    text: "\u2713 14 files written \u2014 2,847 lines of production code",
    color: "text-green-400",
    delay: 3.0,
  },
  {
    text: "Running test generation...",
    color: "text-cyan-400",
    delay: 3.6,
  },
  {
    text: "\u2713 38 test cases created \u2014 96% coverage achieved",
    color: "text-green-400",
    delay: 4.2,
  },
  { text: "", color: "", delay: 4.8 },
  {
    text: "\uD83D\uDE80 Project generation complete in 4m 12s",
    color: "text-white font-semibold",
    delay: 4.8,
  },
];

const footerLinks = {
  Product: ["Features", "Pricing", "Changelog", "Documentation"],
  Company: ["About", "Blog", "Careers", "Contact"],
  Legal: ["Privacy", "Terms", "Security"],
};

/* ------------------------------------------------------------------ */
/*  Reusable section heading                                           */
/* ------------------------------------------------------------------ */

function SectionBadge({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={cardReveal}
      className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-1.5 text-xs tracking-wide uppercase text-muted-foreground mb-6"
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Grid background (non-hero sections)                                */
/* ------------------------------------------------------------------ */

function GridBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.03]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,hsl(var(--background))_70%)]" />
      <div className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-purple-600/[0.07] blur-[120px] animate-orb-1" />
      <div className="absolute -bottom-40 -right-40 h-[500px] w-[500px] rounded-full bg-cyan-500/[0.07] blur-[120px] animate-orb-2" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[700px] w-[700px] rounded-full bg-pink-500/[0.04] blur-[160px] animate-orb-3" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Floating agent glow card                                           */
/* ------------------------------------------------------------------ */

function AgentCard({
  agent,
  index,
}: {
  agent: (typeof agents)[number];
  index: number;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      custom={index}
      variants={floatCard}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative rounded-2xl border border-white/[0.06] bg-white/[0.02] p-7 transition-all duration-500 hover:border-white/[0.15] hover:bg-white/[0.04]"
      style={{ perspective: 800 }}
    >
      {/* Active glow ring */}
      <motion.div
        className={`pointer-events-none absolute -inset-px rounded-2xl ${agent.glow} blur-2xl`}
        animate={{ opacity: hovered ? 1 : 0 }}
        transition={{ duration: 0.5 }}
      />

      {/* Animated border gradient on hover */}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-2xl"
        animate={{
          boxShadow: hovered
            ? `0 0 30px -5px ${agent.glowColor}, inset 0 0 30px -10px ${agent.glowColor}`
            : "0 0 0px transparent",
        }}
        transition={{ duration: 0.5 }}
      />

      <div className="relative flex items-start gap-5">
        <motion.div
          animate={hovered ? { scale: 1.15, rotate: 5 } : { scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={`shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${agent.color} flex items-center justify-center shadow-lg`}
        >
          <agent.icon className="w-5 h-5 text-white" />
        </motion.div>
        <div className="min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-semibold tracking-tight">
              {agent.title}
            </h3>
            <span className="text-[11px] uppercase tracking-widest text-muted-foreground/60 border border-white/10 rounded-full px-2.5 py-0.5">
              {agent.tag}
            </span>
          </div>
          <p className="text-sm text-muted-foreground/70 leading-relaxed">
            {agent.desc}
          </p>
        </div>
      </div>

      {/* Floating particle dots */}
      {hovered && (
        <>
          {[0, 1, 2].map((p) => (
            <motion.div
              key={p}
              initial={{ opacity: 0, scale: 0 }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0, 1, 0],
                y: [0, -30 - p * 15],
                x: [0, (p - 1) * 20],
              }}
              transition={{
                duration: 1.5,
                delay: p * 0.2,
                repeat: Infinity,
                repeatDelay: 0.5,
              }}
              className={`pointer-events-none absolute top-4 right-6 w-1.5 h-1.5 rounded-full bg-gradient-to-br ${agent.color}`}
            />
          ))}
        </>
      )}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function LandingPage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  const demoRef = useRef<HTMLDivElement>(null);
  const demoInView = useInView(demoRef, { once: true, margin: "-100px" });

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <GridBackground />

      {/* ─── Navbar ─────────────────────────────────────────────── */}
      <nav className="fixed top-0 w-full z-50">
        <div className="mx-auto max-w-7xl px-6">
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6, ease }}
            className="mt-4 flex h-14 items-center justify-between rounded-2xl border border-white/[0.06] bg-background/60 backdrop-blur-xl px-5 shadow-[0_0_40px_-12px_rgba(139,92,246,0.15)]"
          >
            <Link href="/" className="flex items-center gap-2.5 group">
              <motion.div
                whileHover={{ scale: 1.1, rotate: 10 }}
                transition={{ type: "spring", stiffness: 400, damping: 15 }}
                className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center"
              >
                <Rocket className="w-4 h-4 text-white" />
              </motion.div>
              <span className="font-semibold text-[15px] tracking-tight">
                Yantrika AI
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-1 rounded-full bg-white/[0.03] backdrop-blur-xl border border-white/[0.06] p-1">
              {["Features", "Demo", "How It Works"].map((item) => (
                <Link
                  key={item}
                  href={`#${item.toLowerCase().replace(/ /g, "-")}`}
                  className="relative rounded-full px-4 py-1.5 text-sm font-medium text-white/70 transition-all hover:bg-white/[0.08] hover:text-white"
                >
                  {item}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-[13px] hover:bg-white/[0.06]"
                >
                  Sign In
                </Button>
              </Link>
              <Link href="/signup">
                <motion.span
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="inline-flex items-center justify-center rounded-full bg-white text-black text-[13px] font-medium h-8 px-4 shadow-md hover:bg-white/90 transition-colors"
                >
                  Get Started
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </motion.span>
              </Link>
            </div>
          </motion.div>
        </div>
      </nav>

      {/* ─── Hero with 3D Beams Background ──────────────────────── */}
      <section ref={heroRef} className="relative min-h-screen flex items-center overflow-hidden">
        {/* 3D Beams Background — hero only */}
        <div className="absolute inset-0 z-0">
          <Beams
            beamWidth={2.5}
            beamHeight={18}
            beamNumber={15}
            lightColor="#a855f7"
            speed={2}
            noiseIntensity={1.8}
            scale={0.15}
            rotation={43}
            bgColor="#060609"
          />
        </div>

        {/* Gradient overlay for readability */}
        <div className="absolute inset-0 z-[1] bg-gradient-to-t from-[#060609] via-transparent to-[#060609]/40" />
        <div className="absolute inset-0 z-[1] bg-gradient-to-b from-[#060609]/60 via-transparent to-[#060609]" />

        {/* Hero content */}
        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative z-10 max-w-5xl mx-auto text-center px-6 pt-28"
        >
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={0}
            className="inline-flex items-center gap-2 rounded-full border border-purple-500/20 bg-purple-500/[0.08] backdrop-blur-sm px-4 py-1.5 text-sm text-purple-300/90 mb-8"
          >
            <motion.span
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            >
              <Sparkles className="w-3.5 h-3.5" />
            </motion.span>
            Powered by CrewAI &amp; Groq — Blazing Fast AI
          </motion.div>

          <motion.h1
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={1}
            className="text-5xl sm:text-7xl lg:text-8xl font-bold tracking-[-0.03em] leading-[0.95] mb-7"
          >
            Build Software
            <br />
            <span className="gradient-text">With Intelligent Machines</span>
          </motion.h1>

          <motion.p
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={2}
            className="text-lg sm:text-xl text-white/60 max-w-2xl mx-auto mb-12 leading-relaxed"
          >
            Automating Software Creation with Intelligent Machines. Four AI agents — PM,
            Architect, Developer &amp; QA — collaborate to ship requirements,
            architecture, production code, and tests. In minutes, not months.
          </motion.p>

          {/* Premium CTA buttons */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={3}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <RippleButton href="/signup" variant="primary">
              Start Building
              <Rocket className="w-4 h-4" />
            </RippleButton>

            <RippleButton href="#demo" variant="outline">
              <Play className="w-4 h-4" />
              View Demo
            </RippleButton>
          </motion.div>

          {/* Glowing hero decoration line */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ delay: 0.8, duration: 1.5, ease }}
            className="mt-20 mx-auto max-w-3xl h-px bg-gradient-to-r from-transparent via-purple-500/40 to-transparent"
          />
        </motion.div>
      </section>

      {/* ─── Features (Floating Agent Cards with Glow) ─────────── */}
      <section id="features" className="relative py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={stagger}
            className="text-center mb-20"
          >
            <SectionBadge>
              <Zap className="w-3.5 h-3.5 text-purple-400" />
              Four AI Agents
            </SectionBadge>
            <motion.h2
              variants={scrollReveal}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-5"
            >
              Your entire dev team,
              <br />
              <span className="gradient-text">powered by AI</span>
            </motion.h2>
            <motion.p
              variants={scrollReveal}
              className="text-lg text-muted-foreground/70 max-w-xl mx-auto"
            >
              Each agent is a specialist. Together, they deliver a complete
              software project from a single sentence.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={stagger}
            className="grid md:grid-cols-2 gap-5"
          >
            {agents.map((agent, i) => (
              <AgentCard key={agent.title} agent={agent} index={i} />
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Interactive Demo ──────────────────────────────────── */}
      <section id="demo" className="relative py-32 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={stagger}
            className="text-center mb-16"
          >
            <SectionBadge>
              <Play className="w-3.5 h-3.5 text-pink-400" />
              Live Preview
            </SectionBadge>
            <motion.h2
              variants={scrollReveal}
              className="text-4xl sm:text-5xl font-bold tracking-tight mb-5"
            >
              Watch the AI team{" "}
              <span className="gradient-text">in action</span>
            </motion.h2>
            <motion.p
              variants={scrollReveal}
              className="text-lg text-muted-foreground/70 max-w-xl mx-auto"
            >
              From a single idea to a fully-scaffolded project — see every step
              of the pipeline.
            </motion.p>
          </motion.div>

          <div ref={demoRef} className="relative">
            {/* Outer glow */}
            <motion.div
              animate={{
                opacity: [0.4, 1, 0.4],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute -inset-6 rounded-3xl bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-cyan-500/10 blur-2xl"
            />

            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={demoInView ? { opacity: 1, y: 0, scale: 1 } : {}}
              transition={{ duration: 0.9, ease }}
              className="relative rounded-2xl border border-white/[0.08] bg-[#0a0a0f]/80 backdrop-blur-2xl shadow-2xl overflow-hidden"
            >
              {/* Window chrome */}
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-3.5">
                <div className="flex gap-2">
                  <motion.div
                    whileHover={{ scale: 1.3 }}
                    className="w-3 h-3 rounded-full bg-[#ff5f57] cursor-pointer"
                  />
                  <motion.div
                    whileHover={{ scale: 1.3 }}
                    className="w-3 h-3 rounded-full bg-[#febc2e] cursor-pointer"
                  />
                  <motion.div
                    whileHover={{ scale: 1.3 }}
                    className="w-3 h-3 rounded-full bg-[#28c840] cursor-pointer"
                  />
                </div>
                <span className="ml-4 text-xs text-muted-foreground/50 font-mono">
                  yantrika generate — &quot;SaaS analytics dashboard&quot;
                </span>
              </div>

              {/* Pipeline bar */}
              <div className="border-b border-white/[0.06] px-5 py-4">
                <div className="flex items-center gap-3">
                  {agents.map((agent, i) => (
                    <motion.div
                      key={agent.title}
                      initial={{ opacity: 0, x: -10 }}
                      animate={demoInView ? { opacity: 1, x: 0 } : {}}
                      transition={{
                        delay: 0.3 + i * 0.12,
                        duration: 0.5,
                        ease,
                      }}
                      className="flex items-center gap-2"
                    >
                      <motion.div
                        animate={
                          demoInView
                            ? {
                                boxShadow: [
                                  `0 0 0px ${agent.glowColor}`,
                                  `0 0 20px ${agent.glowColor}`,
                                  `0 0 0px ${agent.glowColor}`,
                                ],
                              }
                            : {}
                        }
                        transition={{
                          delay: 0.5 + i * 0.8,
                          duration: 2,
                          repeat: Infinity,
                          repeatDelay: 2,
                        }}
                        className={`w-7 h-7 rounded-md bg-gradient-to-br ${agent.color} flex items-center justify-center`}
                      >
                        <agent.icon className="w-3.5 h-3.5 text-white" />
                      </motion.div>
                      <span className="text-xs font-medium text-muted-foreground/60 hidden sm:inline">
                        {agent.title.replace("AI ", "")}
                      </span>
                      {i < agents.length - 1 && (
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={demoInView ? { scaleX: 1 } : {}}
                          transition={{
                            delay: 0.6 + i * 0.15,
                            duration: 0.6,
                            ease,
                          }}
                          className="w-8 h-px bg-gradient-to-r from-white/20 to-transparent origin-left"
                        />
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Terminal output */}
              <div className="p-5 font-mono text-[13px] leading-7 min-h-[300px]">
                {terminalLines.map((line, i) =>
                  line.text ? (
                    <motion.p
                      key={i}
                      initial={{ opacity: 0, x: -8 }}
                      animate={demoInView ? { opacity: 1, x: 0 } : {}}
                      transition={{
                        delay: line.delay + 0.5,
                        duration: 0.4,
                        ease,
                      }}
                      className={line.color}
                    >
                      <span className="text-white/20 mr-3 select-none">$</span>
                      {line.text}
                    </motion.p>
                  ) : (
                    <div key={i} className="h-4" />
                  )
                )}

                {/* Blinking cursor */}
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={demoInView ? { opacity: [0, 1, 0] } : {}}
                  transition={{ delay: 5.8, duration: 1, repeat: Infinity }}
                  className="inline-block w-2 h-4 bg-purple-400 ml-6 mt-1"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── How It Works ──────────────────────────────────────── */}
      <section id="how-it-works" className="relative py-32 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={stagger}
            className="text-center mb-20"
          >
            <SectionBadge>
              <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
              How It Works
            </SectionBadge>
            <motion.h2
              variants={scrollReveal}
              className="text-4xl sm:text-5xl font-bold tracking-tight mb-5"
            >
              Idea to production
              <br />
              <span className="gradient-text">in four steps</span>
            </motion.h2>
          </motion.div>

          <div className="relative">
            {/* Connecting line */}
            <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-y-1/2" />

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={stagger}
              className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {steps.map((step, i) => (
                <motion.div
                  key={step.num}
                  variants={floatCard}
                  custom={i}
                  whileHover={{ y: -8, transition: { duration: 0.3 } }}
                  className="relative group"
                >
                  <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 text-center transition-all duration-500 hover:border-white/[0.12] hover:bg-white/[0.04]">
                    <span className="text-xs text-muted-foreground/40 font-mono tracking-widest block mb-4">
                      STEP {step.num}
                    </span>
                    <motion.div
                      whileHover={{ scale: 1.15, rotate: 5 }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 20,
                      }}
                      className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 flex items-center justify-center mb-4 group-hover:border-primary/30 transition-colors duration-500"
                    >
                      <step.icon className="w-6 h-6 text-foreground/70 group-hover:text-primary transition-colors" />
                    </motion.div>
                    <h3 className="text-lg font-semibold mb-2">{step.label}</h3>
                    <p className="text-sm text-muted-foreground/60 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>

                  {i < steps.length - 1 && (
                    <div className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 items-center justify-center">
                      <ArrowRight className="w-4 h-4 text-white/20" />
                    </div>
                  )}
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── Social Proof / Stats ──────────────────────────────── */}
      <section className="relative py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
            className="grid sm:grid-cols-3 gap-8 text-center"
          >
            {[
              { value: "10x", label: "Faster than manual development" },
              { value: "4", label: "Specialized AI agents" },
              { value: "96%", label: "Average test coverage generated" },
            ].map((stat) => (
              <motion.div key={stat.label} variants={scrollReveal}>
                <motion.p
                  whileHover={{ scale: 1.08 }}
                  transition={{ type: "spring", stiffness: 300 }}
                  className="text-5xl sm:text-6xl font-bold gradient-text mb-2 cursor-default"
                >
                  {stat.value}
                </motion.p>
                <p className="text-sm text-muted-foreground/60">
                  {stat.label}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── CTA ───────────────────────────────────────────────── */}
      <section className="relative py-32 px-6">
        <div className="max-w-4xl mx-auto text-center">
          {/* Background glow */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <motion.div
              animate={{
                scale: [1, 1.15, 1],
                opacity: [0.06, 0.1, 0.06],
              }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="w-[500px] h-[500px] rounded-full bg-purple-600 blur-[100px]"
            />
          </div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={stagger}
            className="relative"
          >
            <motion.h2
              variants={scrollReveal}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6"
            >
              Ready to build
              <br />
              <span className="gradient-text">the future?</span>
            </motion.h2>
            <motion.p
              variants={scrollReveal}
              className="text-lg text-muted-foreground/70 max-w-lg mx-auto mb-10"
            >
              Start generating production-ready projects in minutes. No credit
              card required. No setup complexity.
            </motion.p>
            <motion.div
              variants={scrollReveal}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <RippleButton href="/signup" variant="primary">
                Get Started Free
                <Sparkles className="w-4 h-4" />
              </RippleButton>

              <RippleButton href="#demo" variant="outline">
                Watch Demo
              </RippleButton>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ─── Footer ────────────────────────────────────────────── */}
      <footer className="border-t border-white/[0.06] pt-16 pb-10 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-10 mb-16">
            <div className="lg:col-span-2">
              <Link href="/" className="flex items-center gap-2.5 mb-4 group">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 10 }}
                  className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center"
                >
                  <Rocket className="w-4 h-4 text-white" />
                </motion.div>
                <span className="font-semibold text-[15px]">Yantrika AI</span>
              </Link>
              <p className="text-sm text-muted-foreground/60 leading-relaxed max-w-xs mb-6">
                Autonomous AI development team that turns ideas into
                production-ready software.
              </p>
              <div className="flex items-center gap-3">
                {[
                  { icon: Twitter, label: "Twitter" },
                  { icon: Github, label: "GitHub" },
                ].map((social) => (
                  <motion.button
                    key={social.label}
                    whileHover={{
                      scale: 1.1,
                      backgroundColor: "rgba(255,255,255,0.06)",
                    }}
                    whileTap={{ scale: 0.95 }}
                    aria-label={social.label}
                    className="w-9 h-9 rounded-lg border border-white/[0.06] bg-white/[0.02] flex items-center justify-center text-muted-foreground/50 hover:text-foreground hover:border-white/15 transition-all duration-300"
                  >
                    <social.icon className="w-4 h-4" />
                  </motion.button>
                ))}
              </div>
            </div>

            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title}>
                <h4 className="text-sm font-medium mb-4 text-foreground/80">
                  {title}
                </h4>
                <ul className="space-y-3">
                  {links.map((link) => (
                    <li key={link}>
                      <motion.span
                        whileHover={{ x: 3 }}
                        className="text-sm text-muted-foreground/50 hover:text-foreground/80 transition-colors cursor-pointer inline-block"
                      >
                        {link}
                      </motion.span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-white/[0.06] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground/40">
              &copy; 2026 Yantrika AI. All rights reserved.
            </p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground/40">
              Built with
              <motion.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 2 }}
                className="mx-1 text-purple-400"
              >
                ♥
              </motion.span>
              using CrewAI &amp; Groq
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
