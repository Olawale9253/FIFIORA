"use client";

import { useEffect, useState } from "react";
import {
  User,
  MapPin,
  ShieldCheck,
  Bell,
  Heart,
  Tag,
  Clock,
  Trash2,
  Lock,
  Smartphone,
  Mail,
  Pencil,
  Plus,
  Home,
  Save,
  Package,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { useRouter } from "next/navigation";
import { requestAccountDeletion } from "@/services/account.service";
import { LoadingState, ErrorState, EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchProfile,
  updateProfile,
  fetchAddresses,
  createAddress,
  deleteAddress,
} from "@/services/account.service";
import { fetchOrders } from "@/services/order.service";
import { useWishlist } from "@/hooks/use-wishlist";
import { cn } from "@/lib/utils";
import { fetchCurrentUser } from "@/services/auth.service";

type AccountSection =
  | "overview"
  | "addresses"
  | "security"
  | "notifications"
  | "preferences"
  | "coupons"
  | "privacy"
  | "delete";

const SIDEBAR_ITEMS: {
  id: AccountSection;
  label: string;
  icon: typeof User;
}[] = [
  { id: "overview", label: "Profile Overview", icon: User },
  { id: "addresses", label: "My Addresses", icon: MapPin },
  { id: "security", label: "Security Settings", icon: ShieldCheck },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "preferences", label: "My Preferences", icon: Heart },
  { id: "coupons", label: "Coupons & Offers", icon: Tag },
  { id: "privacy", label: "Privacy & Data", icon: Clock },
  { id: "delete", label: "Delete Account", icon: Trash2 },
];

