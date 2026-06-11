import React, { useState, useEffect } from 'react';
import { startOfToday } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format, addMonths, differenceInMonths } from 'date-fns';
import {
  Search, MapPin, X, CalendarIcon, Users, Plus, Minus, Wifi, Car, Utensils,
  Tv, Dumbbell, Waves, Wind as AirConditioning, Building2 as Elevator, Sun,
  Sparkles, Package, WashingMachine, Sofa, PawPrint, Bike, Eye, Cloud
} from 'lucide-react';

export interface SearchFilters {
  query: string;
  city: string;
  area: string;
  ward: string; // New field for ward
  priceRange: [number, number];
  bedrooms: string;
  bathrooms: string;
  amenities: string[];
  has_moped_parking: boolean; // New amenity
  is_beachfront: boolean; // New amenity
  is_riverfront: boolean; // New amenity
  wifi_speed: string;
  workspace_type: string;
  checkIn: Date | null;
  checkOut: Date | null;
  guests: number;
  max_tenants: string;
  min_rental_period: string; // New field for min rental period
}

interface PropertySearchProps {
  onSearch: (filters: SearchFilters) => void;
  isLoading?: boolean;
  initialFilters?: Partial<SearchFilters> | null;
}

const CITIES = ['Da Nang', 'Hoi An', 'All Cities'];

// These are now only for the UI dropdown, not for search logic
const DA_NANG_WARDS = [
  'An Hai (An Hai Bac)', 'An Hai (An Hai Nam)', 'An Hai (Phuoc My)', 'An Khe (An Khe)', 'An Khe (Hoa An)', 'An Khe (Hoa Phat)',
  'Cam Le (Hoa Tho Tay)', 'Cam Le (Hoa Tho Dong)', 'Cam Le (Khue Trung)',
  'Hai Chau (Hai Chau)', 'Hai Chau (Phuoc Ninh)', 'Hai Chau (Thach Thang)', 'Hai Chau (Thanh Binh)', 'Hai Chau (Thuan Phuoc)',
  'Hai Van (Hoa Bac)', 'Hai Van (Hoa Hiep Bac)', 'Hai Van (Hoa Hiep Nam)',
  'Hoa Cuong (Binh Thuan)', 'Hoa Cuong (Hoa Cuong Bac)', 'Hoa Cuong (Hoa Cuong Nam)', 'Hoa Cuong (Hoa Thuan Tay)',
  'Hoa Xuan (Hoa Xuan)', 'Hoa Xuan (Hoa Chau)', 'Hoa Xuan (Hoa Phuoc)',
  'Lien Chieu (Hoa Khanh Bac)', 'Lien Chieu (Hoa Lien)',
  'Ngu Hanh Son (Hoa Hai)', 'Ngu Hanh Son (Hoa Quy)', 'Ngu Hanh Son (Khue My)', 'Ngu Hanh Son (My An)',
  'Son Tra (Man Thai)', 'Son Tra (Nai Hien Dong)', 'Son Tra (Tho Quang)',
  'Thanh Khe(Chinh Gian)', 'Thanh Khe(Thac Gian)', 'Thanh Khe(Thanh Khe Dong)', 'Thanh Khe(Thanh Khe Tay)', 'Thanh Khe(Xuan Ha)'
];

const HOI_AN_WARDS = [
  'Hoi An Dong (Cam Chau)', 'Hoi An Dong (Cua Dai)', 'Hoi An Dong (Cam Thanh)',
  'Hoi An Tay (Thanh Ha)', 'Hoi An Tay (Tan An)', 'Hoi An Tay (Cam An)', 'Hoi An Tay (Cam Ha)',
  'Hoi An (Minh An)', 'Hoi An (Cam Pho)', 'Hoi An (Son Phong)', 'Hoi An (Cam Nam)', 'Hoi An (Cam Kim)',
  'Tan Hiep (Cu Lao Cham island)'
];

