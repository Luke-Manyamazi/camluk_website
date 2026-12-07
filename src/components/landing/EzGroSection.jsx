import React from "react";
import { motion } from "framer-motion";
import { MessageCircle, Users, Sparkles, ShieldCheck, ArrowUpRight, ArrowRight } from "lucide-react";
import { WHATSAPP_NUMBER } from "@/lib/socials";

export const EZGRO_DEMO_URL = "https://camluk-whatsapp-commerce-web.onrender.com/demo";

const fadeUp = (delay = 0) => ({ initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-40px" }, transition: { duration: 0.5, ease: "easeOut", delay } });

const features = [
  { Icon: MessageCircle, title: "Answers customers on WhatsApp", body: "Common questions are answered instantly and every chat lands in one shared inbox." },
  { Icon: Users, title: "One CRM for every lead", body: "Conversations, leads, customers and services in one place, with a clear sales pipeline." },
  { Icon: Sparkles, title: "AI Business Engine", body: "Describe your ideal customer. AI agents research, qualify and write pitches for you." },
  { Icon: ShieldCheck, title: "You stay in control", body: "Nothing is sent without your approval, and every action is recorded." },
];

const steps = [
  { n: "01", title: "We set you up", body: "Your WhatsApp Business number, services and common replies are configured by our team." },
  { n: "02", title: "Customers get answers", body: "Enquiries are answered and captured as leads, and a person takes over whenever needed." },
  { n: "03", title: "AI finds new customers", body: "Set an objective. Agents research businesses that need what you sell and draft personalised pitches." },
  { n: "04", title: "You approve and track", body: "Approve campaigns, follow replies, and watch interested prospects become leads." },
];

export default function EzGroSection({ onNavigate, nextSection }) {
  const earlyAccess = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi Camluk! I'd like early access to EzGro BusinessOS for my business.")}`;

  return (
    <section id="ezgro" className="relative border-t border-border/60">
      <div className="h-1 w-24 bg-primary ml-6 lg:ml-10" />
      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-16 sm:py-20 lg:py-24">
        <motion.div {...fadeUp(0)} className="grid lg:grid-cols-3 gap-8 mb-12">
          <div>
            <span className="text-xs font-mono text-primary uppercase tracking-widest block mb-4">Our flagship product</span>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tighter leading-tight">EzGro BusinessOS</h2>
            <p className="mt-3 inline-block border border-primary/40 px-2.5 py-1 text-[10px] font-mono font-semibold text-primary uppercase tracking-[0.2em]">Available · Early access</p>
          </div>
          <div className="lg:col-span-2 lg:pt-10">
            <p className="text-3xl sm:text-4xl font-black tracking-tighter text-foreground leading-tight mb-4">Sell on WhatsApp. <span className="text-primary">Grow on autopilot.</span></p>
            <p className="text-lg text-muted-foreground leading-relaxed">EzGro BusinessOS answers your customers on WhatsApp, keeps every lead in one CRM, and runs an AI engine that finds, qualifies and pitches new business, with your approval at every step. Our team sets it up with you.</p>
          </div>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-px bg-border/40 border border-border/40 mb-12">
          {features.map(({ Icon, title, body }, i) => (
            <motion.div key={title} {...fadeUp(i * 0.05)} className="bg-background p-6 group hover:bg-card/30 transition-colors">
              <Icon className="w-5 h-5 text-primary mb-4" />
              <h3 className="text-base font-bold text-foreground mb-1.5">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </motion.div>
          ))}
        </div>

        <motion.div {...fadeUp(0.05)}>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-6">How EzGro grows your business</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {steps.map(({ n, title, body }) => (
              <div key={n} className="border-t-2 border-primary/60 pt-4">
                <p className="text-xs font-mono text-primary mb-2">{n}</p>
                <h3 className="text-base font-bold text-foreground mb-1.5">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div {...fadeUp(0.1)} className="flex flex-col sm:flex-row gap-3">
          <a href={EZGRO_DEMO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground font-semibold text-sm px-8 py-3 hover:opacity-90 transition-opacity">
            Try the live demo <ArrowUpRight className="w-4 h-4" />
          </a>
          <a href={earlyAccess} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 border border-border/60 text-foreground font-semibold text-sm px-8 py-3 hover:border-primary/50 hover:text-primary transition-colors">
            <MessageCircle className="w-4 h-4" /> Ask for early access
          </a>
          {nextSection && (
            <button type="button" onClick={() => onNavigate?.(nextSection)} className="inline-flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary transition-colors px-4 py-3">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </motion.div>
        <p className="mt-6 text-xs text-muted-foreground">EzGro BusinessOS is a product of Camluk Technologies.</p>
      </div>
    </section>
  );
}
