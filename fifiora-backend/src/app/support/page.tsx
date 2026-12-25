"use client";

import { useState } from "react";
import {
  Mail,
  Phone,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  Truck,
  RotateCcw,
  Send,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { SITE_CONFIG } from "@/config/site";
import { submitSupportMessage } from "@/services/account.service";
import { formatNairaFromKobo } from "@/lib/format";
import { useMutation } from "@tanstack/react-query";

export default function SupportPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const mutation = useMutation({
    mutationFn: submitSupportMessage,
    onSuccess: () => {
      setSubject("");
      setMessage("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({
      fullName: fullName.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
    });
  };

  const whatsappUrl = `https://wa.me/${SITE_CONFIG.supportWhatsApp}`;
  const phoneUrl = `tel:${SITE_CONFIG.supportPhone}`;
  const mailUrl = `mailto:${SITE_CONFIG.supportEmail}`;

  return (
    <AppShell>
      <section className="space-y-6">
        <div className="overflow-hidden rounded-3xl bg-[#F9DCE8]">
          <img
            src="/images/banners/support-banner-no-button.png"
            alt="Support — We're here to help. Get quick answers, find solutions, or reach out to our team."
            className="block h-auto w-full object-contain"
          />
        </div>

        {/* Direct Contact Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <a
            href={mailUrl}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-primary/40"
          >
            <div className="flex items-center gap-2 text-primary">
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Email
              </span>
            </div>
            <p className="mt-2 break-all text-sm font-medium text-text">
              {SITE_CONFIG.supportEmail}
            </p>
            <p className="mt-1 text-xs text-muted">
              For order questions, returns and account help.
            </p>
          </a>

          <a
            href={phoneUrl}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-primary/40"
          >
            <div className="flex items-center gap-2 text-primary">
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                Phone
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-text">
              {SITE_CONFIG.supportPhone}
            </p>
            <p className="mt-1 text-xs text-muted">
              Call during support hours for urgent delivery issues.
            </p>
          </a>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-primary/40"
          >
            <div className="flex items-center gap-2 text-primary">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wide">
                WhatsApp
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-text">
              +{SITE_CONFIG.supportWhatsApp}
            </p>
            <p className="mt-1 text-xs text-muted">
              Chat directly with our support team on WhatsApp.
            </p>
          </a>
        </div>

        {/* Policy summary + Form */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-text">
              Delivery &amp; Returns
            </h2>

            <div className="flex items-start gap-3 text-sm text-text">
              <Truck
                className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">Nationwide Delivery</p>
                <p className="mt-0.5 text-xs text-muted">
                  Local and nationwide delivery across Nigeria. Standard delivery
                  fee is{" "}
                  <span className="font-semibold text-text">
                    {formatNairaFromKobo(SITE_CONFIG.standardDeliveryFeeKobo)}
                  </span>
                  . Final fees are confirmed before payment based on your
                  delivery zone.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm text-text">
              <RotateCcw
                className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">Easy Returns &amp; Exchanges</p>
                <p className="mt-0.5 text-xs text-muted">
                  Eligible items can be returned or exchanged within the published
                  return window in original condition and packaging.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-soft-pink p-4">
              <p className="text-xs font-semibold text-primary">
                Need a quick response?
              </p>
              <p className="mt-1 text-xs text-muted">
                Use WhatsApp for fastest support on order status and delivery
                updates.
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-white hover:bg-primary-dark"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open WhatsApp</span>
              </a>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-3"
          >
            <h2 className="font-heading text-lg font-bold text-text">
              Send Us a Message
            </h2>

            {mutation.isSuccess && (
              <div className="flex items-center gap-2 rounded-xl bg-soft-pink px-3 py-2 text-xs font-medium text-primary">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  Your message has been sent. We will get back to you.
                </span>
              </div>
            )}

            {mutation.isError && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                <span>Could not send message. Please try again.</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="support-name"
                  className="text-xs font-medium text-muted"
                >
                  Full Name
                </label>
                <input
                  id="support-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text focus:border-primary focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="support-email"
                  className="text-xs font-medium text-muted"
                >
                  Email
                </label>
                <input
                  id="support-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="support-subject"
                className="text-xs font-medium text-muted"
              >
                Subject
              </label>
              <input
                id="support-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="support-message"
                className="text-xs font-medium text-muted"
              >
                Message
              </label>
              <textarea
                id="support-message"
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-xl border border-border bg-background p-3 text-sm text-text focus:border-primary focus:outline-none"
              />
            </div>

            <Button type="submit" disabled={mutation.isPending}>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{mutation.isPending ? "Sending..." : "Send Message"}</span>
            </Button>
          </form>
        </div>
      </section>
    </AppShell>
  );
}