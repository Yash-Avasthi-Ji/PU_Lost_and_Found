import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion, type Variants } from "framer-motion";
import {
  Bell,
  ShieldCheck,
  ArrowRight,
  MapPin,
  Clock,
  CheckCircle2,
  Users,
  Zap,
  Star,
  ChevronRight,
  Mail,
  Phone,
  Globe,
  Sparkles,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/* ──────────────── animation helpers ──────────────── */
const bezierEase: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.55, ease: bezierEase },
  }),
};

const stagger: Variants = { visible: { transition: { staggerChildren: 0.1 } } };

/* ──────────────── data ──────────────── */
const stats = [
  { value: "500+", label: "Items Recovered", icon: Package },
  { value: "95%", label: "Match Accuracy", icon: Zap },
  { value: "2k+", label: "Registered Users", icon: Users },
  { value: "<24h", label: "Avg. Recovery Time", icon: Clock },
];

const features = [
  {
    icon: Sparkles,
    title: "AI-Powered Matching",
    desc: "Our intelligent engine auto-pairs lost reports with found items using category, colour, brand, and location signals — no manual searching needed.",
    gradient: "from-violet-500 to-indigo-600",
  },
  {
    icon: Bell,
    title: "Real-Time Alerts",
    desc: "Get notified instantly via in-app alerts when a potential match is found. No delays, no emails lost in spam.",
    gradient: "from-amber-500 to-orange-600",
  },
  {
    icon: ShieldCheck,
    title: "Verified Claims",
    desc: "Secure, staff-reviewed claim workflow with identity verification ensures every item reaches its rightful owner.",
    gradient: "from-emerald-500 to-teal-600",
  },
  {
    icon: MapPin,
    title: "Campus Geo-Tracking",
    desc: "Pin the exact location on campus where items were lost or found. Proximity-based matching dramatically boosts recovery.",
    gradient: "from-sky-500 to-blue-600",
  },
];

const steps = [
  { num: "01", title: "Report", desc: "Describe the item you lost — category, brand, colour, and last-seen location." },
  { num: "02", title: "AI Match", desc: "Our engine compares your report against newly found items in real time." },
  { num: "03", title: "Get Notified", desc: "Receive an instant alert when a high-confidence match surfaces." },
  { num: "04", title: "Collect", desc: "Submit your claim, get staff approval, and pick up your item." },
];

const testimonials = [
  { name: "Priya Sharma", role: "CS Student", text: "Lost my charger in the library — matched within 2 hours. Absolutely life-saving!", rating: 5 },
  { name: "Rahul Verma", role: "Staff, Physics Dept.", text: "Managing found items was chaos before this. Now everything is organised and trackable.", rating: 5 },
  { name: "Ananya Singh", role: "MBA Student", text: "Found an ID card, registered in 30 seconds. The owner claimed it the same day!", rating: 5 },
];

