import Link from "next/link";
import { ArrowRight, MapPin, Truck } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { ROUTES } from "@/constants/routes";
import { formatNairaFromKobo } from "@/lib/format";

export function DeliveryCard() {
  return (
    <section className="flex h-full flex-col justify-between rounded-3xl bg-soft-pink p-6">
      <div className="space-y-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary">
          <MapPin className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="font-heading text-2xl font-bold text-text">
          Free Nationwide Delivery
        </h2>
        <p className="text-sm text-muted">
          On orders above{" "}
          {formatNairaFromKobo(SITE_CONFIG.freeDeliveryThresholdKobo)}
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <Link
          href={ROUTES.support}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-medium text-white hover:bg-primary-dark"
        >
          <span>Learn More</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Truck className="h-10 w-10 text-primary/40" aria-hidden="true" />
      </div>
    </section>
  );
}