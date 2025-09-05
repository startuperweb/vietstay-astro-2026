import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { 
  Search, 
  MapPin, 
  X,
  CalendarIcon,
  Users,
  Plus,
  Minus,
  Wifi, 
  Car, 
  Utensils,
  Tv,
  Dumbbell,
  Waves,
  Wind as AirConditioning,
  Building2 as Elevator
} from 'lucide-react';

export interface SearchFilters {
  query: string;
  city: string;
  area: string;
  priceRange: [number, number];
  bedrooms: string;
  bathrooms: string;
  amenities: string[];
  checkIn: Date | null;
  checkOut: Date | null;
  guests: number;
}

interface PropertySearchProps {
  onSearch: (filters: SearchFilters) => void;
  isLoading?: boolean;
}

const CITIES = [
  'Da Nang',
  'Hoi An',
  'Both Cities'
];

const AREAS: { [key: string]: string[] } = {
  'Da Nang': ['All of Da Nang', 'Son Tra', 'Ngu Hanh Son', 'Hai Chau', 'Thanh Khe'],
  'Hoi An': ['All of Hoi An', 'Cam Chau', 'Cam An', 'Minh An', 'Son Phong'],
  'Both Cities': ['All Areas']
};

const AMENITIES = [
  { id: 'has_high_speed_wifi', label: 'High-speed WiFi', icon: Wifi },
  { id: 'has_parking', label: 'Parking', icon: Car },
  { id: 'has_kitchen', label: 'Kitchen', icon: Utensils },
  { id: 'has_tv', label: 'TV', icon: Tv },
  { id: 'has_gym', label: 'Gym', icon: Dumbbell },
  { id: 'has_pool', label: 'Pool', icon: Waves },
  { id: 'has_air_conditioning', label: 'Air Conditioning', icon: AirConditioning },
  { id: 'has_balcony', label: 'Balcony', icon: MapPin }, // Placeholder icon
  { id: 'has_elevator', label: 'Elevator', icon: Elevator }
];

