import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { 
  Search, 
  MapPin, 
  DollarSign, 
  Home, 
  Bath, 
  Wifi, 
  Car, 
  Utensils,
  Tv,
  Dumbbell,
  Waves,
  Wind,
  Sun,
  Eye,
  X,
  CalendarIcon,
  Users,
  Plus,
  Minus
} from 'lucide-react';

export interface SearchFilters {
  query: string;
  city: string;
  area: string;
  priceRange: [number, number];
  bedrooms: string;
  bathrooms: string;
  amenities: string[];
  propertyType: string;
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

const PropertySearch: React.FC<PropertySearchProps> = ({ onSearch, isLoading }) => {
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

  const [showAdvanced, setShowAdvanced] = useState(false);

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

  const clearFilters = () => {
    setFilters({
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
  };

  const handleSearch = () => {
    onSearch(filters);
  };

  const selectedAreas = filters.city ? AREAS[filters.city as keyof typeof AREAS] || [] : [];

  return (
    <Card className="w-full">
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
              className="pl-10"
            />
          </div>
          
          {/* City Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                <MapPin className="inline w-4 h-4 mr-1" />
                City
              </label>
              <Select value={filters.city} onValueChange={(value) => handleInputChange('city', value)}>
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
          </div>

          {/* Date and Guest Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {/* Check-in Date */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal",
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
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>

            {/* Check-out Date */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "justify-start text-left font-normal",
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
                  onSelect={(date) => handleInputChange('checkOut', date || null)}
                  disabled={(date) => date < (filters.checkIn || new Date())}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>

            {/* Guests */}
            <div className="flex items-center border rounded-md px-3 py-2">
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
              <span className="mx-3 min-w-[2rem] text-center">{filters.guests} guest{filters.guests > 1 ? 's' : ''}</span>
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
              className="bg-gradient-primary hover:opacity-90"
            >
              {isLoading ? 'Searching...' : 'Search'}
            </Button>
          </div>
        </div>

        {/* Advanced Filters Toggle */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="text-sm"
          >
            {showAdvanced ? 'Hide' : 'Show'} Advanced Filters
          </Button>
          
          {(filters.city || filters.area || filters.bedrooms || filters.bathrooms || filters.amenities.length > 0 || filters.checkIn || filters.checkOut) && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <X className="w-4 h-4 mr-1" />
              Clear All
            </Button>
          )}
        </div>

        {showAdvanced && (
          <div className="space-y-6 border-t pt-6">
            {/* Location & Type */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Area
                </label>
                <Select 
                  value={filters.area} 
                  onValueChange={(value) => handleInputChange('area', value)}
                  disabled={!filters.city}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={filters.city ? "Select area" : "Select city first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedAreas.map(area => (
                      <SelectItem key={area} value={area}>{area}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Bedrooms
                </label>
                <Select value={filters.bedrooms} onValueChange={(value) => handleInputChange('bedrooms', value)}>
                  <SelectTrigger>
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
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Bathrooms
                </label>
                <Select value={filters.bathrooms} onValueChange={(value) => handleInputChange('bathrooms', value)}>
                  <SelectTrigger>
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
              <label className="text-sm font-medium text-foreground mb-4 block">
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
              <div className="flex justify-between text-sm text-muted-foreground mt-1">
                <span>$100</span>
                <span>$5000+</span>
              </div>
              
              {/* Blue End Cost Control */}
              <div className="mt-4 flex items-center gap-2">
                <label className="text-sm font-medium text-foreground whitespace-nowrap">
                  Max Budget:
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-500 w-4 h-4" />
                  <Input
                    type="number"
                    value={filters.priceRange[1]}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 0;
                      const clampedValue = Math.min(Math.max(value, filters.priceRange[0]), 5000);
                      handleInputChange('priceRange', [filters.priceRange[0], clampedValue]);
                    }}
                    min={filters.priceRange[0]}
                    max={5000}
                    step={50}
                    className="pl-10 w-32 border-blue-500 focus:border-blue-600 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Amenities */}
            <div>
              <label className="text-sm font-medium text-foreground mb-3 block">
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
                        isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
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
      </CardContent>
    </Card>
  );
};

export default PropertySearch;