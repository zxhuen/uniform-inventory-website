"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDashboardProfile } from "./dashboard-profile-provider";

const navigationItems = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "Inventory", href: "/inventory", icon: "inventory" },
  { label: "Products", href: "/products", icon: "products" },
  { label: "Categories", href: "/categories", icon: "inventory" },
  { label: "Courses", href: "/courses", icon: "courses" },
  { label: "Sizes", href: "/sizes", icon: "sizes" },
  { label: "Stock Orders", href: "/stock-orders", icon: "orders" },
  { label: "Sales / Releases", href: "/sales", icon: "sales" },
  { label: "Settings", href: "/settings", icon: "settings" },
] as const;

type IconName = (typeof navigationItems)[number]["icon"];

function NavigationIcon({ name }: { name: IconName }) {
  const paths: Record<IconName, React.ReactNode> = {
    dashboard: (
      <>
        <rect x="3.75" y="3.75" width="6.25" height="6.25" rx="1" />
        <rect x="14" y="3.75" width="6.25" height="6.25" rx="1" />
        <rect x="3.75" y="14" width="6.25" height="6.25" rx="1" />
        <rect x="14" y="14" width="6.25" height="6.25" rx="1" />
      </>
    ),
    inventory: (
      <>
        <path d="m12 3 8.25 4.5v9L12 21l-8.25-4.5v-9L12 3Z" />
        <path d="m3.75 7.5 8.25 4.5 8.25-4.5M12 12v9m-4.1-15.8 8.2 4.5" />
      </>
    ),
    products: (
      <>
        <path d="M20.2 13.2 13 20.4a1.8 1.8 0 0 1-2.55 0L3.6 13.55a1.8 1.8 0 0 1 0-2.55l7.2-7.2H18a2 2 0 0 1 2 2v7.4Z" />
        <circle cx="15.5" cy="8.5" r="1" />
      </>
    ),
    courses: (
      <>
        <path d="M4.5 5.25h15v13.5h-15z" />
        <path d="M8 9h8m-8 3h8m-8 3h5" />
      </>
    ),
    sizes: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
        <path d="M8 5v4m4 1v4m4 1v4" />
      </>
    ),
    orders: (
      <>
        <path d="M7 7h13l-3-3m3 3-3 3M17 17H4l3 3m-3-3 3-3" />
      </>
    ),
    sales: (
      <>
        <path d="M6 3.75h9l3 3v13.5H6z" />
        <path d="M14.75 3.75v3.5h3.5M9 12h6m-6 3.5h6" />
      </>
    ),
    settings: (
      <>
        <path d="M12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Z" />
        <path d="m19.4 15 .1.1 1.3 1-1.5 2.6-1.6-.6a8 8 0 0 1-1.8 1l-.3 1.7h-3l-.3-1.7a8 8 0 0 1-1.8-1l-1.6.6-1.5-2.6 1.3-1a7 7 0 0 1 0-2l-1.3-1 1.5-2.6 1.6.6a8 8 0 0 1 1.8-1l.3-1.7h3l.3 1.7a8 8 0 0 1 1.8 1l1.6-.6 1.5 2.6-1.3 1a7 7 0 0 1-.1 2Z" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[18px] shrink-0"
    >
      {paths[name]}
    </svg>
  );
}

function SidebarNavigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main navigation" className="space-y-1">
      {navigationItems.map((item) => {
        const isActive = item.href === "/dashboard";

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            onClick={onNavigate}
            className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F] ${
              isActive
                ? "bg-[#F5F5F7] font-medium text-[#1D1D1F]"
                : "text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F]"
            }`}
          >
            <NavigationIcon name={item.icon} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <p className="text-sm font-medium tracking-[-0.01em] text-[#1D1D1F]">
      Uniform Inventory
    </p>
  );
}

export default function DashboardPage() {
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const router = useRouter();
  const { display_name: displayName, avatar_url: avatarUrl } =
    useDashboardProfile();

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError("");

    try {
      const response = await fetch("/auth/logout", { method: "POST" });

      if (!response.ok) {
        setLogoutError("We couldn’t log you out. Please try again.");
        setIsLoggingOut(false);
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError("We couldn’t log you out. Please try again.");
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-white">
      <aside className="hidden w-60 shrink-0 border-r border-[#E8E8ED] px-4 py-6 md:flex md:flex-col">
        <div className="mb-9 px-3">
          <Brand />
        </div>
        <SidebarNavigation />
      </aside>

      {mobileNavigationOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            tabIndex={-1}
            onClick={() => setMobileNavigationOpen(false)}
            className="absolute inset-0 size-full cursor-default bg-black/20"
          />
          <aside
            aria-label="Mobile sidebar"
            className="relative flex h-full w-[min(80vw,280px)] flex-col border-r border-[#E8E8ED] bg-white px-4 py-6"
          >
            <div className="mb-9 flex items-center justify-between px-3">
              <Brand />
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileNavigationOpen(false)}
                className="rounded-md p-1.5 text-[#6E6E73] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  className="size-5"
                >
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <SidebarNavigation
              onNavigate={() => setMobileNavigationOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E8E8ED] px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              aria-expanded={mobileNavigationOpen}
              onClick={() => setMobileNavigationOpen(true)}
              className="rounded-md p-2 text-[#6E6E73] transition-colors duration-150 hover:bg-[#F5F5F7] hover:text-[#1D1D1F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F] md:hidden"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                className="size-5"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
            <p className="truncate text-[13px] text-[#86868B]">
              Workspace <span className="px-1.5 text-[#D2D2D7]">/</span>
              <span className="font-medium text-[#1D1D1F]">Dashboard</span>
            </p>
          </div>

          <div className="relative ml-4 flex shrink-0 items-center gap-2.5">
            <span className="max-w-36 truncate text-[13px] text-[#6E6E73] sm:max-w-52">
              {displayName}
            </span>
            <button
              type="button"
              aria-label="Open account menu"
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              onClick={() => setAccountMenuOpen((open) => !open)}
              className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E8E8ED] bg-[#F5F5F7] text-[#6E6E73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F]"
            >
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt=""
                  width={32}
                  height={32}
                  unoptimized
                  className="size-full object-cover"
                />
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  className="size-[17px]"
                >
                  <circle cx="12" cy="8" r="3" />
                  <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
                </svg>
              )}
            </button>

            {accountMenuOpen && (
              <div
                role="menu"
                aria-label="Account options"
                className="absolute right-0 top-full z-20 mt-2 w-40 rounded-lg border border-[#E8E8ED] bg-white p-1.5 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setLogoutError("");
                    setLogoutDialogOpen(true);
                  }}
                  className="w-full rounded-md px-3 py-2 text-left text-[13px] text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1D1D1F]"
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </header>

        {logoutDialogOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-6"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !isLoggingOut) {
                setLogoutDialogOpen(false);
              }
            }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="logout-dialog-title"
              aria-describedby="logout-dialog-description"
              className="w-full max-w-sm rounded-xl border border-[#E8E8ED] bg-white p-6 shadow-xl"
            >
              <h2
                id="logout-dialog-title"
                className="text-base font-medium text-[#1D1D1F]"
              >
                Log out?
              </h2>
              <p
                id="logout-dialog-description"
                className="mt-2 text-sm leading-6 text-[#6E6E73]"
              >
                Are you sure you want to log out of your account?
              </p>
              {logoutError && (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  {logoutError}
                </p>
              )}
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  autoFocus
                  disabled={isLoggingOut}
                  onClick={() => setLogoutDialogOpen(false)}
                  className="h-9 rounded-lg border border-[#D2D2D7] px-3 text-[13px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F] disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isLoggingOut}
                  onClick={handleLogout}
                  className="h-9 rounded-lg bg-[#1D1D1F] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#3A3A3C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D1D1F] disabled:cursor-wait disabled:opacity-60"
                >
                  {isLoggingOut ? "Logging out…" : "Log out"}
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 px-6 py-10 sm:px-8 sm:py-12">
          <div>
            <h1 className="text-[26px] font-medium leading-tight tracking-[-0.03em] text-[#1D1D1F]">
              Dashboard
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#86868B]">
              Welcome to your inventory management system.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