/* ═══════════════════ LANDING ═══════════════════ */
export default function Index() {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Helmet>
        <title>Home | PU Lost & Found - Poornima University</title>
        <meta name="description" content="Report lost items and browse found belongings at Poornima University. AI-powered matching engine for campus recovery." />
      </Helmet>
      {/* ─── NAVBAR ─── */}
      <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/70 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            <img src="/logo.png" alt="PU Lost & Found" className="h-9 w-9 rounded-lg shadow-sm transition-transform group-hover:scale-105" />
            <span className="font-display text-xl font-bold tracking-tight hidden sm:inline">
              PU Lost&nbsp;&amp;&nbsp;Found
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8 text-[13px] font-semibold text-muted-foreground tracking-wide uppercase">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">Process</a>
            <a href="#testimonials" className="hover:text-foreground transition-colors">Reviews</a>
            <a href="#contact" className="hover:text-foreground transition-colors">Contact</a>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost" className="hidden sm:inline-flex text-sm font-semibold">Sign In</Button>
            </Link>
            <Link to="/auth?mode=signup">
              <Button className="rounded-full pl-5 pr-4 text-sm font-bold shadow-lg shadow-primary/20 gap-1.5">
                Get Started <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* ─── HERO ─── */}
      <section className="relative isolate">
        <div className="pointer-events-none absolute -top-40 right-0 h-[700px] w-[700px] rounded-full bg-primary/8 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 -left-40 h-[500px] w-[500px] rounded-full bg-accent/10 blur-[100px]" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-20 pb-16 sm:pt-28 sm:pb-24 lg:pt-36 lg:pb-28">
          <motion.div initial="hidden" animate="visible" variants={stagger} className="mx-auto max-w-3xl text-center">
            <motion.div variants={fadeUp} custom={0}
              className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/8 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-accent-foreground/80 mb-8">
              <Sparkles className="h-3.5 w-3.5 text-accent" /> AI-Powered Matching
            </motion.div>

            <motion.h1 variants={fadeUp} custom={1}
              className="font-display text-[2.5rem] leading-[1.08] sm:text-5xl lg:text-6xl xl:text-[4.25rem] font-extrabold tracking-tight text-foreground">
              Never Lose What{" "}
              <span className="relative inline-block">
                <span className="relative z-10 bg-gradient-to-r from-primary via-blue-600 to-indigo-600 bg-clip-text text-transparent">Matters</span>
                <span className="absolute -bottom-1 left-0 h-3 w-full bg-accent/25 -skew-x-3 rounded-sm" />
              </span>{" "}
              Again
            </motion.h1>

            <motion.p variants={fadeUp} custom={2}
              className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Poornima University's official Lost &amp; Found portal. Report missing items, browse
              recovered belongings, and let our AI matching engine reunite you with what's yours.
            </motion.p>

            <motion.div variants={fadeUp} custom={3} className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/auth">
                <Button size="lg" className="rounded-full px-8 h-14 text-[15px] font-bold shadow-xl shadow-primary/25 gap-2 transition-transform hover:scale-[1.03] active:scale-95">
                  Report Lost Item <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button variant="outline" size="lg" className="rounded-full px-8 h-14 text-[15px] font-bold gap-2 border-2">
                  See How It Works
                </Button>
              </a>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ─── STATS ─── */}
      <section className="relative -mt-4 z-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} variants={stagger}
            className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-2xl bg-border overflow-hidden shadow-xl">
            {stats.map((s, i) => (
              <motion.div key={s.label} variants={fadeUp} custom={i}
                className="flex flex-col items-center gap-1.5 bg-card p-6 sm:p-8 text-center">
                <s.icon className="h-5 w-5 text-accent" />
                <span className="font-display text-2xl sm:text-3xl font-extrabold text-foreground">{s.value}</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{s.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── FEATURES ─── */}
      <section id="features" className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger} className="text-center mb-16">
            <motion.p variants={fadeUp} custom={0} className="text-xs font-bold uppercase tracking-[0.2em] text-accent mb-3">Why Choose Us</motion.p>
            <motion.h2 variants={fadeUp} custom={1} className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground">
              Built for a Smarter Campus
            </motion.h2>
            <motion.p variants={fadeUp} custom={2} className="mt-4 text-muted-foreground max-w-lg mx-auto">
              Everything you need to recover belongings fast — powered by intelligence, designed for simplicity.
            </motion.p>
          </motion.div>

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} variants={stagger}
            className="grid sm:grid-cols-2 gap-5">
            {features.map((f, i) => (
              <motion.div key={f.title} variants={fadeUp} custom={i}
                className="group relative rounded-2xl border bg-card p-7 sm:p-8 transition-all hover:shadow-xl hover:-translate-y-0.5 overflow-hidden">
                <div className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${f.gradient} text-white shadow-lg`}>
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                {/* subtle gradient glow on hover */}
                <div className={`pointer-events-none absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-gradient-to-br ${f.gradient} opacity-0 blur-3xl transition-opacity group-hover:opacity-10`} />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section id="how-it-works" className="py-24 sm:py-32 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger} className="text-center mb-16">
            <motion.p variants={fadeUp} custom={0} className="text-xs font-bold uppercase tracking-[0.2em] text-accent mb-3">Simple Process</motion.p>
            <motion.h2 variants={fadeUp} custom={1} className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground">
              Four Steps to Recovery
            </motion.h2>
          </motion.div>

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} variants={stagger}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <motion.div key={s.num} variants={fadeUp} custom={i} className="relative text-center group">
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-10 left-[60%] w-[80%] border-t-2 border-dashed border-border" />
                )}
                <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-transform group-hover:scale-105">
                  <span className="font-display text-2xl font-extrabold">{s.num}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground max-w-[220px] mx-auto leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── TESTIMONIALS ─── */}
      <section id="testimonials" className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger} className="text-center mb-16">
            <motion.p variants={fadeUp} custom={0} className="text-xs font-bold uppercase tracking-[0.2em] text-accent mb-3">Testimonials</motion.p>
            <motion.h2 variants={fadeUp} custom={1} className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground">
              Trusted by the Community
            </motion.h2>
          </motion.div>

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.1 }} variants={stagger}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div key={t.name} variants={fadeUp} custom={i}
                className="rounded-2xl border bg-card p-7 flex flex-col gap-4 transition-shadow hover:shadow-lg">
                <div className="flex gap-0.5">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="h-4 w-4 fill-accent text-accent" />
                  ))}
                </div>
                <p className="text-foreground leading-relaxed flex-1 text-[15px]">"{t.text}"</p>
                <div className="flex items-center gap-3 pt-3 border-t border-border">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center font-bold text-primary text-sm">
                    {t.name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── CTA BANNER ─── */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} variants={stagger}
            className="relative rounded-3xl bg-gradient-to-br from-primary via-primary to-blue-900 overflow-hidden px-8 py-16 sm:px-16 sm:py-20 text-center">
            <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-accent/20 blur-3xl" />

            <motion.h2 variants={fadeUp} custom={0}
              className="relative z-10 font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-primary-foreground leading-tight">
              Ready to Find What You've Lost?
            </motion.h2>
            <motion.p variants={fadeUp} custom={1}
              className="relative z-10 mt-4 text-primary-foreground/80 text-base sm:text-lg max-w-lg mx-auto">
              Join thousands of students and staff who've already recovered their belongings.
            </motion.p>
            <motion.div variants={fadeUp} custom={2} className="relative z-10 mt-8">
              <Link to="/auth?mode=signup">
                <Button size="lg" variant="secondary"
                  className="rounded-full px-10 h-14 text-[15px] font-bold gap-2 shadow-xl transition-transform hover:scale-[1.03] active:scale-95">
                  Get Started Now <ChevronRight className="h-5 w-5" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer id="contact" className="border-t bg-card/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
            <div className="sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <img src="/logo.png" alt="PU Lost & Found" className="h-9 w-9 rounded-lg" />
                <span className="font-display text-lg font-bold tracking-tight">PU Lost&nbsp;&amp;&nbsp;Found</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
                The official Poornima University platform for reporting, tracking, and recovering lost belongings on campus.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4 text-sm uppercase tracking-wider">Quick Links</h4>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-foreground transition-colors">How It Works</a></li>
                <li><a href="#testimonials" className="hover:text-foreground transition-colors">Testimonials</a></li>
                <li><Link to="/auth" className="hover:text-foreground transition-colors">Sign In / Register</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4 text-sm uppercase tracking-wider">Resources</h4>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><Link to="/auth" className="hover:text-foreground transition-colors flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Campus Safety</Link></li>
                <li><Link to="/auth" className="hover:text-foreground transition-colors flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Privacy Policy</Link></li>
                <li><Link to="/auth" className="hover:text-foreground transition-colors flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Terms of Use</Link></li>
                <li><Link to="/auth" className="hover:text-foreground transition-colors flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> FAQ</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4 text-sm uppercase tracking-wider">Contact</h4>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-accent shrink-0" /> helpdesk@poornima.edu.in</li>
                <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-accent shrink-0" /> +91-8875666617</li>
                <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-accent shrink-0" /> IS-2027-2031, Sitapura Extension, Jaipur</li>
                <li className="flex items-center gap-2"><Globe className="h-4 w-4 text-accent shrink-0" /> pu-lost-and-found.vercel.app</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} Poornima University Lost &amp; Found Portal. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-xs text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="#" className="hover:text-foreground transition-colors">Terms</a>
              <a href="#" className="hover:text-foreground transition-colors">Support</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
