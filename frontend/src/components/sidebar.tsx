"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  FolderPlus,
  Home,
  Layers,
  LogOut,
  Rocket,
  Settings,
  Sparkles,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/dashboard/new", label: "New Project", icon: FolderPlus, badge: "AI" },
  { href: "/dashboard/workflow", label: "AI Workflow", icon: Workflow, badge: null },
  { href: "/dashboard/projects", label: "Projects", icon: Layers, badge: null },
  { href: "/dashboard/settings", label: "Settings", icon: Settings, badge: null },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-[260px] bg-[#0a0a0f]/80 backdrop-blur-2xl border-r border-white/[0.06] flex flex-col z-40">
      {/* Logo */}
      <div className="h-[72px] flex items-center gap-3 px-6 border-b border-white/[0.06]">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 via-pink-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
          <Rocket className="w-4.5 h-4.5 text-white" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-[15px] leading-tight tracking-tight">Yantrika AI</span>
          <span className="text-[10px] text-muted-foreground/60 font-medium tracking-wider uppercase">Workspace</span>
        </div>
      </div>

      {/* Nav Section */}
      <div className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="px-3 mb-3 text-[10px] font-semibold tracking-widest uppercase text-muted-foreground/40">
          Navigation
        </p>
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                  active
                    ? "bg-white/[0.08] text-white shadow-sm"
                    : "text-muted-foreground hover:text-white hover:bg-white/[0.04]"
                )}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full bg-gradient-to-b from-purple-400 to-cyan-400"
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <div className={cn(
                  "w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200",
                  active
                    ? "bg-gradient-to-br from-purple-500/20 to-cyan-500/20 shadow-inner"
                    : "bg-white/[0.04] group-hover:bg-white/[0.08]"
                )}>
                  <item.icon className={cn("w-4 h-4", active ? "text-purple-300" : "")} />
                </div>
                {item.label}
                {item.badge && (
                  <span className="ml-auto text-[9px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-md bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-300 border border-purple-500/20">
                    {item.badge}
                  </span>
                )}
              </motion.div>
            </Link>
          );
        })}
      </div>

      {/* Bottom section */}
      <div className="border-t border-white/[0.06] p-3 space-y-2">
        {/* Status indicator */}
        <div className="flex items-center gap-2 px-3 py-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
          <span className="text-[11px] text-muted-foreground/60">All systems online</span>
        </div>
        <Separator className="bg-white/[0.06]" />
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-red-400 hover:bg-red-500/5 transition-all duration-200 w-full group"
        >
          <div className="w-8 h-8 rounded-lg bg-white/[0.04] group-hover:bg-red-500/10 flex items-center justify-center transition-all duration-200">
            <LogOut className="w-4 h-4" />
          </div>
          Sign Out
        </button>
      </div>
    </aside>
  );
}
