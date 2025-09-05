import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MapPin, Calendar, Users, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import heroImage from '@/assets/hero-danang.jpg';

interface HeroProps {
  onAIPropertiesFound?: (properties: any[]) => void;
}

const Hero = ({ onAIPropertiesFound }: HeroProps) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState('');
  const [dates, setDates] = useState('');
  const [guests, setGuests] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const handleAISearch = async (query: string) => {
    if (!query.trim()) {
      toast.error('Please enter a search query');
      return;
    }

    setIsSearching(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-chat', {
        body: { message: query }
      });

      if (error) {
        console.error('AI search error:', error);
        toast.error('Failed to search properties');
        return;
      }

      // Check if this was recognized as a property search
      if (data.properties !== undefined || data.searchCriteria) {
        // Navigate to results page with data (even if no properties found)
        const queryParams = new URLSearchParams({
          query: query,
          properties: encodeURIComponent(JSON.stringify(data.properties || [])),
          understanding: data.understanding || data.response || query
        });
        navigate(`/ai-results?${queryParams.toString()}`);
        
        if (data.properties && data.properties.length > 0) {
          toast.success(`Found ${data.properties.length} properties matching your search!`);
        } else {
          toast.info('No properties found, but you can refine your search on the results page.');
        }
      } else {
        // This was just a chat response, not a property search
        toast.info('I can help you search for properties. Try being more specific about what you\'re looking for.');
      }
    } catch (error) {
      console.error('Error calling AI search:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion);
    handleAISearch(suggestion);
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0">
        <img 
          src={heroImage} 
          alt="Beautiful Da Nang coastal apartments" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/30"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Discover Your Perfect
            <span className="block bg-gradient-to-r from-primary-glow to-secondary bg-clip-text text-transparent">
              Vietnamese Home
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-2xl mx-auto">
            Find stunning apartments in Da Nang and Hoi An with AI-powered search that understands exactly what you're looking for
          </p>

           {/* AI Search */}
          <div className="bg-white/10 backdrop-blur-glass rounded-2xl p-8 border border-white/20 shadow-elegant">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold text-white mb-2">Try our AI-powered search</h2>
              <p className="text-white/80 text-sm">Describe what you're looking for and let AI find your perfect match</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input 
                placeholder="e.g., 'Airy apartment close to the beach with strong wifi'"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !isSearching) {
                    handleAISearch(searchQuery);
                  }
                }}
                className="flex-1 bg-white/20 border-white/30 text-white placeholder:text-white/50 focus:border-white/50"
                disabled={isSearching}
              />
              <Button 
                variant="glass" 
                size="lg"
                onClick={() => handleAISearch(searchQuery)}
                disabled={isSearching}
              >
                {isSearching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Searching...
                  </>
                ) : (
                  'Ask AI'
                )}
              </Button>
            </div>
          </div>

          {/* Quick Suggestions */}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {[
              'Beachfront apartments',
              'City center locations',
              'Pet-friendly places',
              'Rooftop terraces'
            ].map((suggestion) => (
              <Button 
                key={suggestion}
                variant="glass" 
                size="sm"
                className="text-sm"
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

export default Hero;