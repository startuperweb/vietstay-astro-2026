import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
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
  X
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
}

interface PropertySearchProps {
  onSearch: (filters: SearchFilters) => void;
  isLoading?: boolean;
}

const CITIES = [
  'Da Nang',
  'Hanoi', 
  'Ho Chi Minh City',
  'Hoi An',
  'Nha Trang',
  'Hue'
];

const AREAS = {
  'Da Nang': ['Han Market', 'My Khe Beach', 'Ba Na Hills', 'Dragon Bridge', 'Marble Mountains'],
  'Hanoi': ['Old Quarter', 'Tay Ho', 'Ba Dinh', 'Dong Da', 'Hoan Kiem'],
  'Ho Chi Minh City': ['District 1', 'District 3', 'District 7', 'Binh Thanh', 'Phu Nhuan'],
  'Hoi An': ['Ancient Town', 'An Bang Beach', 'Cam Chau', 'Minh An'],
  'Nha Trang': ['City Center', 'Loc Tho', 'Vinh Hai', 'Van Thang'],
  'Hue': ['Imperial City', 'Phu Hoi', 'Kim Long', 'Thuong Tu']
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
    propertyType: ''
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
      propertyType: ''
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
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search properties, neighborhoods..."
              value={filters.query}
              onChange={(e) => handleInputChange('query', e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Select value={filters.city} onValueChange={(value) => {
              handleInputChange('city', value);
              handleInputChange('area', ''); // Reset area when city changes
            }}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="City" />
              </SelectTrigger>
              <SelectContent>
                {CITIES.map(city => (
                  <SelectItem key={city} value={city}>{city}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button 
              onClick={handleSearch}
              disabled={isLoading}
              className="px-6"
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
          
          {(filters.city || filters.area || filters.bedrooms || filters.bathrooms || filters.amenities.length > 0) && (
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