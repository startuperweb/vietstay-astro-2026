import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeTab?: string;
  title?: string;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, activeTab, title = "Account Settings" }) => {
  const { user, profile, loading, signOut } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    window.location.href = '/';
  };

  const navItems = [
    { id: 'portfolio', label: 'Portfolio', icon: 'domain', href: '/' },
    { id: 'insights', label: 'Market Insights', icon: 'trending_up', href: '#' },
    { id: 'concierge', label: 'Concierge', icon: 'room_service', href: '#' },
    { id: 'collections', label: 'Collections', icon: 'auto_awesome_motion', href: '#' },
    { id: 'dashboard', label: 'Settings', icon: 'settings', href: '/dashboard' },
  ];

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-x-hidden">
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed top-0 left-0 h-full z-[60] transition-all duration-500 ease-in-out border-r border-border/10 bg-card shadow-2xl",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        <div className="flex flex-col h-full relative">
          {/* Sidebar Header with Brand */}
          <div className={cn(
            "p-6 mb-8 flex items-center transition-all duration-300",
            isCollapsed ? "justify-center" : "justify-start gap-3"
          )}>
            <a href="/" className="flex items-center gap-3 group">
              <div className="w-8 h-8 flex items-center justify-center shrink-0">
                <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M25 22 L50 78 L75 22" stroke="#D4AF37" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M37 22 L50 50 L63 22" stroke="#D4AF37" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <span className={cn(
                "font-serif font-bold text-lg tracking-wider text-foreground whitespace-nowrap overflow-hidden transition-all duration-500",
                isCollapsed ? "w-0 opacity-0 px-0" : "w-auto opacity-100"
              )}>
                VietStay
              </span>
            </a>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 px-4 space-y-2">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className={cn(
                  "flex items-center gap-4 px-4 py-5 rounded-sm transition-all duration-300 group hover:bg-secondary/30",
                  activeTab === item.id ? "bg-secondary shadow-md" : ""
                )}
                title={isCollapsed ? item.label : ""}
              >
                <span className={cn(
                  "material-symbols-outlined text-2xl transition-all duration-500 shrink-0",
                  activeTab === item.id ? "text-primary scale-110 font-bold" : "text-primary font-bold opacity-80 group-hover:opacity-100"
                )}>
                  {item.icon}
                </span>
                <span className={cn(
                  "text-[10px] font-label uppercase tracking-[0.25rem] whitespace-nowrap overflow-hidden transition-all duration-500",
                  activeTab === item.id ? "text-concierge-label font-black" : "text-concierge-nav font-extrabold",
                  isCollapsed ? "w-0 opacity-0 pointer-events-none" : "w-auto opacity-100 delay-150"
                )}>
                  {item.label}
                </span>
              </a>
            ))}
          </nav>

        <div className="pt-6 border-t border-border/15 space-y-2">
                <button 
                  onClick={() => setIsCollapsed(!isCollapsed)}
                  className="w-full flex items-center gap-4 px-4 py-6 hover:bg-secondary/20 transition-all group border-t border-border/15"
                >
                  <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-transform font-bold shrink-0">
                    {isCollapsed ? 'chevron_right' : 'chevron_left'}
                  </span>
                  <span className={cn(
                    "text-[10px] font-label uppercase tracking-widest text-concierge-nav font-black whitespace-nowrap overflow-hidden transition-all duration-500",
                    isCollapsed ? "w-0 opacity-0 px-0" : "w-auto opacity-100 delay-150"
                  )}>
                    Collapse Menu
                  </span>
                </button>
                
                <button className="w-full flex items-center gap-4 px-4 py-6 hover:bg-secondary/20 transition-all group border-t border-border/15">
                  <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-transform font-bold shrink-0">support_agent</span>
                  <span className={cn(
                    "text-[10px] font-label uppercase tracking-widest text-concierge-nav font-black whitespace-nowrap overflow-hidden transition-all duration-500",
                    isCollapsed ? "w-0 opacity-0 px-0" : "w-auto opacity-100 delay-150"
                  )}>
                    Support
                  </span>
                </button>
                
                <button 
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-4 px-4 py-6 hover:bg-destructive/10 text-destructive transition-all border-t border-border/15 group"
                >
                  <span className="material-symbols-outlined group-hover:scale-110 transition-transform font-bold shrink-0">logout</span>
                  <span className={cn(
                    "text-[10px] font-label uppercase tracking-widest font-black whitespace-nowrap overflow-hidden transition-all duration-500",
                    isCollapsed ? "w-0 opacity-0 px-0" : "w-auto opacity-100 delay-150"
                  )}>
                    Sign Out
                  </span>
                </button>
        </div>
      </div>
    </aside>

      <main 
        className={cn(
          "flex-1 transition-all duration-500 min-h-screen",
          isCollapsed ? "pl-24" : "pl-80"
        )}
      >
          <div className="max-w-7xl mx-auto px-10 py-16">
            <header className="mb-20 animate-fade-in">
              <h1 className="font-headline text-5xl mb-4 tracking-tight text-concierge-heading">{title}</h1>
              <div className="h-1 w-20 bg-primary mb-6 shadow-glow"></div>
              <p className="font-body text-concierge-nav max-w-2xl leading-relaxed text-lg">
                Curating your luxury experience in Danang and Hoi An. Manage your portfolio and residency inquiries with absolute precision.
              </p>
            </header>
          
          {children}

          {/* Signature Footer Ornament */}
          <footer className="mt-20 border-t border-border/10 p-10 text-center">
            <p className="font-headline italic text-primary/90 text-sm tracking-widest uppercase font-bold">Timeless Living in the Heart of Indochina</p>
            <p className="text-[9px] font-label uppercase tracking-[0.2rem] text-foreground/60 mt-4 font-extrabold">
              © {new Date().getFullYear()} VietStay Digital Concierge. All Rights Reserved.
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