const AMENITIES = [
  { id: 'is_furnished', label: 'Furnished', icon: Sofa },
  { id: 'has_kitchen', label: 'Kitchen', icon: Utensils },
  { id: 'has_air_conditioning', label: 'Air Conditioning', icon: AirConditioning },
  { id: 'has_balcony', label: 'Balcony', icon: Sun },
  { id: 'has_pool', label: 'Pool', icon: Waves },
  { id: 'has_gym', label: 'Gym', icon: Dumbbell },
  { id: 'has_parking', label: 'Car Parking', icon: Car },
  { id: 'has_moped_parking', label: 'Moped Parking', icon: Bike },
  { id: 'has_elevator', label: 'Elevator', icon: Elevator },
  { id: 'has_washing_machine', label: 'Washing Machine', icon: WashingMachine },
  { id: 'has_tv', label: 'TV', icon: Tv },
  { id: 'is_serviced', label: 'Serviced', icon: Sparkles },
  { id: 'is_pet_friendly', label: 'Pet-friendly', icon: PawPrint },
  { id: 'is_beachfront', label: 'Beachfront', icon: Waves },
  { id: 'is_riverfront', label: 'Riverfront', icon: Waves },
  { id: 'is_airy', label: 'Airy', icon: Cloud },
  { id: 'is_bright', label: 'Bright', icon: Eye },
];

