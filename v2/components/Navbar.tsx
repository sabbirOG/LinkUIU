"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Bell, ShieldCheck, Menu, X, Search, User, Briefcase, Calendar, ArrowRight, History, Command, LogOut } from "lucide-react";
import SearchDialog from "@/components/SearchDialog";
import { usePathname } from "next/navigation";
import { useGlobalStore } from "@/lib/store";

const navLinks = [
  { name: "Activity Feed", href: "/dashboard" },
  { name: "Jobs", href: "/dashboard/jobs" },
  { name: "Connect", href: "/dashboard/connections" },
  { name: "Directory", href: "/dashboard/directory" },
  { name: "Messages", href: "/dashboard/messages" },
  { name: "Notifications", href: "/dashboard/notifications" },
  { name: "Events", href: "/dashboard/events" },
  { name: "Profile", href: "/dashboard/profile/self" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { currentUser, isAdmin, signOut } = useGlobalStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (pathname !== "/") {
        setIsScrolled(true);
      } else {
        setIsScrolled(window.scrollY > 20);
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  // Command-K Shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <>
      <header 
        className={cn(
          "fixed top-0 left-0 right-0 z-[100] transition-all duration-300",
          isScrolled 
            ? "bg-white/95 backdrop-blur-md border-b border-slate-200/60 py-3 shadow-sm" 
            : "bg-transparent py-5"
        )}
      >
        <div className="page-width h-full flex items-center justify-between gap-4">
          
          {/* Left Side: Logo Duo */}
          <div className="flex items-center gap-6 lg:gap-2 xl:gap-6 shrink-0">
            <Link href="/" className="flex items-center gap-3 lg:gap-2 xl:gap-4 shrink-0 hover:opacity-90 transition-opacity">
              <img 
                src="/assets/images/uiu_logo_tight.webp" 
                alt="UIU" 
                className={cn(
                  "h-8 sm:h-10 lg:h-7 xl:h-10 w-auto max-w-none transition-all duration-300",
                  !isScrolled && "brightness-0 invert"
                )} 
              />
              <div className={cn("w-px h-6 transition-colors duration-300", isScrolled ? "bg-slate-200" : "bg-white/20")}></div>
              <img 
                src="/assets/images/linkuiu_logo_tight.webp" 
                alt="LinkedUIU" 
                className={cn(
                  "h-8 sm:h-10 lg:h-7 xl:h-10 w-auto max-w-none transition-all duration-300",
                  !isScrolled && "brightness-0 invert"
                )} 
              />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1 lg:gap-0 xl:gap-1 ml-4 lg:ml-1 xl:ml-4 text-sm">
              {navLinks.slice(1, 8).map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link 
                    key={link.name} 
                    href={link.href} 
                    className={cn(
                      "px-2 2xl:px-4 py-2 font-black transition-all text-[10px] uppercase tracking-wide xl:tracking-widest 2xl:tracking-[0.2em] whitespace-nowrap",
                      isActive 
                        ? (isScrolled ? "text-[#f97316]" : "text-[#f97316]")
                        : (isScrolled ? "text-slate-400 hover:text-slate-900" : "text-white/70 hover:text-white")
                    )}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Side: Search & Profile */}
          <div className="flex items-center gap-4 lg:gap-2 2xl:gap-4 shrink-0">
            
            {/* Professional Search Trigger */}
            <button 
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className={cn(
                "flex items-center gap-3 h-10 px-3 md:px-4 border rounded-xl transition-all duration-300 group",
                isScrolled 
                  ? "bg-slate-50 border-slate-200 text-slate-500 hover:border-slate-300" 
                  : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:border-white/20"
              )}
            >
              <Search size={14} className="group-hover:scale-110 transition-transform text-[#f97316]" />
              <span className="text-[10px] font-black uppercase tracking-widest 2xl:inline hidden whitespace-nowrap">Search</span>
              <div className={cn(
                "h-5 px-1.5 rounded hidden md:flex items-center justify-center text-[10px] font-black border",
                isScrolled ? "bg-white border-slate-200 text-slate-300" : "bg-black/20 border-white/10 text-white/20"
              )}>
                Ctrl K
              </div>
            </button>

            <Link 
              href="/dashboard"
              className={cn(
                "hidden sm:flex whitespace-nowrap px-6 lg:px-4 2xl:px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all active:scale-95 shadow-xl",
                isScrolled 
                  ? "bg-slate-900 text-white hover:bg-black" 
                  : "bg-[#f97316] text-white hover:shadow-orange-500/20"
              )}
            >
              Open Feed
            </Link>

            {isAdmin && (
              <Link
                href="/dashboard/admin"
                aria-label="Control Center"
                title="Control Center"
                className={cn(
                  "hidden lg:flex h-10 w-10 items-center justify-center rounded-xl transition-all border shrink-0 hover:text-[#f97316]",
                  isScrolled ? "bg-white text-slate-400 border-slate-200" : "bg-white/10 text-white border-white/20"
                )}
              >
                <ShieldCheck size={16} strokeWidth={3} />
              </Link>
            )}
            {currentUser && (
              <button
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
                className={cn(
                  "hidden lg:flex h-10 w-10 items-center justify-center rounded-xl transition-all border shrink-0 hover:text-red-500",
                  isScrolled ? "bg-white text-slate-400 border-slate-200" : "bg-white/10 text-white border-white/20"
                )}
              >
                <LogOut size={16} strokeWidth={3} />
              </button>
            )}

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
              className={cn(
                "lg:hidden h-10 w-10 flex items-center justify-center rounded-xl transition-all border shrink-0",
                isScrolled 
                  ? "bg-white text-slate-900 border-slate-200 shadow-sm" 
                  : "bg-white/10 text-white border-white/20",
                mobileMenuOpen && "bg-[#f97316] text-white border-transparent"
              )}
            >
              {mobileMenuOpen ? <X size={18} strokeWidth={3} /> : <Menu size={18} strokeWidth={3} />}
            </button>
          </div>
        </div>

      </header>

      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}

      {/* Mobile Menu Overlay - Moved outside header for proper isolation */}
      {mobileMenuOpen && (
        <div data-overlay="small" className="lg:hidden fixed inset-0 z-[9999] bg-white shadow-[0_100px_0_100px_#fff] flex flex-col overflow-y-auto animate-in fade-in duration-300">
          {/* Header inside Menu */}
          <div className="flex items-center justify-between p-5 border-b border-slate-100 shrink-0 sticky top-0 z-10 bg-white">
             <div className="flex items-center gap-3">
               <img src="/assets/images/uiu_logo_tight.webp" alt="UIU" className="h-9 w-auto" />
               <div className="w-px h-7 bg-slate-200"></div>
               <img src="/assets/images/linkuiu_logo_tight.webp" alt="LinkedUIU" className="h-9 w-auto" />
             </div>
             <button 
               onClick={() => setMobileMenuOpen(false)}
               aria-label="Close menu" 
               className="h-10 w-10 bg-slate-900 text-white rounded-xl flex items-center justify-center shadow-lg active:scale-90 transition-all"
             >
                <X size={20} strokeWidth={3} />
             </button>
          </div>
          
          {/* Links Section */}
          <div className="flex-1 px-8 py-6 bg-white">
            <div className="space-y-1">
              {[
                { name: "Activity Feed", href: "/dashboard", icon: <Command size={18} /> },
                { name: "Jobs", href: "/dashboard/jobs", icon: <Briefcase size={18} /> },
                { name: "Connections", href: "/dashboard/connections", icon: <User size={18} /> },
                { name: "Alumni Directory", href: "/dashboard/directory", icon: <Search size={18} /> },
                { name: "Messages", href: "/dashboard/messages", icon: <History size={18} /> },
                { name: "Notifications", href: "/dashboard/notifications", icon: <Bell size={18} /> },
                { name: "Events", href: "/dashboard/events", icon: <Calendar size={18} /> },
                ...(isAdmin ? [{ name: "Control Center", href: "/dashboard/admin", icon: <ShieldCheck size={18} /> }] : []),
              ].map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link 
                    key={link.name} 
                    href={link.href} 
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-6 py-3 transition-all duration-300",
                      isActive ? "text-[#f97316]" : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    <div className="shrink-0">{link.icon}</div>
                    <span className={cn(
                      "text-lg tracking-tight font-medium",
                      isActive ? "text-slate-900" : ""
                    )}>
                      {link.name}
                    </span>
                    {isActive && (
                      <div className="h-1 w-1 bg-[#f97316] rounded-full" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
          
          {/* Footer Section */}
          <div className="px-8 py-5 border-t border-slate-100 bg-white space-y-3">
            <Link 
              href="/dashboard/profile/self"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between w-full p-5 rounded-2xl border border-slate-100 hover:border-[#f97316]/30 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-slate-900 flex items-center justify-center text-white">
                  <User size={16} />
                </div>
                <span className="text-sm font-bold text-slate-900">My Profile</span>
              </div>
              <ArrowRight size={16} className="text-slate-200 group-hover:text-[#f97316] group-hover:translate-x-1 transition-all" />
            </Link>

            {currentUser && (
            <button 
              onClick={async () => {
                setMobileMenuOpen(false);
                await signOut();
              }}
              className="flex items-center justify-center gap-3 w-full py-4 text-[10px] font-black uppercase tracking-[0.2em] text-red-500 hover:bg-red-50 rounded-xl transition-all border border-transparent hover:border-red-100"
            >
              <LogOut size={14} strokeWidth={3} /> Sign Out
            </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
