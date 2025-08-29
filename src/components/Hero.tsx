import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { 
  Search, 
  MapPin, 
  Calendar as CalendarIcon, 
  Users, 
  Loader2, 
  Plus, 
  Minus, 
  ChevronDown,
  ChevronUp,
  Wifi, 
  Car, 
  Utensils,
  Tv,
  Dumbbell,
  Waves,
  Wind,
  Sun,
  Eye
} from 'lucide-react';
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

const AREAS = {
  'Da Nang': ['Han Market', 'My Khe Beach', 'Ba Na Hills', 'Dragon Bridge', 'Marble Mountains'],
  'Hoi An': ['Ancient Town', 'An Bang Beach', 'Cam Chau', 'Minh An'],
  'Both Cities': ['All Areas']
};

const AMENITIES = [
  { id: 'wifi', label: 'High-speed WiFi', icon: Wifi },
  { id: 'parking', label: 'Parking', icon: Car },
  { id: 'kitchen', label: 'Kitchen', icon: Utensils },
  { id: 'tv', label: 'TV', icon: Tv },
  { id: 'gym', label: 'Gym', icon: Dumbbell },
  { id: 'pool', label: 'Pool', icon: Waves },
  { id: 'aircon', label: 'Air Conditioning', icon: Wind },
  { id: 'balcony', label: 'Balcony', icon: Sun },
  { id: 'elevator', label: 'Elevator', icon: Eye }
];

const Hero = ({ onAIPropertiesFound, onSearch, isSearchLoading }: HeroProps) => {
  const [aiQuery, setAiQuery] = useState('');
  const [isAISearching, setIsAISearching] = useState(false);
  
  const [showAdvanced, setShowAdvanced] = useState(false);
  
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

  const toggleAmenity = (amenityId: string) => {
    setFilters(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenityId)
        ? prev.amenities.filter(id => id !== amenityId)
        : [...prev.amenities, amenityId]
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
            
            {/* Advanced Filters Toggle */}
            <Button
              variant="ghost"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full text-white/80 hover:text-white hover:bg-white/10 mt-4"
            >
              {showAdvanced ? (
                <>
                  <ChevronUp className="w-4 h-4 mr-2" />
                  Hide Advanced Filters
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 mr-2" />
                  Show Advanced Filters
                </>
              )}
            </Button>

            {/* Advanced Filters */}
            {showAdvanced && (
              <div className="mt-6 space-y-6 border-t border-white/20 pt-6">
                {/* Area, Bedrooms, Bathrooms */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-white/80 text-sm font-medium mb-2 block">
                      Area
                    </label>
                    <Select 
                      value={filters.area} 
                      onValueChange={(value) => handleInputChange('area', value)}
                      disabled={!filters.city}
                    >
                      <SelectTrigger className="bg-white/20 border-white/30 text-white">
                        <SelectValue placeholder={filters.city ? "Select area" : "Select city first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {(filters.city ? AREAS[filters.city as keyof typeof AREAS] || [] : []).map(area => (
                          <SelectItem key={area} value={area}>{area}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-white/80 text-sm font-medium mb-2 block">
                      Bedrooms
                    </label>
                    <Select value={filters.bedrooms} onValueChange={(value) => handleInputChange('bedrooms', value)}>
                      <SelectTrigger className="bg-white/20 border-white/30 text-white">
                        <SelectValue placeholder="Any" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 Bedroom</SelectItem>
                        <SelectItem value="2">2 Bedrooms</SelectItem>
                        <SelectItem value="3">3 Bedrooms</SelectItem>
                        <SelectItem value="4">4+ Bedrooms</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-white/80 text-sm font-medium mb-2 block">
                      Bathrooms
                    </label>
                    <Select value={filters.bathrooms} onValueChange={(value) => handleInputChange('bathrooms', value)}>
                      <SelectTrigger className="bg-white/20 border-white/30 text-white">
                        <SelectValue placeholder="Any" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 Bathroom</SelectItem>
                        <SelectItem value="2">2 Bathrooms</SelectItem>
                        <SelectItem value="3">3+ Bathrooms</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <label className="text-white/80 text-sm font-medium mb-4 block">
                    Monthly Rent Range: ${filters.priceRange[0]} - ${filters.priceRange[1]}
                  </label>
                  <Slider
                    value={filters.priceRange}
                    onValueChange={(value) => handleInputChange('priceRange', value)}
                    max={5000}
                    min={100}
                    step={50}
                    className="w-full"
                  />
                  <div className="flex justify-between text-sm text-white/60 mt-1">
                    <span>$100</span>
                    <span>$5000+</span>
                  </div>
                </div>

                {/* Amenities */}
                <div>
                  <label className="text-white/80 text-sm font-medium mb-3 block">
                    Amenities
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {AMENITIES.map(amenity => {
                      const Icon = amenity.icon;
                      const isSelected = filters.amenities.includes(amenity.id);
                      
                      return (
                        <Badge
                          key={amenity.id}
                          variant={isSelected ? "default" : "outline"}
                          className={`cursor-pointer p-3 justify-start gap-2 text-sm transition-all hover:scale-105 ${
                            isSelected 
                              ? 'bg-white/20 text-white border-white/40' 
                              : 'bg-transparent border-white/30 text-white/70 hover:bg-white/10 hover:text-white'
                          }`}
                          onClick={() => toggleAmenity(amenity.id)}
                        >
                          <Icon className="w-4 h-4" />
                          {amenity.label}
                        </Badge>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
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