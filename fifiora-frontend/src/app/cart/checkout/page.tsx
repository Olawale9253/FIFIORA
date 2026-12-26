"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CreditCard,
  Landmark,
  Smartphone,
  Lock,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { useCart, useClearCart } from "@/hooks/use-cart";
import { fetchCurrentUser } from "@/services/auth.service";
import {
  createOrder,
  markOrderPaymentSuccess,
} from "@/services/checkout.service";
import { fetchAddresses, createAddress } from "@/services/account.service";
import { formatNairaFromKobo } from "@/lib/format";
import { SITE_CONFIG } from "@/config/site";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { Address } from "@/types";

type PaymentMethod = "CARD" | "BANK_TRANSFER" | "OPAY" | "PALMPAY";

const PAYMENT_OPTIONS: {
  value: PaymentMethod;
  label: string;
  description: string;
  icon: typeof CreditCard;
}[] = [
  { value: "CARD", label: "Pay with Card", description: "Visa, Mastercard, Verve", icon: CreditCard },
  { value: "BANK_TRANSFER", label: "Bank Transfer", description: "Pay directly to our bank account", icon: Landmark },
  { value: "OPAY", label: "Pay with OPay", description: "Fast and secure payment", icon: Smartphone },
  { value: "PALMPAY", label: "Pay with PalmPay", description: "Quick and easy payment", icon: Smartphone },
];

type AddressDetails = Omit<Address, "id" | "isDefault">;

function isSameAddress(saved: Address, candidate: AddressDetails) {
  const fields: (keyof AddressDetails)[] = [
    "fullName",
    "phone",
    "email",
    "street",
    "city",
    "state",
    "landmark",
  ];

  return fields.every(
    (field) =>
      (saved[field] ?? "").trim().toLowerCase() ===
      (candidate[field] ?? "").trim().toLowerCase()
  );
}

function isValidCardNumber(cardNumber: string) {
  let sum = 0;
  let doubleDigit = false;

  for (let index = cardNumber.length - 1; index >= 0; index -= 1) {
    let digit = Number(cardNumber[index]);
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }

  return sum % 10 === 0;
}

