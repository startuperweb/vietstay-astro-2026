import React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { User, LogOut, Settings, Phone, MessageCircle, CreditCard } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from 'next-themes';
import { AppProvider } from '@/components/SharedProvider';
import { NotificationBell } from './NotificationBell';

interface HeaderProps {
  isHomePage?: boolean;
}

const HeaderContent: React.FC<HeaderProps> = ({ isHomePage = false }) => {
  const { theme } = useTheme();
  const { user, profile, isAdmin, signOut } = useAuth();

  const navigate = (path: string) => {
    window.location.href = path;
  };

  const [isScrolled, setIsScrolled] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [isDashboard, setIsDashboard] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setIsDashboard(window.location.pathname.startsWith('/dashboard') || window.location.pathname.startsWith('/admin'));
    
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b border-transparent ${(isScrolled || !isHomePage)
        ? 'bg-background/90 backdrop-blur-md border-[#C5A065]/20 shadow-lg py-1 md:py-2'
        : 'bg-transparent py-2 md:py-4'
        }`}
    >
      <div className="container mx-auto px-4 flex items-center justify-between">
        {!isDashboard ? (
          <a href="/" className="flex items-center space-x-1 sm:space-x-2 group">
            <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center">
              {/* Simple Logo Icon - V Shape or similar */}
              <svg width="32" height="32" viewBox="0 0 100 100" className="sm:w-10 sm:h-10 transition-all" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Outer V */}
                <path d="M25 22 L50 78 L75 22"
                  stroke={mounted && theme === 'dark' ? "#D4AF37" : (isScrolled || !isHomePage ? "hsl(38 45% 35%)" : "#D4AF37")}
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round" />

                {/* Inner V */}
                <path d="M37 22 L50 50 L63 22"
                  stroke={mounted && theme === 'dark' ? "#D4AF37" : (isScrolled || !isHomePage ? "hsl(38 45% 35%)" : "#D4AF37")}
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round" />
              </svg>
            </div>
            <span className={`text-xl sm:text-2xl font-serif font-bold tracking-wide transition-colors ${(isScrolled || !isHomePage) ? 'text-foreground' : 'text-white'}`}>
              VietStay
            </span>
          </a>
        ) : (
          <div className="w-10" /> // Spacer for dashboard
        )}

        <div className="hidden lg:flex items-center space-x-6 absolute left-1/2 -translate-x-1/2">
          <a
            href="/contact"
            className={`flex items-center gap-2 transition-colors hover:text-[#D4AF37] ${(isScrolled || !isHomePage) ? 'text-foreground' : 'text-white'}`}
          >
            <span className="font-label uppercase tracking-widest text-[10px] font-bold">Inquiry</span>
          </a>
          <div className={`h-6 w-[1px] ${(isScrolled || !isHomePage) ? 'bg-border' : 'bg-white/20'}`}></div>
          <a
            href="https://wa.me/84777803109"
            target="_blank"
            rel="noopener noreferrer"
            className={`flex items-center gap-2 transition-colors hover:text-[#D4AF37] ${(isScrolled || !isHomePage) ? 'text-foreground' : 'text-white'}`}
          >
            <div className="w-8 h-8 rounded-full border border-green-500/50 flex items-center justify-center bg-green-500/10 text-green-500">
              <MessageCircle className="w-4 h-4" />
            </div>
            <span className="font-medium">WhatsApp</span>
          </a>
          <div className={`h-6 w-[1px] ${(isScrolled || !isHomePage) ? 'bg-border' : 'bg-white/20'}`}></div>
          <a
            href="tel:+84777803109"
            className={`flex items-center gap-2 transition-colors hover:text-[#D4AF37] ${(isScrolled || !isHomePage) ? 'text-foreground' : 'text-white'}`}
          >
            <div className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${(isScrolled || !isHomePage) ? 'border-primary/20 bg-primary/5' : 'border-white/30 bg-white/5'}`}>
              <Phone className="w-4 h-4" />
            </div>
            <span className="font-medium">+84 777 803 109</span>
          </a>
        </div>

        <div className="flex items-center space-x-4">
          {!mounted ? (
            <div className="w-8 h-8 sm:w-10 sm:h-10"></div>
          ) : user ? (
            <div className="flex items-center space-x-3">
              <ThemeToggle isTransparentHeader={!isScrolled && isHomePage} />
              <NotificationBell
                className={cn(
                  "relative h-10 w-10 rounded-full p-0 flex items-center justify-center border transition-all hover:scale-110",
                  (!isScrolled && isHomePage)
                    ? "border-[#D4AF37]/50 bg-black/20 text-[#D4AF37] hover:bg-black/40 hover:text-[#D4AF37]"
                    : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
                )}
              />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className={cn(
                      "relative h-10 w-10 rounded-full p-0 flex items-center justify-center border transition-all hover:scale-110",
                      (!isScrolled && isHomePage)
                        ? "border-[#D4AF37]/50 bg-black/20 text-[#D4AF37] hover:bg-black/40 hover:text-[#D4AF37]"
                        : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
                    )}
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={profile?.avatar_url || ''} alt={profile?.full_name || ''} />
                      <AvatarFallback className={cn((isScrolled || !isHomePage) ? "bg-muted text-primary" : "bg-black/40 text-[#D4AF37]")}>
                        {profile?.full_name?.charAt(0) || user.email?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 bg-card border-[#C5A065]/20 text-card-foreground" align="end" forceMount>
                  <DropdownMenuItem className="flex flex-col items-start focus:bg-[#C5A065]/10 focus:text-foreground">
                    <div className="text-sm font-medium">{profile?.full_name || 'User'}</div>
                    <div className="text-xs text-gray-400">{user.email}</div>
                  </DropdownMenuItem>

                  {!isAdmin && (
                    <DropdownMenuItem onClick={() => navigate('/dashboard')} className="focus:bg-[#C5A065]/10 focus:text-foreground">
                      <User className="mr-2 h-4 w-4" />
                      My Dashboard
                    </DropdownMenuItem>
                  )}

                  {isAdmin && (
                    <DropdownMenuItem onClick={() => navigate('/admin')} className="focus:bg-[#C5A065]/10 focus:text-foreground">
                      <Settings className="mr-2 h-4 w-4" />
                      Admin Dashboard
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem onClick={() => navigate('/payments')} className="focus:bg-[#C5A065]/10 focus:text-foreground">
                    <CreditCard className="mr-2 h-4 w-4" />
                    My Payments
                  </DropdownMenuItem>

                  <DropdownMenuItem onClick={handleSignOut} className="focus:bg-[#C5A065]/10 focus:text-foreground">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="flex items-center space-x-2 sm:space-x-4">
              <ThemeToggle isTransparentHeader={!isScrolled && isHomePage} />
              <Button
                asChild
                variant="ghost"
                className={cn(
                  "relative h-8 w-8 sm:h-10 sm:w-10 rounded-full p-0 flex items-center justify-center border transition-all hover:scale-110",
                  (!isScrolled && isHomePage)
                    ? "border-[#D4AF37]/50 bg-black/20 text-[#D4AF37] hover:bg-black/40 hover:text-[#D4AF37]"
                    : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
                )}
              >
                <a href={`/auth?redirectTo=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/')}`}>
                  <User className="w-4 h-4 sm:w-5 sm:h-5" />
                </a>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default function Header({ isHomePage }: HeaderProps) {
  return (
    <AppProvider>
      <HeaderContent isHomePage={isHomePage} />
    </AppProvider>
  );
}