const PropertySearch: React.FC<PropertySearchProps> = ({ onSearch, isLoading }) => {
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    city: 'Da Nang',
    area: 'All of Da Nang',
    priceRange: [200, 2000],
    bedrooms: 'Any',
    bathrooms: 'Any',
    amenities: [],
    checkIn: null,
    checkOut: null,
    guests: 1
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleInputChange = (field: keyof SearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleCityChange = (city: string) => {
    setFilters(prev => ({
      ...prev,
      city: city,
      area: `All of ${city}` // Reset area when city changes
    }));
  }

  const toggleAmenity = (amenityId: string) => {
    setFilters(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenityId)
        ? prev.amenities.filter(id => id !== amenityId)
        : [...prev.amenities, amenityId]
    }));
  };

  const clearFilters = () => {
    setFilters({
      query: '',
      city: 'Da Nang',
      area: 'All of Da Nang',
      priceRange: [200, 2000],
      bedrooms: 'Any',
      bathrooms: 'Any',
      amenities: [],
      checkIn: null,
      checkOut: null,
      guests: 1
    });
    onSearch({
        query: '',
        city: 'Da Nang',
        area: 'All of Da Nang',
        priceRange: [200, 2000],
        bedrooms: 'Any',
        bathrooms: 'Any',
        amenities: [],
        checkIn: null,
        checkOut: null,
        guests: 1
      });
  };

  const handleSearch = () => {
    onSearch(filters);
  };

  const selectedAreas = filters.city ? AREAS[filters.city] || [] : [];

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-xl overflow-hidden border-2 border-primary/10">
      <CardContent className="p-6 space-y-6">
        {/* Basic Search */}
        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search properties, neighborhoods..."
              value={filters.query}
              onChange={(e) => handleInputChange('query', e.target.value)}
              className="pl-10 h-12 text-base"
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
             {/* City Selection */}
            <div className="md:col-span-1">
                <Label className="text-sm font-medium text-foreground mb-2 block">City</Label>
                <Select value={filters.city} onValueChange={handleCityChange}>
                    <SelectTrigger>
                    <SelectValue placeholder="Select city" />
                    </SelectTrigger>
                    <SelectContent>
                    {CITIES.map(city => (
                        <SelectItem key={city} value={city}>{city}</SelectItem>
                    ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Date and Guest Selection */}
            <div className="md:col-span-4 grid grid-cols-1 sm:grid-cols-4 gap-4">
                {/* Check-in Date */}
                <Popover>
                <PopoverTrigger asChild>
                    <Button
                    variant="outline"
                    className={cn(
                        "justify-start text-left font-normal h-10",
                        !filters.checkIn && "text-muted-foreground"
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

                {/* Check-out Date */}
                <Popover>
                <PopoverTrigger asChild>
                    <Button
                    variant="outline"
                    className={cn(
                        "justify-start text-left font-normal h-10",
                        !filters.checkOut && "text-muted-foreground"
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
                    onSelect={(date) => handleInputChange('checkout', date || null)}
                    disabled={(date) => date < (filters.checkIn || new Date())}
                    initialFocus
                    />
                </PopoverContent>
                </Popover>

                {/* Guests */}
                <div className="flex items-center border rounded-md px-3">
                    <Users className="mr-2 h-4 w-4 text-muted-foreground" />
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleInputChange('guests', Math.max(1, filters.guests - 1))}
                        disabled={filters.guests <= 1}
                        className="h-6 w-6 p-0"
                    >
                        <Minus className="h-3 w-3" />
                    </Button>
                    <span className="mx-2 text-center text-sm">{filters.guests} guest{filters.guests > 1 ? 's' : ''}</span>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleInputChange('guests', Math.min(10, filters.guests + 1))}
                        disabled={filters.guests >= 10}
                        className="h-6 w-6 p-0"
                    >
                        <Plus className="h-3 w-3" />
                    </Button>
                </div>

                {/* Search Button */}
                <Button 
                onClick={handleSearch}
                disabled={isLoading}
                size="lg"
                className="w-full h-10"
                >
                {isLoading ? 'Searching...' : 'Search'}
                </Button>
            </div>
          </div>
        </div>

        {/* Advanced Filters Toggle */}
        <div className="flex items-center justify-between border-t pt-4">
          <Button
            variant="link"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-sm p-0 h-auto"
          >
            {showAdvanced ? 'Hide Advanced Filters' : 'Show Advanced Filters'}
          </Button>
          
          <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="w-4 h-4 mr-1" />
              Clear All
            </Button>
        </div>

        {showAdvanced && (
          <div className="space-y-6 pt-6 border-t">
            {/* Location & Type */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label>Area</Label>
                <Select 
                  value={filters.area} 
                  onValueChange={(value) => handleInputChange('area', value)}
                  disabled={!filters.city || filters.city === 'Both Cities'}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={filters.city && filters.city !== 'Both Cities' ? "Select area" : "Select a city first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedAreas.map(area => (
                      <SelectItem key={area} value={area}>{area}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Bedrooms</Label>
                <Select value={filters.bedrooms} onValueChange={(value) => handleInputChange('bedrooms', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Any">Any</SelectItem>
                    <SelectItem value="1">1 Bedroom</SelectItem>
                    <SelectItem value="2">2 Bedrooms</SelectItem>
                    <SelectItem value="3">3 Bedrooms</SelectItem>
                    <SelectItem value="4">4+ Bedrooms</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Bathrooms</Label>
                <Select value={filters.bathrooms} onValueChange={(value) => handleInputChange('bathrooms', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Any">Any</SelectItem>
                    <SelectItem value="1">1 Bathroom</SelectItem>
                    <SelectItem value="2">2 Bathrooms</SelectItem>
                    <SelectItem value="3">3+ Bathrooms</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Price Range */}
            <div>
              <Label>Monthly Rent Range: ${filters.priceRange[0]} - ${filters.priceRange[1]}</Label>
              <Slider
                value={filters.priceRange}
                onValueChange={(value) => handleInputChange('priceRange', value)}
                max={5000}
                min={100}
                step={50}
                className="w-full mt-2"
              />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>$100</span>
                <span>$5000+</span>
              </div>
            </div>

            {/* Amenities */}
            <div>
              <Label className="mb-3 block">Amenities</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {AMENITIES.map(amenity => {
                  const Icon = amenity.icon;
                  const isSelected = filters.amenities.includes(amenity.id);
                  
                  return (
                    <Button
                      key={amenity.id}
                      variant={isSelected ? "secondary" : "outline"}
                      className='justify-start gap-2'
                      onClick={() => toggleAmenity(amenity.id)}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{amenity.label}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PropertySearch;