export default function CheckoutPage() {
  const router = useRouter();

  const { data: currentUser, isLoading: authLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });

  const { data: cart, isLoading, isError, refetch } = useCart();
  const clearCart = useClearCart();

  const { data: savedAddresses = [], refetch: refetchAddresses } = useQuery({
    queryKey: ["account", "addresses"],
    queryFn: fetchAddresses,
    enabled: Boolean(currentUser),
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CARD");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedAddressId, setSelectedAddressId] = useState<string | "new">("new");
  const [saveAddress, setSaveAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressSaveError, setAddressSaveError] = useState<string | null>(null);
  const [addressSaveMessage, setAddressSaveMessage] = useState<string | null>(
    null
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [landmark, setLandmark] = useState("");

  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [cardNumberError, setCardNumberError] = useState<string | null>(null);
  const [cardExpiryError, setCardExpiryError] = useState<string | null>(null);
  const [cardCvcError, setCardCvcError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.replace("/login?redirect=/cart/checkout");
    }
  }, [authLoading, currentUser, router]);

  useEffect(() => {
    if (savedAddresses.length > 0 && selectedAddressId === "new") {
      const first = savedAddresses[0];
      const timer = window.setTimeout(() => {
        setSelectedAddressId(first.id ?? "new");
        setFullName(first.fullName);
        setEmail(first.email);
        setPhone(first.phone);
        setStreet(first.street);
        setCity(first.city);
        setState(first.state);
        setLandmark(first.landmark ?? "");
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [savedAddresses, selectedAddressId]);

  function fillAddress(addr: Address) {
    setFullName(addr.fullName);
    setEmail(addr.email);
    setPhone(addr.phone);
    setStreet(addr.street);
    setCity(addr.city);
    setState(addr.state);
    setLandmark(addr.landmark ?? "");
  }

  function getAddressDetails(): AddressDetails {
    return {
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      street: street.trim(),
      city: city.trim(),
      state: state.trim(),
      landmark: landmark.trim() || undefined,
    };
  }

  function clearAddressFeedback() {
    setAddressSaveError(null);
    setAddressSaveMessage(null);
  }

  const handleSaveAddress = async () => {
    clearAddressFeedback();
    const address = getAddressDetails();

    if (
      !address.fullName ||
      !address.phone ||
      !address.email ||
      !address.street ||
      !address.city ||
      !address.state
    ) {
      setAddressSaveError("Complete all required address fields first.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) {
      setAddressSaveError("Enter a valid email address.");
      return;
    }

    const existingAddress = savedAddresses.find((saved) =>
      isSameAddress(saved, address)
    );
    if (existingAddress) {
      setSelectedAddressId(existingAddress.id ?? "new");
      setSaveAddress(true);
      setAddressSaveMessage("This address is already saved to your account.");
      return;
    }

    if (savedAddresses.length >= 2) {
      setAddressSaveError("You can save at most 2 addresses.");
      return;
    }

    setSavingAddress(true);
    try {
      const createdAddress = await createAddress({
        ...address,
        isDefault: savedAddresses.length === 0,
      });
      await refetchAddresses();
      setSelectedAddressId(createdAddress.id);
      setSaveAddress(true);
      setAddressSaveMessage("Address saved to your account.");
    } catch (err) {
      setAddressSaveError(
        err instanceof Error ? err.message : "Could not save this address."
      );
    } finally {
      setSavingAddress(false);
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <LoadingState label="Loading checkout..." />
      </AppShell>
    );
  }

  if (!currentUser) return null;

  if (isLoading) {
    return (
      <AppShell>
        <LoadingState label="Loading checkout..." />
      </AppShell>
    );
  }

  if (isError) {
    return (
      <AppShell>
        <ErrorState
          message="Could not load your cart."
          onRetry={() => refetch()}
        />
      </AppShell>
    );
  }

  const items = cart?.items ?? [];
  if (items.length === 0) {
    return (
      <AppShell>
        <EmptyState
          title="Your cart is empty"
          description="Add products before proceeding to checkout."
        />
      </AppShell>
    );
  }

  const subtotalKobo =
    cart?.subtotalKobo ??
    items.reduce((sum, i) => sum + i.unitPriceKobo * i.quantity, 0);
  const deliveryFeeKobo = SITE_CONFIG.standardDeliveryFeeKobo;
  const totalKobo = subtotalKobo + deliveryFeeKobo;

  const handleCardNumberChange = (value: string) => {
    setCardNumber(value.replace(/\D/g, "").slice(0, 19));
    setCardNumberError(null);
    setError(null);
  };

  const handleExpiryChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 4);
    setCardExpiry(
      digits.length > 2
        ? `${digits.slice(0, 2)}/${digits.slice(2)}`
        : digits
    );
    setCardExpiryError(null);
    setError(null);
  };

  const handleCvcChange = (value: string) => {
    setCardCvc(value.replace(/\D/g, "").slice(0, 4));
    setCardCvcError(null);
    setError(null);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCardNumberError(null);
    setCardExpiryError(null);
    setCardCvcError(null);
    setSubmitting(true);

    try {
      if (paymentMethod === "CARD") {
        if (!/^\d{13,19}$/.test(cardNumber)) {
          throw new Error("Card number must be 13 to 19 digits");
        }

        if (!isValidCardNumber(cardNumber)) {
          throw new Error("Invalid card number");
        }

        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
          throw new Error(
            "Please enter the expiry date in MM/YY format, for example 08/28."
          );
        }

        if (!/^\d{3,4}$/.test(cardCvc)) {
          throw new Error(
            "CVC must be 3 or 4 digits"
          );
        }

        const [mm, yy] = cardExpiry.split("/").map(Number);
        const expiryDate = new Date(2000 + yy, mm, 0, 23, 59, 59, 999);
        if (expiryDate < new Date()) {
          throw new Error(
            "This card has expired. Please use a card with a valid expiry date."
          );
        }
      }

      const addressDetails = getAddressDetails();
      const alreadySaved = savedAddresses.some((saved) =>
        isSameAddress(saved, addressDetails)
      );
      if (saveAddress && !alreadySaved) {
        if (savedAddresses.length >= 2) {
          throw new Error("You can save at most 2 addresses");
        }
        await createAddress({
          ...addressDetails,
          isDefault: savedAddresses.length === 0,
        });
        await refetchAddresses();
      }

      const guestToken =
        typeof window !== "undefined"
          ? window.localStorage.getItem("fifiora_guest_token") ?? undefined
          : undefined;

      const created = await createOrder({
        shippingAddress: addressDetails,
        paymentMethod,
        guestToken,
      });

      await markOrderPaymentSuccess(created.orderId, {
        paymentMethod,
        card:
          paymentMethod === "CARD"
            ? { cardNumber, expiry: cardExpiry, cvc: cardCvc }
            : undefined,
      });

      router.replace(
  `/cart/processing?orderId=${created.orderId}&orderNumber=${created.orderNumber}&method=${paymentMethod}`
);

      clearCart.mutate();
      router.replace(`/orders/${created.orderId}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "";
      if (message === "Card number must be 13 to 19 digits") {
        setCardNumberError("Enter 13 to 19 digits for the card number.");
      } else if (message === "Invalid card number") {
        setCardNumberError("Invalid card number.");
      } else if (
        message === "Expiry must be MM/YY" ||
        message === "Card has expired"
      ) {
        setCardExpiryError(
          message === "Card has expired"
            ? "This card has expired."
            : "Enter the expiry date in MM/YY format."
        );
      } else if (message === "CVC must be 3 or 4 digits") {
        setCardCvcError("Enter the 3 or 4-digit security code.");
      } else {
      const cardErrorMessages: Record<string, string> = {
        "Validation failed":
          "We couldn't verify those card details. Please check the card number, expiry date, and security code.",
        "Card has expired":
          "This card has expired. Please use a card with a valid expiry date.",
        "Card number must be 13 to 19 digits":
          "Enter 13 to 19 digits for the card number.",
        "Expiry must be MM/YY":
          "Please enter the expiry date in MM/YY format, for example 08/28.",
        "CVC must be 3 or 4 digits":
          "Enter the 3 or 4-digit security code shown on your card.",
      };
      setError(
        paymentMethod === "CARD"
          ? cardErrorMessages[message] ??
              (message || "We couldn't complete the payment. Please try again.")
          : message || "We couldn't complete the payment. Please try again."
      );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href={ROUTES.cart}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Cart</span>
        </Link>

        <div className="rounded-3xl bg-gradient-to-r from-[#F7C6D9] via-[#F9DCE8] to-[#F3B6CE] p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/85 text-primary">
              <CreditCard className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-2xl font-bold text-text sm:text-4xl">
                Payment Method
              </h1>
              <p className="mt-0.5 text-xs text-text/80 sm:text-sm">
                Choose your preferred payment method to complete your order.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handlePay} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            {/* Saved Addresses */}
            {savedAddresses.length > 0 && (
              <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
                <p className="text-xs font-semibold text-muted">
                  Saved Addresses
                </p>
                <div className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {savedAddresses.map((addr) => {
                    const active = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(addr.id ?? "new");
                          fillAddress(addr);
                        }}
                        className={cn(
                          "flex w-full items-start justify-between gap-2 rounded-xl border p-2.5 text-left text-xs",
                          active
                            ? "border-primary bg-soft-pink/40"
                            : "border-border bg-background"
                        )}
                      >
                        <div>
                          <p className="font-semibold text-text">
                            {addr.fullName}
                          </p>
                          <p className="text-muted">
                            {addr.street}, {addr.city}, {addr.state}
                          </p>
                        </div>
                        {active && (
                          <CheckCircle2
                            className="h-4 w-4 text-primary"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId("new");
                      setFullName("");
                      setEmail("");
                      setPhone("");
                      setStreet("");
                      setCity("");
                      setState("");
                      setLandmark("");
                    }}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    + Use a new address
                  </button>
                </div>
              </section>
            )}

            {/* Delivery Address */}
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-3">
              <h2 className="font-heading text-lg font-bold text-text">
                Delivery Address
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearAddressFeedback();
                  }}
                  placeholder="Full Name"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearAddressFeedback();
                  }}
                  placeholder="Email"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearAddressFeedback();
                  }}
                  placeholder="Phone Number"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
                <input
                  required
                  value={street}
                  onChange={(e) => {
                    setStreet(e.target.value);
                    clearAddressFeedback();
                  }}
                  placeholder="Street Address"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    clearAddressFeedback();
                  }}
                  placeholder="City"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
                <input
                  required
                  value={state}
                  onChange={(e) => {
                    setState(e.target.value);
                    clearAddressFeedback();
                  }}
                  placeholder="State"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
                <input
                  value={landmark}
                  onChange={(e) => {
                    setLandmark(e.target.value);
                    clearAddressFeedback();
                  }}
                  placeholder="Landmark (optional)"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="h-4 w-4 accent-[#6D173D]"
                />
                <span>Save this address to my account</span>
              </label>

              <div className="space-y-2">
                <Button
                  type="button"
                  size="sm"
                  className="w-full sm:w-auto"
                  disabled={savingAddress}
                  onClick={handleSaveAddress}
                >
                  <span>{savingAddress ? "Saving..." : "Save Address"}</span>
                </Button>
                {addressSaveError && (
                  <p className="text-xs font-medium text-red-600" role="alert">
                    {addressSaveError}
                  </p>
                )}
                {addressSaveMessage && (
                  <p className="text-xs font-medium text-emerald-700" role="status">
                    {addressSaveMessage}
                  </p>
                )}
              </div>
            </section>

            {/* Payment Methods */}
            <section className="space-y-3">
              <h2 className="font-heading text-lg font-bold text-text">
                Select Payment Method
              </h2>

              {PAYMENT_OPTIONS.map((method) => {
                const Icon = method.icon;
                const selected = paymentMethod === method.value;

                return (
                  <div
                    key={method.value}
                    className={cn(
                      "rounded-2xl border p-4 transition-colors",
                      selected
                        ? "border-primary bg-soft-pink/40"
                        : "border-border bg-surface"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setPaymentMethod(method.value)}
                      className="flex w-full items-center gap-3 text-left"
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                          selected
                            ? "bg-primary text-white"
                            : "bg-soft-pink text-primary"
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>

                      <div className="flex-1">
                        <p className="text-sm font-semibold text-text">
                          {method.label}
                        </p>
                        <p className="text-xs text-muted">
                          {method.description}
                        </p>
                      </div>
                    </button>

                    {selected && method.value === "CARD" && (
                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <input
                            inputMode="numeric"
                            value={cardNumber}
                            onChange={(e) =>
                              handleCardNumberChange(e.target.value)
                            }
                            placeholder="Card Number"
                            maxLength={19}
                            aria-invalid={Boolean(cardNumberError)}
                            className={cn(
                              "h-10 w-full rounded-xl border bg-background px-3 text-sm focus:outline-none",
                              cardNumberError
                                ? "border-red-600 focus:border-red-600"
                                : "border-border focus:border-primary"
                            )}
                          />
                          {cardNumberError && (
                            <p className="mt-1 text-xs font-medium text-red-700">
                              {cardNumberError}
                            </p>
                          )}
                        </div>
                        <div>
                          <input
                            value={cardExpiry}
                            onChange={(e) => handleExpiryChange(e.target.value)}
                            placeholder="MM / YY"
                            maxLength={5}
                            inputMode="numeric"
                            aria-invalid={Boolean(cardExpiryError)}
                            className={cn(
                              "h-10 w-full rounded-xl border bg-background px-3 text-sm focus:outline-none",
                              cardExpiryError
                                ? "border-red-600 focus:border-red-600"
                                : "border-border focus:border-primary"
                            )}
                          />
                          {cardExpiryError && (
                            <p className="mt-1 text-xs font-medium text-red-700">
                              {cardExpiryError}
                            </p>
                          )}
                        </div>
                        <div>
                          <input
                            inputMode="numeric"
                            value={cardCvc}
                            onChange={(e) => handleCvcChange(e.target.value)}
                            placeholder="CVC"
                            maxLength={4}
                            aria-invalid={Boolean(cardCvcError)}
                            className={cn(
                              "h-10 w-full rounded-xl border bg-background px-3 text-sm focus:outline-none",
                              cardCvcError
                                ? "border-red-600 focus:border-red-600"
                                : "border-border focus:border-primary"
                            )}
                          />
                          {cardCvcError && (
                            <p className="mt-1 text-xs font-medium text-red-700">
                              {cardCvcError}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>

            <div className="flex items-center gap-3 rounded-2xl bg-soft-pink/70 p-4 text-xs text-text">
              <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>
                Your payment is secure. We use bank-level security to protect
                your information.
              </span>
            </div>
          </div>

          {/* Order Summary */}
          <aside className="h-fit space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-4">
            <h2 className="font-heading text-lg font-bold text-text">
              Order Summary
            </h2>

            <div className="max-h-64 space-y-3 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-border bg-background p-2.5"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-soft-pink/60">
                    {item.image?.url ? (
                      <img
                        src={item.image.url}
                        alt={item.image.alt || item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-xs font-semibold text-text">
                      {item.name}
                    </p>
                    {item.variantLabel && (
                      <p className="text-[11px] text-muted">
                        {item.variantLabel}
                      </p>
                    )}
                    <p className="mt-0.5 text-xs font-bold text-primary">
                      {formatNairaFromKobo(item.unitPriceKobo)}
                    </p>
                    <p className="text-[11px] text-muted">
                      Qty: {item.quantity}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-t border-border pt-3 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="font-semibold text-text">
                  {formatNairaFromKobo(subtotalKobo)}
                </span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Delivery Fee</span>
                <span className="font-semibold text-text">
                  {formatNairaFromKobo(deliveryFeeKobo)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base">
                <span className="font-semibold text-text">Total</span>
                <span className="font-heading text-xl font-bold text-primary">
                  {formatNairaFromKobo(totalKobo)}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? "Processing Payment..." : "Pay Now"}</span>
            </Button>

            <Link
              href={ROUTES.cart}
              className="block text-center text-xs font-medium text-primary hover:underline"
            >
              Back to Cart
            </Link>
          </aside>
        </form>
      </div>
    </AppShell>
  );
}