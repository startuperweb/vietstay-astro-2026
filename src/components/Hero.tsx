import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import heroImage from '../assets/hero-danang.jpg';
import { AppProvider } from '@/components/SharedProvider';

const HeroContent = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const navigate = (path: string) => {
    window.location.href = path;
  };

  const handleAISearch = async (query: string) => {
    if (!query.trim()) {
      toast.warning('Please enter a description of what you are looking for.');
      return;
    }

    if (!user && query.trim()) {
      toast.info('Please log in or create an account to use the AI search.');
      navigate('/auth');
      return;
    }

    setIsSearching(true);
    try {
      if (query.trim()) {
        const queryParams = new URLSearchParams({
          query: query,
          type: 'ai'
        });
        navigate(`/ai-results?${queryParams.toString()}`);
      } else {
        navigate('/ai-results?type=manual');
      }
    } catch (error) {
      console.error('Error navigating to AI search:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    // These are now "Categories" essentially, navigating to manual filters usually
    // But keeping AI search logic for now if they are phrase-based
    setSearchQuery(suggestion);
    handleAISearch(suggestion);
  };

  return (
    <section className="relative min-h-[600px] sm:h-screen flex flex-col justify-start md:justify-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img
          src={heroImage.src}
          alt="Luxury Vietnam Real Estate"
          className="w-full h-full object-cover"
        />
        {/* Darker overlay for luxury text pop */}
        <div className="absolute inset-0 bg-black/40"></div>
        {/* Richer, smoother gradient at bottom for seamless transition */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background via-background/40 to-transparent"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center pt-28 md:pt-0 mt-0 md:mt-[-60px]">
        <div className="max-w-5xl mx-auto space-y-8">

          <div className="space-y-4 animate-fade-in-up">
            <h1 className="text-3xl sm:text-5xl md:text-7xl font-serif text-[#F0E6D2] drop-shadow-lg leading-tight px-2">
              Discover Your Vietnam Luxury.<br className="hidden sm:block" />
              <span className="text-white/80 italic text-xl sm:text-3xl md:text-5xl block mt-4 sm:mt-6">Tailored for the discerning</span>
            </h1>
            <p className="text-sm sm:text-base md:text-xl text-white/90 font-light tracking-wide max-w-2xl mx-auto px-4">
              Discover premier Vietnam luxury editorial properties
            </p>
          </div>

          {/* AI Search Section */}
          <div className="max-w-3xl mx-auto mt-8 md:mt-12 animate-fade-in-up delay-100">
            {/* Prominent AI Label - Adjusted to standard block flow to prevent overlap */}
            <div className="flex justify-center mb-6">
              <div className="bg-[#C5A065] text-[#1A1F2C] text-xs md:text-sm font-bold px-5 py-2 rounded-full uppercase tracking-widest shadow-xl flex items-center gap-2 border border-[#F0E6D2]/20 animate-glint">
                <Sparkles className="w-4 h-4" />
                AI-Powered Intelligent Search
              </div>
            </div>

            <div className="bg-black/60 backdrop-blur-xl rounded-full border border-white/10 p-2 flex items-center shadow-2xl transition-all duration-500 hover:bg-black/80 hover:border-[#C5A065]/20 group/search relative z-10 hover:ring-1 hover:ring-[#C5A065]/10 animate-border-beam">
              <Search className="ml-5 w-6 h-6 text-[#C5A065] group-focus-within/search:text-[#F0E6D2] transition-colors" />
              <Input
                id="ai-search-prompt"
                name="ai-search-prompt"
                autoComplete="new-password"
                placeholder="Describe your dream stay (e.g., 'Modern villa with ocean view')..."
                value={searchQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                onKeyPress={(e: React.KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === 'Enter' && !isSearching) {
                    handleAISearch(searchQuery);
                  }
                }}
                className="flex-1 border-none bg-transparent text-white placeholder:text-white/50 focus-visible:ring-0 focus-visible:ring-offset-0 h-10 md:h-16 px-4 md:px-5 text-sm md:text-lg font-light"
                disabled={isSearching}
              />

              <Button
                className="rounded-full bg-[#D4AF37] hover:bg-[#C5A065] text-[#1A1F2C] h-10 w-10 md:h-14 md:w-14 md:hover:w-40 px-0 flex items-center justify-center transition-all duration-500 shadow-lg overflow-hidden group/btn relative"
                onClick={() => handleAISearch(searchQuery)}
                disabled={isSearching}
              >
                <div className="flex items-center justify-center gap-3 whitespace-nowrap px-0 w-full h-full">
                  <div className="flex items-center justify-center w-10 md:w-14 h-10 md:h-14 flex-shrink-0 absolute left-0">
                    {isSearching ? (
                      <Loader2 className="w-5 h-5 md:w-7 md:h-7 animate-spin" />
                    ) : (
                      <Search className="w-5 h-5 md:w-7 md:h-7 flex-shrink-0 transition-transform group-hover/btn:scale-110" />
                    )}
                  </div>
                  <span className="hidden md:block opacity-0 group-hover/btn:opacity-100 transition-all duration-300 delay-100 font-bold text-sm uppercase tracking-wider pl-12 pr-4">
                    Ask AI
                  </span>
                </div>
              </Button>
            </div>
          </div>

          {/* Quick Categories / Chips */}
          <div className="flex flex-wrap justify-center gap-3 animate-fade-in-up delay-200">
            {[
              'Beachfront apartments',
              'City center locations',
              'Pet-friendly places',
              'Rooftop terraces'
            ].map((suggestion) => (
              <Button
                key={suggestion}
                variant="outline"
                className="rounded-full bg-[#C5A065]/90 hover:bg-[#D4AF37] border-none text-[#1A1F2C] font-medium px-4 md:px-6 py-1.5 md:py-2 text-xs md:text-sm transition-all hover:scale-105 shadow-lg"
                onClick={() => handleSuggestionClick(suggestion)}
                disabled={isSearching}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default function Hero() {
  return (
    <AppProvider>
      <HeroContent />
    </AppProvider>
  );
}

