import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Bookmark,
  Compass,
  Feather,
  Home,
  LogIn,
  LogOut,
  Moon,
  Sun,
  User as UserIcon,
  Zap,
} from "lucide-react";
import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { apiRequest } from "../../lib/api";
import { PostComposer } from "../post/PostComposer";
import { Avatar } from "../ui/Avatar";
import { ModalDialog } from "../ui/ModalDialog";
import { RightRail } from "./RightRail";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [composeOpen, setComposeOpen] = useState(false);

  const { data: notifMeta } = useQuery({
    queryKey: ["notifications-unread", user?._id],
    queryFn: () =>
      apiRequest<{ unreadCount: number }>("/api/notifications?limit=1"),
    enabled: Boolean(user),
    refetchInterval: 30_000,
  });

  const unreadCount =
    notifMeta?.unreadCount ?? user?.unreadNotificationsCount ?? 0;

  const navItems = [
    { to: "/", label: "Home", icon: Home, end: true },
    { to: "/explore", label: "Explore", icon: Compass },
    ...(user
      ? [
          {
            to: "/notifications",
            label: "Notifications",
            icon: Bell,
            badge: unreadCount,
          },
          { to: "/bookmarks", label: "Bookmarks", icon: Bookmark },
          { to: `/u/${user.handle}`, label: "Profile", icon: UserIcon },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto flex max-w-7xl justify-center px-0 sm:px-4">
        {/* Desktop & Tablet Left Sidebar */}
        <header className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col justify-between py-4 pr-2 md:flex lg:w-64 lg:pr-6">
          <div className="space-y-5">
            <Link
              to="/"
              className="flex items-center gap-2.5 px-3 py-2 text-xl font-extrabold tracking-tight"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                <Zap className="h-5 w-5 fill-current" />
              </span>
              <span className="hidden lg:inline">Chit Chat</span>
            </Link>

            <nav aria-label="Main navigation" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-[15px] transition ${
                        isActive
                          ? "bg-zinc-900 font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950"
                          : "font-medium text-zinc-700 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-zinc-900"
                      }`
                    }
                  >
                    <div className="relative">
                      <Icon className="h-5 w-5" />
                      {item.badge && item.badge > 0 ? (
                        <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      ) : null}
                    </div>
                    <span className="hidden lg:inline">{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {user ? (
              <button
                type="button"
                onClick={() => setComposeOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                <Feather className="h-4 w-4" />
                <span className="hidden lg:inline">New Post</span>
              </button>
            ) : (
              <Link
                to="/login"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                <LogIn className="h-4 w-4" />
                <span className="hidden lg:inline">Sign in</span>
              </Link>
            )}
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-900"
            >
              {theme === "dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
              <span className="hidden lg:inline">
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </span>
            </button>

            {user && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900/70">
                <Link
                  to={`/u/${user.handle}`}
                  className="flex min-w-0 items-center gap-2.5"
                >
                  <Avatar src={user.avatarUrl} name={user.name} size="sm" />
                  <div className="hidden min-w-0 lg:block">
                    <p className="truncate text-xs font-semibold">
                      {user.name}
                    </p>
                    <p className="truncate text-[11px] text-zinc-500">
                      @{user.handle}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="hidden rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 lg:inline-flex dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Center Main Column */}
        <main className="min-h-dvh w-full max-w-2xl border-x border-zinc-200 bg-white pb-20 dark:border-zinc-800 dark:bg-zinc-950 md:pb-6">
          {children}
        </main>

        {/* Right Discovery Rail */}
        <RightRail />
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-zinc-200 bg-white/90 px-2 py-2 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90 md:hidden"
      >
        <NavLink
          to="/"
          end
          aria-label="Home"
          className={({ isActive }) =>
            `rounded-xl p-2.5 ${isActive ? "text-brand-600 dark:text-indigo-400" : "text-zinc-500"}`
          }
        >
          <Home className="h-5 w-5" />
        </NavLink>
        <NavLink
          to="/explore"
          aria-label="Explore"
          className={({ isActive }) =>
            `rounded-xl p-2.5 ${isActive ? "text-brand-600 dark:text-indigo-400" : "text-zinc-500"}`
          }
        >
          <Compass className="h-5 w-5" />
        </NavLink>
        {user ? (
          <>
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              aria-label="New post"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white shadow"
            >
              <Feather className="h-4 w-4" />
            </button>
            <NavLink
              to="/notifications"
              aria-label="Notifications"
              className={({ isActive }) =>
                `relative rounded-xl p-2.5 ${isActive ? "text-brand-600 dark:text-indigo-400" : "text-zinc-500"}`
              }
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-600" />
              ) : null}
            </NavLink>
            <NavLink
              to={`/u/${user.handle}`}
              aria-label="Profile"
              className={({ isActive }) =>
                `rounded-xl p-2.5 ${isActive ? "text-brand-600 dark:text-indigo-400" : "text-zinc-500"}`
              }
            >
              <UserIcon className="h-5 w-5" />
            </NavLink>
          </>
        ) : (
          <NavLink
            to="/login"
            aria-label="Sign in"
            className="rounded-full bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white"
          >
            Sign in
          </NavLink>
        )}
      </nav>

      <ModalDialog
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Create a post"
        maxWidthClass="max-w-xl"
      >
        <PostComposer
          compact
          autoFocus
          onSuccess={() => setComposeOpen(false)}
        />
      </ModalDialog>
    </div>
  );
}
