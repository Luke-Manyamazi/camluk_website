import React from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Bot, ChevronRight, GraduationCap, MessageCircle, Play, Sparkles } from "lucide-react";

const WHATSAPP_NUMBER = "263718604286";
// EzGro BusinessOS product site and its no-signup demo.
const EZGRO_URL = "https://camluk-whatsapp-commerce-web.onrender.com";
const ACADEMY_URL = "https://academy.camluk.co.zw/";

const fadeUp = (delay = 0) => ({ initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-40px" }, transition: { duration: 0.5, ease: "easeOut", delay } });

const ezgroFeatures = [
  "Answers customers on WhatsApp and turns chats into leads",
  "One CRM for conversations, leads, customers and services",
  "AI Business Engine that finds, qualifies and pitches new customers",
  "Every outreach campaign waits for your approval",
];

// Products in development. Keep this list in step with the company profile.
const comingSoon = [
  { name: "RestPay", tag: "Business app for small shops", body: "Offline-first sales, stock and money management for restaurants, takeaways, grocery shops, bakeries and bottle stores." },
  { name: "Camluk Play AI", tag: "Learning for children", body: "AI-powered games, learning and creativity for homes, schools and rural learning centres, with child safety built in." },
  { name: "Chenesa", tag: "AI email clean-up", body: "Cleans and organises Gmail, Outlook, Yahoo and company inboxes. Nothing is permanently deleted, and every run can be undone." },
  { name: "iSolveAI", tag: "For IT technicians", body: "A browser extension that turns confusing error messages into clear explanations and practical fix steps." },
  { name: "FLYJOY", tag: "Wildlife protection", body: "Offline-first reporting for rangers: animal sightings, health records, and danger and poaching alerts with GPS and photos." },
];

const openWhatsApp = (message) => window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");

export default function ProductsSection() {
  return (
    <section id="products" className="relative border-t border-border/60">
      <div className="h-1 w-24 bg-primary ml-6 lg:ml-10" />
      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-20 lg:py-28">
        <motion.div {...fadeUp(0)} className="grid lg:grid-cols-3 gap-8 mb-14">
          <div><span className="text-xs font-mono text-primary uppercase tracking-widest block mb-4">Our Products</span><h2 className="text-4xl sm:text-5xl font-black tracking-tighter leading-tight">Software we build, run and sell.</h2></div>
          <div className="lg:col-span-2 lg:pt-14"><p className="text-xl text-muted-foreground leading-relaxed">Alongside custom work for our clients, Camluk builds its own products: ready-to-use software for businesses, learners and communities.</p></div>
        </motion.div>

        {/* Featured: EzGro BusinessOS */}
        <motion.div {...fadeUp(0.05)} className="relative overflow-hidden border border-primary/40 bg-card/40 mb-6">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-primary/15 rounded-full blur-[90px] pointer-events-none" />
          <div className="relative grid lg:grid-cols-[1.1fr_1fr] gap-10 p-8 lg:p-12">
            <div>
              <div className="flex flex-wrap items-center gap-3 mb-5">
                <span className="text-xs font-mono text-muted-foreground">01</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary text-primary-foreground text-[10px] font-mono font-bold uppercase tracking-widest"><Sparkles className="w-3 h-3" /> Available · Early access</span>
              </div>
              <h3 className="text-3xl sm:text-4xl font-black tracking-tighter leading-tight">EzGro <span className="text-primary">BusinessOS</span></h3>
              <p className="text-xs font-mono text-muted-foreground mt-2 uppercase tracking-widest">WhatsApp sales · CRM · AI growth</p>
              <p className="text-base text-muted-foreground leading-relaxed mt-5">Sell on WhatsApp and grow on autopilot. EzGro BusinessOS answers your customers, keeps every lead in one place, and runs an AI engine that finds and pitches new business, with your approval at every step. We set it up with you.</p>
              <div className="flex flex-wrap gap-3 mt-7">
                <a href={`${EZGRO_URL}/demo`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 text-sm font-bold hover:bg-primary/90 transition-all"><Play className="w-4 h-4 fill-current" />Try the live demo</a>
                <a href={EZGRO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border-2 border-primary text-primary px-5 py-3 text-sm font-bold hover:bg-primary hover:text-primary-foreground transition-all">See EzGro BusinessOS<ArrowUpRight className="w-4 h-4" /></a>
                <button onClick={() => openWhatsApp("Hello, I'd like early access to EzGro BusinessOS.")} className="inline-flex items-center gap-2 border border-border/60 text-foreground px-5 py-3 text-sm font-bold hover:border-primary/50 transition-all"><MessageCircle className="w-4 h-4" />Join early access</button>
              </div>
            </div>
            <ul className="space-y-4 lg:pt-12">
              {ezgroFeatures.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm"><div className="w-8 h-8 border border-primary/30 bg-primary/10 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-primary" /></div><span className="text-muted-foreground leading-snug pt-1.5">{item}</span></li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* Camluk Academy */}
        <motion.div {...fadeUp(0.08)} className="border border-border/60 bg-card/20 p-8 lg:p-10 mb-14 grid sm:grid-cols-[auto_1fr_auto] gap-6 items-center">
          <div className="w-12 h-12 border border-primary/40 bg-primary/10 flex items-center justify-center"><GraduationCap className="w-6 h-6 text-primary" /></div>
          <div>
            <div className="flex flex-wrap items-center gap-3"><span className="text-xs font-mono text-muted-foreground">02</span><h3 className="text-xl font-bold">Camluk Academy</h3><span className="px-2.5 py-0.5 border border-primary/40 text-primary text-[10px] font-mono font-bold uppercase tracking-widest">Available</span></div>
            <p className="text-sm text-muted-foreground leading-relaxed mt-2">Practical, self-paced IT courses with quizzes and certificates, for beginners and professionals.</p>
          </div>
          <a href={ACADEMY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border-2 border-primary text-primary px-5 py-3 text-sm font-bold hover:bg-primary hover:text-primary-foreground transition-all whitespace-nowrap">Explore courses<ChevronRight className="w-4 h-4" /></a>
        </motion.div>

        {/* In development */}
        <motion.div {...fadeUp(0.1)} className="flex items-end justify-between gap-4 mb-6">
          <div><span className="text-xs font-mono text-primary uppercase tracking-widest block mb-2">Coming soon</span><h3 className="text-2xl font-black tracking-tighter">In development at Camluk</h3></div>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border/40 border border-border/40">
          {comingSoon.map(({ name, tag, body }, i) => (
            <motion.div key={name} {...fadeUp(0.12 + i * 0.04)} className="bg-[#0d0d0d] p-6 flex flex-col">
              <div className="flex items-center justify-between gap-3"><span className="text-xs font-mono text-muted-foreground">{String(i + 3).padStart(2, "0")}</span><span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground border border-border/60 px-2 py-0.5">Coming soon</span></div>
              <h4 className="text-lg font-bold mt-4">{name}</h4>
              <p className="text-xs font-mono text-primary mt-0.5">{tag}</p>
              <p className="text-sm text-muted-foreground leading-relaxed mt-3 flex-1">{body}</p>
              <button onClick={() => openWhatsApp(`Hello, I'd like to hear when ${name} is available.`)} className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:gap-2.5 transition-all self-start">Register interest<ChevronRight className="w-4 h-4" /></button>
            </motion.div>
          ))}
          <div className="bg-[#0d0d0d] p-6 flex flex-col justify-center border-l-2 border-primary/60">
            <p className="text-sm text-muted-foreground leading-relaxed">Need something built for your business? Our services team designs and delivers custom software too.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
