import Link from "next/link";
import {
  Mail,
  Phone,
  MessageCircle,
  MapPin,
  ShoppingBag,
  ShieldCheck,
  Headphones,
  Truck,
  RotateCcw,
  Lock,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { ROUTES } from "@/constants/routes";

const SHOP_LINKS = [
  { label: "Discover", href: ROUTES.home },
  { label: "All Products", href: ROUTES.products },
  { label: "My Wishlist", href: ROUTES.wishlist },
  { label: "My Cart", href: ROUTES.cart },
  { label: "My Orders", href: ROUTES.orders },
];

const ACCOUNT_LINKS = [
  { label: "My Account", href: ROUTES.account },
  { label: "Profile Overview", href: ROUTES.account },
  { label: "Saved Addresses", href: ROUTES.account },
  { label: "Security Settings", href: ROUTES.account },
  { label: "Notifications", href: ROUTES.account },
];

const HELP_LINKS = [
  { label: "Support Center", href: ROUTES.support },
  { label: "Contact Us", href: ROUTES.support },
  { label: "Delivery Information", href: ROUTES.support },
  { label: "Returns & Exchanges", href: ROUTES.support },
  { label: "FAQs", href: ROUTES.support },
];

const LEGAL_LINKS = [
  { label: "About Fifiora", href: ROUTES.home },
  { label: "Terms of Service", href: ROUTES.support },
  { label: "Privacy Policy", href: ROUTES.support },
  { label: "Refund Policy", href: ROUTES.support },
  { label: "Cookie Policy", href: ROUTES.support },
];

export function Footer() {
  const whatsappUrl = `https://wa.me/${SITE_CONFIG.supportWhatsApp}`;
  const phoneUrl = `tel:${SITE_CONFIG.supportPhone}`;
  const mailUrl = `mailto:${SITE_CONFIG.supportEmail}`;

  return (
    <footer className="mt-12 border-t border-border bg-[#FCE4EF] text-text">
      {/* Top Footer */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-1">
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary shadow-sm">
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="font-heading text-2xl font-bold tracking-tight text-primary">
                  Fifiora
                </span>
              </div>
              <span className="mt-1 text-[11px] font-medium text-primary/80">
                {SITE_CONFIG.tagline}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-text/70">
              Your modern destination for men&apos;s and women&apos;s fashion,
              footwear, watches, bags and everyday accessories across Nigeria.
            </p>

            <div className="flex items-center gap-2 text-xs text-text/70">
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Lagos, Nigeria · Nationwide delivery</span>
            </div>
          </div>

          {/* Shop Links */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-primary">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-text/75 sm:text-sm">
              {SHOP_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account Links */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-primary">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-text/75 sm:text-sm">
              {ACCOUNT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Help & Support */}
          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-primary">
              Help &amp; Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-text/75 sm:text-sm">
              {HELP_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact + Legal */}
          <div className="space-y-5">
            <div>
              <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-primary">
                Contact Us
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-text/75 sm:text-sm">
                <li>
                  <a
                    href={phoneUrl}
                    className="inline-flex items-center gap-2 hover:text-primary"
                  >
                    <Phone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>{SITE_CONFIG.supportPhone}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-primary"
                  >
                    <MessageCircle
                      className="h-3.5 w-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>WhatsApp Support</span>
                  </a>
                </li>
                <li>
                  <a
                    href={mailUrl}
                    className="inline-flex items-center gap-2 break-all hover:text-primary"
                  >
                    <Mail className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>{SITE_CONFIG.supportEmail}</span>
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-primary">
                Legal
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-text/70">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="transition-colors hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

    

      {/* Bottom Copyright Bar */}
      <div className="border-t border-[#F3D6E2] bg-[#F9EEF2]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3.5 text-[11px] text-text/65 sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 {SITE_CONFIG.name}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href={ROUTES.support} className="hover:text-primary">
              Terms
            </Link>
            <Link href={ROUTES.support} className="hover:text-primary">
              Privacy
            </Link>
            <Link href={ROUTES.support} className="hover:text-primary">
              Support
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}