import { FaWhatsapp } from "react-icons/fa";
import { WHATSAPP_NUMBER } from "@/lib/socials";

export default function WhatsAppFloat() {
  const phoneNumber = WHATSAPP_NUMBER;
  const message = "Hello, I'm interested in your services";

  const url = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={url}
      aria-label="Chat with us on WhatsApp"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-32 sm:bottom-28 right-8 z-50"
    >
      <div className="w-14 h-14 flex items-center justify-center rounded-full bg-green-500 shadow-lg hover:scale-110 transition-transform duration-300">
        <FaWhatsapp className="text-white text-2xl" />
      </div>
    </a>
  );
}