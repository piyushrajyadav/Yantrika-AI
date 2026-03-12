"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Command,
  Search,
  Sparkles,
  User,
} from "lucide-react";

export function TopNav() {
  const [userName, setUserName] = useState("Developer");
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const user = JSON.parse(stored);
        if (user.name) setUserName(user.name);
      } catch {
        /* ignore */
      }
    }
  }, []);

  return (
    <header className="sticky top-0 z-30 h-[72px] border-b border-white/[0.06] bg-[#0a0a0f]/60 backdrop-blur-2xl">
      <div className="h-full flex items-center justify-between px-8">
        {/* Left: Welcome */}
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[13px] text-muted-foreground/60">Welcome back</p>
            <h2 className="text-sm font-semibold leading-tight">{userName}</h2>
          </div>
        </div>

        {/* Center: Search */}
        <motion.div
          className="flex-1 max-w-md mx-8"
          animate={{ scale: searchFocused ? 1.02 : 1 }}
          transition={{ duration: 0.2 }}
        >
          <div className={`relative group transition-all duration-300 ${searchFocused ? "ring-1 ring-purple-500/30" : ""} rounded-xl`}>
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
            <input
              type="text"
              placeholder="Search projects, workflows..."
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              className="w-full h-10 pl-10 pr-16 rounded-xl bg-white/[0.04] border border-white/[0.06] text-sm placeholder:text-muted-foreground/30 focus:outline-none focus:bg-white/[0.06] focus:border-white/[0.1] transition-all duration-300"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[10px] text-muted-foreground/30 font-mono">
              <Command className="w-3 h-3" />K
            </div>
          </div>
        </motion.div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <button className="relative w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center hover:bg-white/[0.08] transition-all duration-200 group">
            <Sparkles className="w-4 h-4 text-muted-foreground/50 group-hover:text-purple-400 transition-colors" />
          </button>
          <button className="relative w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center hover:bg-white/[0.08] transition-all duration-200 group">
            <Bell className="w-4 h-4 text-muted-foreground/50 group-hover:text-white transition-colors" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-purple-500 shadow-sm shadow-purple-500/50" />
          </button>
          <div className="ml-2 w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-white/[0.1] flex items-center justify-center">
            <User className="w-4 h-4 text-purple-300" />
          </div>
        </div>
      </div>
    </header>
  );
}
