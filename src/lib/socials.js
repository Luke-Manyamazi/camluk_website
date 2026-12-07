import { FaWhatsapp, FaFacebookF, FaInstagram, FaTiktok, FaLinkedinIn } from "react-icons/fa";

// Single source of truth for Camluk's official social channels.
export const WHATSAPP_NUMBER = "263718604286";

export const SOCIALS = [
  { name: "WhatsApp", handle: "+263 71 860 4286", href: `https://wa.me/${WHATSAPP_NUMBER}`, Icon: FaWhatsapp },
  { name: "Facebook", handle: "Camluk Technologies", href: "https://www.facebook.com/profile.php?id=61591585066428", Icon: FaFacebookF },
  { name: "Instagram", handle: "@camluktechnologies", href: "https://www.instagram.com/camluktechnologies/", Icon: FaInstagram },
  { name: "TikTok", handle: "@camluktech", href: "https://www.tiktok.com/@camluktech", Icon: FaTiktok },
  { name: "LinkedIn", handle: "Camluk Technologies", href: "https://www.linkedin.com/company/115872436/", Icon: FaLinkedinIn },
];
