import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { eventConfig } from "@/config/event";
import { Logo } from "./Logo";

export function Footer({ title = eventConfig.name }: { title?: string }) {
  const { contact } = eventConfig;
  const year = new Date().getFullYear();
  return (
    <footer className="dark-section border-t border-white/10 bg-ink-950 pb-28 pt-12 text-slate-400 sm:pb-12">
      <div className="container">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <Logo />
            <p className="mt-4 text-sm">{title}</p>
          </div>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-brand-400" aria-hidden />
              {contact.email ? (
                <a href={`mailto:${contact.email}`} className="hover:text-white">
                  {contact.email}
                </a>
              ) : (
                <span>Contact email – to be added</span>
              )}
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-brand-400" aria-hidden />
              {contact.phone ? (
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="hover:text-white">
                  {contact.phone}
                </a>
              ) : (
                <span>Contact phone – to be added</span>
              )}
            </li>
          </ul>
        </div>
        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {eventConfig.organiser}. All rights reserved.
          </p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {(Object.entries(eventConfig.legal) as [string, { title: string }][]).map(([slug, page]) => (
                <li key={slug}>
                  <Link href={`/${slug}`} className="hover:text-white">
                    {page.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