const PropertySearch: React.FC<PropertySearchProps> = ({ onSearch, isLoading, initialFilters }) => {
  const [filters, setFilters] = useState<SearchFilters>({
    query: '', city: 'All Cities', area: 'All Areas', ward: 'All Wards', priceRange: [1000000, 50000000],
    bedrooms: 'Any', bathrooms: 'Any', amenities: [], has_moped_parking: false, is_beachfront: false, is_riverfront: false, wifi_speed: 'Any', workspace_type: 'Any',
    checkIn: null, checkOut: null, guests: 1, max_tenants: 'Any', min_rental_period: 'Any',
    ...initialFilters
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (initialFilters) {
      setFilters(prev => ({ ...prev, ...initialFilters }));
    }
  }, [initialFilters]);

  const handleInputChange = (field: keyof SearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleCityChange = (city: string) => {
    setFilters(prev => ({ ...prev, city, ward: 'All Wards' })); // Reset ward on city change
  }

  const toggleAmenity = (amenityId: string) => {
    // Check if the amenity is one of the special boolean fields
    if (['has_moped_parking', 'is_beachfront', 'is_riverfront'].includes(amenityId)) {
      setFilters(prev => ({
        ...prev,
        // This correctly toggles the specific boolean property on the filters object
        [amenityId]: !prev[amenityId as keyof SearchFilters]
      }));
    } else {
      // For all other amenities, handle the amenities array
      setFilters(prev => ({
        ...prev,
        amenities: prev.amenities.includes(amenityId)
          ? prev.amenities.filter(id => id !== amenityId)
          : [...prev.amenities, amenityId]
      }));
    }
  };

  const clearFilters = () => {
    const clearedFilters: SearchFilters = {
      query: '', city: 'All Cities', area: 'All Areas', ward: 'All Wards', priceRange: [1000000, 50000000],
      bedrooms: 'Any', bathrooms: 'Any', amenities: [], has_moped_parking: false, is_beachfront: false, is_riverfront: false, wifi_speed: 'Any', workspace_type: 'Any',
      checkIn: null, checkOut: null, guests: 1, max_tenants: 'Any', min_rental_period: 'Any'
    };
    setFilters(clearedFilters);
    onSearch(clearedFilters);
  };

  const handleSearch = () => {
    const searchFilters = { ...filters };
    
    // Automatically calculate the required minimum rental period based on user's dates
    if (filters.checkIn && filters.checkOut) {
      const diffMonths = differenceInMonths(filters.checkOut, filters.checkIn);
      // Ensure at least 1 month if they picked dates
      searchFilters.min_rental_period = Math.max(1, diffMonths).toString();
    }
    
    onSearch(searchFilters);
  };

  let availableWards: string[] = [];
  if (filters.city === 'Da Nang') {
    availableWards = ['All Wards', ...DA_NANG_WARDS];
  } else if (filters.city === 'Hoi An') {
    availableWards = ['All Wards', ...HOI_AN_WARDS];
  }

  const areaOptions = ['All Areas', 'Beach Side', 'City Side', 'Country Side'];

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-2xl overflow-hidden border border-[#C5A065]/20 bg-background/80 backdrop-blur-xl">
      <CardContent className="p-4 sm:p-8 space-y-6">
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-primary/50 w-5 h-5" />
            <Input
              placeholder="Search properties, neighborhoods, wards..."
              value={filters.query}
              onChange={(e) => handleInputChange('query', e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-12 h-12 sm:h-14 bg-background border-primary/20 text-foreground text-base sm:text-lg placeholder:text-muted-foreground focus-visible:ring-primary shadow-sm rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-sm font-bold text-primary flex items-center gap-2">
                <MapPin className="w-4 h-4" /> City
              </Label>
              <Select value={filters.city} onValueChange={handleCityChange}>
                <SelectTrigger className="h-12 bg-muted border-[#C5A065]/20 text-foreground rounded-lg focus:ring-[#D4AF37]">
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent className="bg-popover border border-[#C5A065]/30 text-popover-foreground">
                  {CITIES.map(city => (<SelectItem key={city} value={city} className="focus:bg-primary/20 focus:text-primary cursor-pointer">{city}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold text-primary block">Area</Label>
              <Select value={filters.area} onValueChange={(value) => handleInputChange('area', value)}>
                <SelectTrigger className="h-12 bg-muted border-[#C5A065]/20 text-foreground rounded-lg focus:ring-[#D4AF37]">
                  <SelectValue placeholder="All Areas" />
                </SelectTrigger>
                <SelectContent className="bg-popover border border-[#C5A065]/30 text-popover-foreground">
                  {areaOptions.map(area => (<SelectItem key={area} value={area} className="focus:bg-primary/20 focus:text-primary cursor-pointer">{area}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div className="space-y-2 col-span-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal h-12 bg-muted border-[#C5A065]/20 text-foreground hover:bg-[#C5A065]/10 hover:text-[#D4AF37] rounded-lg", !filters.checkIn && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4 text-[#C5A065]" />
                    {filters.checkIn ? format(filters.checkIn, "MMM dd") : "Check-in"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-popover border border-[#C5A065]/30" align="start">
                  <Calendar
                    mode="single"
                    selected={filters.checkIn || undefined}
                    onSelect={(date) => {
                      if (date) {
                        const minCheckOut = addMonths(date, 1);
                        setFilters(prev => ({
                          ...prev,
                          checkIn: date,
                          checkOut: prev.checkOut && prev.checkOut >= minCheckOut ? prev.checkOut : minCheckOut
                        }));
                      } else {
                        handleInputChange('checkIn', null);
                      }
                    }}
                    disabled={(date) => date < startOfToday()}
                    initialFocus
                    className="bg-popover text-popover-foreground"
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2 col-span-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal h-12 bg-muted border-[#C5A065]/20 text-foreground hover:bg-[#C5A065]/10 hover:text-[#D4AF37] rounded-lg", !filters.checkOut && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4 text-[#C5A065]" />
                    {filters.checkOut ? format(filters.checkOut, "MMM dd") : "Check-out"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-popover border border-[#C5A065]/30" align="start">
                  <Calendar
                    mode="single"
                    selected={filters.checkOut || undefined}
                    onSelect={(date) => handleInputChange('checkOut', date || null)}
                    defaultMonth={filters.checkIn ? addMonths(filters.checkIn, 1) : addMonths(startOfToday(), 1)}
                    disabled={(date) => date < addMonths(filters.checkIn || startOfToday(), 1)}
                    initialFocus
                    className="bg-popover text-popover-foreground"
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="h-12 flex items-center bg-muted border border-[#C5A065]/20 rounded-lg px-3 col-span-1">
              <Users className="mr-3 h-4 w-4 text-primary" />
              <div className="flex items-center justify-between w-full">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => filters.guests > 1 && handleInputChange('guests', filters.guests - 1)}
                  disabled={filters.guests <= 1}
                  className={cn(
                    "h-8 w-8 p-0 text-primary transition-all",
                    filters.guests <= 1
                      ? "opacity-20 pointer-events-none"
                      : "hover:text-primary/80 hover:bg-[#C5A065]/10 active:scale-95"
                  )}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="mx-2 text-center text-sm font-medium text-foreground">{filters.guests} guest{filters.guests > 1 ? 's' : ''}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => filters.guests < 10 && handleInputChange('guests', filters.guests + 1)}
                  disabled={filters.guests >= 10}
                  className={cn(
                    "h-8 w-8 p-0 text-primary transition-all",
                    filters.guests >= 10
                      ? "opacity-20 pointer-events-none"
                      : "hover:text-primary/80 hover:bg-[#C5A065]/10 active:scale-95"
                  )}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <Button
              onClick={handleSearch}
              disabled={isLoading}
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white dark:text-black font-bold text-lg shadow-lg transition-all rounded-lg"
            >
              {isLoading ? 'Searching...' : 'Search'}
            </Button>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#C5A065]/10 pt-6">
          <Button variant="link" onClick={() => setShowAdvanced(!showAdvanced)} className="text-primary hover:text-primary/80 font-semibold p-0 h-auto">
            {showAdvanced ? 'Hide Advanced Filters' : 'Show Advanced Filters'}
          </Button>
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-gray-500 hover:text-gray-400 border border-[#C5A065]/30 hover:bg-[#C5A065]/10">
            <X className="w-4 h-4 mr-1" /> Clear All
          </Button>
        </div>
        {showAdvanced && (
          <div className="space-y-6 pt-6 border-t border-[#C5A065]/10 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label className="text-[#C5A065] font-medium">Ward</Label>
                <Select value={filters.ward} onValueChange={(value) => handleInputChange('ward', value)} disabled={filters.city === 'All Cities'}>
                  <SelectTrigger className="bg-muted border-[#C5A065]/20 text-foreground rounded-lg">
                    <SelectValue placeholder={filters.city === 'All Cities' ? "Select a city first" : "All Wards"} />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-[#C5A065]/30 text-popover-foreground">
                    {availableWards.length === 0 ? (
                      <SelectItem value="All Wards" className="focus:bg-[#C5A065]/20 cursor-pointer">All Wards</SelectItem>
                    ) : (
                      availableWards.map(ward => (<SelectItem key={ward} value={ward} className="focus:bg-[#C5A065]/20 cursor-pointer">{ward}</SelectItem>))
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[#C5A065] font-medium">Bedrooms</Label>
                <Select value={filters.bedrooms} onValueChange={(value) => handleInputChange('bedrooms', value)}>
                  <SelectTrigger className="bg-muted border-[#C5A065]/20 text-foreground rounded-lg"><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent className="bg-popover border border-[#C5A065]/30 text-popover-foreground">
                    <SelectItem value="Any">Any</SelectItem>
                    <SelectItem value="1">1</SelectItem>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="3">3</SelectItem>
                    <SelectItem value="4">4+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-[#C5A065] font-medium">Bathrooms</Label>
                <Select value={filters.bathrooms} onValueChange={(value) => handleInputChange('bathrooms', value)}>
                  <SelectTrigger className="bg-muted border-[#C5A065]/20 text-foreground rounded-lg"><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent className="bg-popover border border-[#C5A065]/30 text-popover-foreground">
                    <SelectItem value="Any">Any</SelectItem>
                    <SelectItem value="1">1</SelectItem>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="3">3+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label className="text-[#C5A065] font-medium">Monthly Rent Range</Label>
                <span className="text-primary font-bold">{(filters.priceRange[0] / 1000000).toFixed(1)}M - {(filters.priceRange[1] / 1000000).toFixed(1)}M VND</span>
              </div>
              <Slider value={filters.priceRange} onValueChange={(value) => handleInputChange('priceRange', value)} max={50000000} min={1000000} step={1000000} className="w-full" />
              <div className="flex justify-between text-xs text-gray-500 font-light"><span>1M VND</span><span>50M+ VND</span></div>
            </div>
            <div className="space-y-4">
              <Label className="text-[#C5A065] font-medium block">Features & Amenities</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {AMENITIES.map(({ id, label, icon: Icon }) => (
                  <Button
                    key={id}
                    variant={(['has_moped_parking', 'is_beachfront', 'is_riverfront'].includes(id) ? (filters[id as keyof SearchFilters] as boolean) : filters.amenities.includes(id)) ? "secondary" : "outline"}
                    className={cn(
                      'justify-start gap-2 h-10 border-[#C5A065]/10 transition-all rounded-lg',
                      (['has_moped_parking', 'is_beachfront', 'is_riverfront'].includes(id) ? (filters[id as keyof SearchFilters] as boolean) : filters.amenities.includes(id))
                        ? "bg-primary/20 text-primary border-primary/40"
                        : "bg-muted text-muted-foreground hover:bg-[#C5A065]/10 hover:text-foreground"
                    )}
                    onClick={() => toggleAmenity(id)}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-xs">{label}</span>
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PropertySearch;