export default function AccountPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: currentUser, isLoading: authLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 1000 * 60,
  });

  useEffect(() => {
    if (!authLoading && !currentUser) {
      router.replace("/login?redirect=/account");
    }
  }, [authLoading, currentUser, router]);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [activeSection, setActiveSection] = useState<AccountSection>("overview");
  const [editingProfile, setEditingProfile] = useState(false);
  const [addingAddress, setAddingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await requestAccountDeletion();
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("fifiora_admin_token");
      }
      queryClient.setQueryData(["auth", "me"], null);
      queryClient.removeQueries({ queryKey: ["auth", "me"] });
      queryClient.clear();
      router.replace("/");
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete account"
      );
    } finally {
      setDeleting(false);
    }
  };

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [notifications, setNotifications] = useState({
    orderUpdates: true,
    promotions: true,
    wishlistAlerts: false,
  });

  const [newAddress, setNewAddress] = useState({
    fullName: "",
    phone: "",
    email: "",
    street: "",
    city: "",
    state: "",
    landmark: "",
  });

  const {
    data: profile,
    isLoading: profileLoading,
    isError: profileError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ["account", "profile"],
    queryFn: fetchProfile,
    enabled: Boolean(currentUser),
  });

  const {
    data: addresses,
    isLoading: addressesLoading,
    isError: addressesError,
    refetch: refetchAddresses,
  } = useQuery({
    queryKey: ["account", "addresses"],
    queryFn: fetchAddresses,
    enabled: Boolean(currentUser),
  });

  const createAddressMutation = useMutation({
    mutationFn: createAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account", "addresses"] });
      setNewAddress({
        fullName: "",
        phone: "",
        email: "",
        street: "",
        city: "",
        state: "",
        landmark: "",
      });
      setAddingAddress(false);
      setAddressError(null);
    },
    onError: (err: unknown) => {
      setAddressError(
        err instanceof Error ? err.message : "Could not save address"
      );
    },
  });

  const deleteAddressMutation = useMutation({
    mutationFn: deleteAddress,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account", "addresses"] });
    },
  });

  const { data: orders } = useQuery({
    queryKey: ["orders"],
    queryFn: fetchOrders,
    enabled: Boolean(currentUser),
  });

  const { data: wishlist } = useWishlist();

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName ?? "");
      setLastName(profile.lastName ?? "");
      setPhone(profile.phone ?? "");
      setEmail(profile.email ?? "");
    }
  }, [profile]);

  const updateProfileMutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account", "profile"] });
      setEditingProfile(false);
    },
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim() || undefined,
    });
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError(null);

    if (addresses && addresses.length >= 2) {
      setAddressError("You can save at most 2 addresses");
      return;
    }

    createAddressMutation.mutate({
      fullName: newAddress.fullName.trim(),
      phone: newAddress.phone.trim(),
      email: newAddress.email.trim(),
      street: newAddress.street.trim(),
      city: newAddress.city.trim(),
      state: newAddress.state.trim(),
      landmark: newAddress.landmark.trim() || undefined,
      isDefault: !addresses || addresses.length === 0,
    });
  };

  const toggleNotification = (key: keyof typeof notifications) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const fullName =
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ") || "—";

  const totalOrders = orders?.length ?? 0;
  const wishlistCount = wishlist?.length ?? 0;
  const ratingDisplay = totalOrders > 0 ? "4.8" : "—";

  if (authLoading || !currentUser) {
    return (
      <AppShell>
        {authLoading ? (
          <LoadingState label="Checking your account..." />
        ) : (
          <LoadingState label="Redirecting to login..." />
        )}
      </AppShell>
    );
  }

  return (
    <AppShell>
      <section className="space-y-5">
        {/* Top Profile Header Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#F7C6D9] via-[#F9DCE8] to-[#F3B6CE] p-5 sm:p-6">
          {profileLoading ? (
            <LoadingState label="Loading account..." />
          ) : profileError ? (
            <ErrorState
              message="Could not load your account profile from the server."
              onRetry={() => refetchProfile()}
            />
          ) : (
            <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-white bg-primary text-white sm:h-20 sm:w-20">
                  {profile?.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-heading text-2xl font-bold">
                      {(profile?.firstName?.[0] ?? "F").toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h1 className="truncate font-heading text-xl font-bold text-text sm:text-2xl">
                    {fullName}
                  </h1>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-text/80 sm:text-sm">
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{profile?.email ?? "—"}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-white/40 pt-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <div className="flex flex-col items-center text-center">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-primary">
                    <Package className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="mt-1 text-base font-bold text-text">
                    {totalOrders}
                  </span>
                  <span className="text-[11px] text-text/70">Total Orders</span>
                </div>

                <div className="flex flex-col items-center text-center">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-primary">
                    <Heart className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="mt-1 text-base font-bold text-text">
                    {wishlistCount}
                  </span>
                  <span className="text-[11px] text-text/70">
                    Wishlist Items
                  </span>
                </div>

                <div className="flex flex-col items-center text-center">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-primary">
                    <Star className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="mt-1 text-base font-bold text-text">
                    {ratingDisplay}
                  </span>
                  <span className="text-[11px] text-text/70">
                    Customer Rating
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="rounded-2xl border border-border bg-surface p-3 shadow-sm lg:col-span-3">
            <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm",
                      active
                        ? "bg-soft-pink font-semibold text-primary"
                        : "text-text hover:bg-soft-pink/60"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-primary" : "text-muted"
                      )}
                      aria-hidden="true"
                    />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="space-y-5 lg:col-span-9">
            {(activeSection === "overview" ||
              activeSection === "preferences") && (
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h2 className="font-heading text-base font-bold text-text sm:text-lg">
                      Profile Information
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingProfile((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-primary hover:bg-soft-pink"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{editingProfile ? "Cancel" : "Edit Profile"}</span>
                  </button>
                </div>

                {!editingProfile ? (
                  <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-soft-pink text-primary">
                      {profile?.avatarUrl ? (
                        <img
                          src={profile.avatarUrl}
                          alt={fullName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-7 w-7" aria-hidden="true" />
                      )}
                    </div>

                    <div className="space-y-1 text-sm">
                      <p className="font-semibold text-text">{fullName}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{profile?.email ?? "—"}</span>
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{profile?.phone ?? "No phone added"}</span>
                      </p>
                      <p className="text-[11px] text-muted">
                        Keep your information up to date for a better shopping
                        experience.
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-muted">
                          First Name
                        </label>
                        <input
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted">
                          Last Name
                        </label>
                        <input
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-muted">
                          Email
                        </label>
                        <input
                          type="email"
                          value={email}
                          disabled
                          className="mt-1 h-10 w-full rounded-xl border border-border bg-soft-pink/50 px-3 text-sm text-muted"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted">
                          Phone
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      size="sm"
                      disabled={updateProfileMutation.isPending}
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {updateProfileMutation.isPending
                          ? "Saving..."
                          : "Save Changes"}
                      </span>
                    </Button>
                  </form>
                )}
              </div>
            )}

            {(activeSection === "overview" || activeSection === "addresses") && (
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h2 className="font-heading text-base font-bold text-text sm:text-lg">
                      My Addresses
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingAddress((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-primary hover:bg-soft-pink"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Address</span>
                  </button>
                </div>

                {addressesLoading && (
                  <LoadingState label="Loading addresses..." />
                )}

                {addressesError && (
                  <ErrorState
                    message="Could not load saved addresses."
                    onRetry={() => refetchAddresses()}
                  />
                )}

                {!addressesLoading &&
                  !addressesError &&
                  (!addresses || addresses.length === 0) &&
                  !addingAddress && (
                    <EmptyState
                      title="No saved addresses"
                      description="Add a delivery address to speed up checkout."
                    />
                  )}

                {addingAddress && (
                  <form
                    onSubmit={handleAddAddress}
                    className="rounded-2xl border border-border bg-background p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={newAddress.fullName}
                        onChange={(e) =>
                          setNewAddress({
                            ...newAddress,
                            fullName: e.target.value,
                          })
                        }
                        className="h-10 rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Phone Number"
                        value={newAddress.phone}
                        onChange={(e) =>
                          setNewAddress({
                            ...newAddress,
                            phone: e.target.value,
                          })
                        }
                        className="h-10 rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>

                    <input
                      type="email"
                      required
                      placeholder="Email"
                      value={newAddress.email}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, email: e.target.value })
                      }
                      className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                    />

                    <input
                      type="text"
                      required
                      placeholder="Street Address"
                      value={newAddress.street}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, street: e.target.value })
                      }
                      className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        placeholder="City"
                        value={newAddress.city}
                        onChange={(e) =>
                          setNewAddress({ ...newAddress, city: e.target.value })
                        }
                        className="h-10 rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        placeholder="State"
                        value={newAddress.state}
                        onChange={(e) =>
                          setNewAddress({
                            ...newAddress,
                            state: e.target.value,
                          })
                        }
                        className="h-10 rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Landmark (optional)"
                        value={newAddress.landmark}
                        onChange={(e) =>
                          setNewAddress({
                            ...newAddress,
                            landmark: e.target.value,
                          })
                        }
                        className="h-10 rounded-xl border border-border bg-surface px-3 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>

                    {addressError && (
                      <p className="text-xs font-medium text-red-600">
                        {addressError}
                      </p>
                    )}

                    <div className="flex items-center gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={createAddressMutation.isPending}
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {createAddressMutation.isPending
                            ? "Saving..."
                            : "Save Address"}
                        </span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setAddingAddress(false);
                          setAddressError(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                )}

                {!addressesLoading &&
                  !addressesError &&
                  addresses &&
                  addresses.length > 0 && (
                    <div className="max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {addresses.map((addr, idx) => (
                        <div
                          key={addr.id ?? idx}
                          className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-background p-4 text-sm"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-text">
                                <Home
                                  className="h-4 w-4 text-primary"
                                  aria-hidden="true"
                                />
                                <span>{addr.fullName}</span>
                              </span>
                              {addr.isDefault && (
                                <Badge variant="accent">Default Address</Badge>
                              )}
                            </div>
                            <p className="mt-2 text-xs text-muted">
                              {addr.street}, {addr.city}
                            </p>
                            <p className="text-xs text-muted">
                              {addr.state}, Nigeria
                            </p>
                            <p className="mt-1 text-xs text-muted">
                              {addr.phone}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              addr.id && deleteAddressMutation.mutate(addr.id)
                            }
                            disabled={deleteAddressMutation.isPending}
                            aria-label={`Delete address for ${addr.fullName}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-soft-pink text-primary hover:bg-accent/40"
                          >
                            <Trash2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}

            {activeSection === "security" && (
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-heading text-base font-bold text-text sm:text-lg">
                    Security Settings
                  </h2>
                </div>

                <ul className="space-y-3 text-xs text-text sm:text-sm">
                  <li className="flex items-center gap-2.5">
                    <Lock className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span>Change Password</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Smartphone
                      className="h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <span>Manage Phone Number</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span>Manage Email</span>
                  </li>
                </ul>
              </div>
            )}

            {activeSection === "notifications" && (
              <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
                  <h2 className="font-heading text-base font-bold text-text sm:text-lg">
                    Notification Preferences
                  </h2>
                </div>

                <ul className="space-y-4 text-xs sm:text-sm">
                  <li className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-text">Order Updates</p>
                      <p className="text-[11px] text-muted">
                        Get notified about your orders
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifications.orderUpdates}
                      aria-label="Toggle order updates"
                      onClick={() => toggleNotification("orderUpdates")}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                        notifications.orderUpdates ? "bg-primary" : "bg-soft-pink"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform",
                          notifications.orderUpdates
                            ? "translate-x-6"
                            : "translate-x-1"
                        )}
                      />
                    </button>
                  </li>

                  <li className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-text">
                        Promotions &amp; Offers
                      </p>
                      <p className="text-[11px] text-muted">
                        Receive exclusive deals
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifications.promotions}
                      aria-label="Toggle promotions and offers"
                      onClick={() => toggleNotification("promotions")}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                        notifications.promotions ? "bg-primary" : "bg-soft-pink"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform",
                          notifications.promotions
                            ? "translate-x-6"
                            : "translate-x-1"
                        )}
                      />
                    </button>
                  </li>

                  <li className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-text">Wishlist Alerts</p>
                      <p className="text-[11px] text-muted">
                        Get notified when items are back in stock
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifications.wishlistAlerts}
                      aria-label="Toggle wishlist alerts"
                      onClick={() => toggleNotification("wishlistAlerts")}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                        notifications.wishlistAlerts
                          ? "bg-primary"
                          : "bg-soft-pink"
                      )}
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform",
                          notifications.wishlistAlerts
                            ? "translate-x-6"
                            : "translate-x-1"
                        )}
                      />
                    </button>
                  </li>
                </ul>
              </div>
            )}

            {activeSection === "delete" && (
              <div className="space-y-4 rounded-2xl border border-red-200 bg-surface p-5 shadow-sm">
                <h2 className="font-heading text-lg font-bold text-red-700">
                  Delete Account
                </h2>
                <p className="text-xs text-muted sm:text-sm">
                  Deleting your account is permanent. Order history and saved
                  addresses will be removed according to store policy. You will
                  be logged out and cannot log in again with the same
                  credentials.
                </p>

                {deleteError && (
                  <p className="text-xs font-medium text-red-600">
                    {deleteError}
                  </p>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmDeleteOpen(true)}
                >
                  Request Account Deletion
                </Button>

                {confirmDeleteOpen && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
                    <div className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-xl">
                      <h3 className="font-heading text-lg font-bold text-text">
                        Confirm account deletion?
                      </h3>
                      <p className="mt-1 text-xs text-muted">
                        This will disable your account and sign you out
                        immediately.
                      </p>

                      <div className="mt-4 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOpen(false)}
                          disabled={deleting}
                          className="rounded-full border border-border px-4 py-2 text-xs font-medium text-text hover:bg-soft-pink"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmDelete}
                          disabled={deleting}
                          className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {deleting ? "Deleting..." : "Yes, delete my account"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </AppShell>
  );
}