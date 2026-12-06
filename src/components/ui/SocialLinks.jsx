import React from "react";

// Official Camluk Technologies social accounts. Keep in step with the company profile.
export const SOCIALS = [
  {
    name: "Facebook",
    handle: "Camluk Technologies",
    href: "https://www.facebook.com/share/19ywWpjaGi/",
    path: "M13.5 21v-7.5h2.53l.38-2.94H13.5V8.69c0-.85.24-1.43 1.46-1.43h1.56V4.63A20.9 20.9 0 0 0 14.25 4.5c-2.25 0-3.79 1.37-3.79 3.89v2.17H7.92v2.94h2.54V21h3.04Z",
  },
  {
    name: "Instagram",
    handle: "@camluktechnologies",
    href: "https://www.instagram.com/camluktechnologies/",
    path: "M12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm5.85-7.78a1.07 1.07 0 1 1-2.15 0 1.07 1.07 0 0 1 2.15 0ZM21 8.3c-.06-1.43-.38-2.7-1.43-3.75C18.53 3.5 17.26 3.17 15.83 3.1 14.36 3.02 9.64 3.02 8.17 3.1c-1.43.07-2.7.39-3.75 1.44S3.06 6.87 3 8.3c-.08 1.47-.08 6.19 0 7.66.06 1.43.38 2.7 1.43 3.75s2.32 1.37 3.75 1.44c1.47.08 6.19.08 7.66 0 1.43-.07 2.7-.39 3.75-1.44 1.04-1.05 1.37-2.32 1.43-3.75.08-1.47.08-6.18 0-7.65ZM19.1 17.5a3 3 0 0 1-1.7 1.7c-1.18.47-3.97.36-5.27.36s-4.1.1-5.27-.36a3 3 0 0 1-1.7-1.7c-.47-1.18-.36-3.97-.36-5.27s-.1-4.1.36-5.27a3 3 0 0 1 1.7-1.7c1.18-.47 3.97-.36 5.27-.36s4.1-.1 5.27.36a3 3 0 0 1 1.7 1.7c.47 1.18.36 3.97.36 5.27s.1 4.1-.36 5.27Z",
  },
  {
    name: "TikTok",
    handle: "@camluktech",
    href: "https://www.tiktok.com/@camluktech",
    path: "M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6c0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64A5.7 5.7 0 0 0 9.85 21a5.7 5.7 0 0 0 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z",
  },
];

/** Row of social icon links. `size` is the icon box in px. */
export default function SocialLinks({ className = "", size = 36, showHandles = false }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {SOCIALS.map(({ name, handle, href, path }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Camluk Technologies on ${name}`}
          title={`${name} · ${handle}`}
          className="group inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
        >
          <span className="inline-flex items-center justify-center border border-border/60 group-hover:border-primary/50 transition-colors" style={{ width: size, height: size }}>
            <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5} fill="currentColor" aria-hidden="true"><path d={path} /></svg>
          </span>
          {showHandles && <span className="text-sm">{handle}</span>}
        </a>
      ))}
    </div>
  );
}
