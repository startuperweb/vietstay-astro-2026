import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Search, MapPin, Calendar as CalendarIcon, Users, Loader2, Plus, Minus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import heroImage from '@/assets/hero-danang.jpg';
import { SearchFilters } from './PropertySearch';

interface HeroProps {
  onAIPropertiesFound?: (properties: any[]) => void;
  onSearch?: (filters: SearchFilters) => void;
  isSearchLoading?: boolean;
}

const CITIES = [
  'Da Nang',
  'Hoi An',
  'Both Cities'
];

const Hero = ({ onAIPropertiesFound, onSearch, isSearchLoading }: HeroProps) => {
  const [aiQuery, setAiQuery] = useState('');
  const [isAISearching, setIsAISearching] = useState(false);
  
  // Regular search filters
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    city: '',
    area: '',
    priceRange: [200, 2000],
    bedrooms: '',
    bathrooms: '',
    amenities: [],
    propertyType: '',
    checkIn: null,
    checkOut: null,
    guests: 1
  });

  const handleInputChange = (field: keyof SearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleRegularSearch = () => {
    onSearch?.(filters);
  };

  const handleAISearch = async (query: string) => {
    if (!query.trim()) {
      toast.error('Please enter a search query');
      return;
    }

    setIsAISearching(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-chat', {
        body: { message: query }
      });

      if (error) {
        console.error('AI search error:', error);
        toast.error('Failed to search properties');
        return;
      }

      if (data.properties && data.properties.length > 0) {
        onAIPropertiesFound?.(data.properties);
        toast.success(`Found ${data.properties.length} properties matching your search!`);
      } else {
        toast.info('No properties found matching your criteria. Try adjusting your search.');
      }
    } catch (error) {
      console.error('Error calling AI search:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsAISearching(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setAiQuery(suggestion);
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

          {/* Regular Search */}
          <div className="bg-white/10 backdrop-blur-glass rounded-2xl p-8 border border-white/20 shadow-elegant mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
              {/* Location */}
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/50 w-4 h-4" />
                <Select value={filters.city} onValueChange={(value) => handleInputChange('city', value)}>
                  <SelectTrigger className="pl-10 bg-white/20 border-white/30 text-white">
                    <SelectValue placeholder="Where to stay?" />
                  </SelectTrigger>
                  <SelectContent>
                    {CITIES.map(city => (
                      <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Check-in */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-left font-normal bg-white/20 border-white/30 text-white hover:bg-white/30",
                      !filters.checkIn && "text-white/70"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filters.checkIn ? format(filters.checkIn, "MMM dd") : "Check-in"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={filters.checkIn || undefined}
                    onSelect={(date) => handleInputChange('checkIn', date || null)}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              {/* Check-out */}
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-left font-normal bg-white/20 border-white/30 text-white hover:bg-white/30",
                      !filters.checkOut && "text-white/70"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filters.checkOut ? format(filters.checkOut, "MMM dd") : "Check-out"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={filters.checkOut || undefined}
                    onSelect={(date) => handleInputChange('checkOut', date || null)}
                    disabled={(date) => date < (filters.checkIn || new Date())}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              {/* Guests */}
              <div className="flex items-center bg-white/20 border border-white/30 rounded-md px-3 py-2">
                <Users className="mr-2 h-4 w-4 text-white/70" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleInputChange('guests', Math.max(1, filters.guests - 1))}
                  disabled={filters.guests <= 1}
                  className="h-6 w-6 p-0 text-white hover:bg-white/20"
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <span className="mx-3 min-w-[3rem] text-center text-white text-sm">{filters.guests} guest{filters.guests > 1 ? 's' : ''}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleInputChange('guests', Math.min(10, filters.guests + 1))}
                  disabled={filters.guests >= 10}
                  className="h-6 w-6 p-0 text-white hover:bg-white/20"
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>
            
            {/* Search Button */}
            <Button 
              onClick={handleRegularSearch}
              disabled={isSearchLoading}
              className="w-full bg-gradient-to-r from-orange-500 to-blue-500 hover:opacity-90 text-white font-semibold py-3 px-8"
            >
              {isSearchLoading ? 'Searching...' : 'Search'}
            </Button>
          </div>

          {/* AI Search */}
          <div className="bg-white/10 backdrop-blur-glass rounded-2xl p-8 border border-white/20 shadow-elegant">
            <div className="text-left mb-6">
              <p className="text-white/90 text-lg mb-4">Or try our AI-powered search:</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Input 
                placeholder="e.g., 'Airy apartment close to the beach with strong wifi'"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !isAISearching) {
                    handleAISearch(aiQuery);
                  }
                }}
                className="flex-1 bg-white/20 border-white/30 text-white placeholder:text-white/50 focus:border-white/50"
                disabled={isAISearching}
              />
              <Button 
                variant="glass" 
                size="lg"
                onClick={() => handleAISearch(aiQuery)}
                disabled={isAISearching}
                className="bg-white/20 text-white border-white/30 hover:bg-white/30"
              >
                {isAISearching ? (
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
                className="text-sm bg-white/20 text-white border-white/30 hover:bg-white/30"
                onClick={() => handleSuggestionClick(suggestion)}
                disabled={isAISearching}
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