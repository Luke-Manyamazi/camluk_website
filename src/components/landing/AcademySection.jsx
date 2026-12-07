import React from "react";
import { motion } from "framer-motion";
import { Monitor, FileSpreadsheet, Wrench, Code2, BookOpen, Award, ArrowUpRight, ArrowRight } from "lucide-react";

export const ACADEMY_URL = "https://academy.camluk.co.zw/";

const fadeUp = (delay = 0) => ({ initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-40px" }, transition: { duration: 0.5, ease: "easeOut", delay } });

const courses = [
  { Icon: Monitor, title: "Introduction to Computers", body: "What a computer is, how it works, hardware, software and getting around Windows." },
  { Icon: FileSpreadsheet, title: "Microsoft Office Basics", body: "Everyday Word, Excel and PowerPoint skills for school, work and business." },
  { Icon: Wrench, title: "PC Repairs Basics", body: "Find and fix common hardware and software problems with confidence." },
  { Icon: Code2, title: "Introduction to Web Development", body: "Build and publish your first website with HTML, CSS and JavaScript." },
];

const perks = [
  { Icon: BookOpen, text: "Learn at your own pace, with notes and resources to download" },
  { Icon: Award, text: "Earn a certificate when you complete a course" },
];

export default function AcademySection({ onNavigate, nextSection }) {
  return (
    <section id="academy" className="relative border-t border-border/60">
      <div className="h-1 w-24 bg-primary ml-6 lg:ml-10" />
      <div className="max-w-6xl mx-auto px-6 lg:px-10 py-16 sm:py-20 lg:py-24">
        <motion.div {...fadeUp(0)} className="grid lg:grid-cols-3 gap-8 mb-12">
          <div>
            <span className="text-xs font-mono text-primary uppercase tracking-widest block mb-4">Online courses</span>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tighter leading-tight">Camluk Academy</h2>
            <p className="mt-3 inline-block border border-primary/40 px-2.5 py-1 text-[10px] font-mono font-semibold text-primary uppercase tracking-[0.2em]">academy.camluk.co.zw</p>
          </div>
          <div className="lg:col-span-2 lg:pt-10">
            <p className="text-3xl sm:text-4xl font-black tracking-tighter text-foreground leading-tight mb-4">Learn. Practice. <span className="text-primary">Grow.</span></p>
            <p className="text-lg text-muted-foreground leading-relaxed">Practical tech courses for real-world skills, from computer basics to building websites. Created by the Camluk team and open to anyone, anywhere.</p>
          </div>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-px bg-border/40 border border-border/40 mb-10">
          {courses.map(({ Icon, title, body }, i) => (
            <motion.div key={title} {...fadeUp(i * 0.05)} className="bg-background p-6 group hover:bg-card/30 transition-colors">
              <Icon className="w-5 h-5 text-primary mb-4" />
              <h3 className="text-base font-bold text-foreground mb-1.5">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </motion.div>
          ))}
        </div>

        <motion.ul {...fadeUp(0.05)} className="grid sm:grid-cols-2 gap-4 mb-12">
          {perks.map(({ Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-sm text-muted-foreground">
              <Icon className="w-4 h-4 text-primary mt-0.5 shrink-0" />
              {text}
            </li>
          ))}
        </motion.ul>

        <motion.div {...fadeUp(0.1)} className="flex flex-col sm:flex-row gap-3">
          <a href={ACADEMY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground font-semibold text-sm px-8 py-3 hover:opacity-90 transition-opacity">
            Start learning <ArrowUpRight className="w-4 h-4" />
          </a>
          <a href={`${ACADEMY_URL}register`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 border border-border/60 text-foreground font-semibold text-sm px-8 py-3 hover:border-primary/50 hover:text-primary transition-colors">
            Create a free account
          </a>
          {nextSection && (
            <button type="button" onClick={() => onNavigate?.(nextSection)} className="inline-flex items-center justify-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary transition-colors px-4 py-3">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </motion.div>
      </div>
    </section>
  );
}
