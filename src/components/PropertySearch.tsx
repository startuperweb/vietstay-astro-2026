import React, { useState, useEffect } from 'react';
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

  const handleSearch = () => onSearch(filters);

  let availableWards: string[] = [];
  if (filters.city === 'Da Nang') {
    availableWards = ['All Wards', ...DA_NANG_WARDS];
  } else if (filters.city === 'Hoi An') {
    availableWards = ['All Wards', ...HOI_AN_WARDS];
  }

  const areaOptions = ['All Areas', 'Beach Side', 'City Side', 'Country Side'];

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-xl overflow-hidden border-2 border-primary/10">
      <CardContent className="p-6 space-y-6">
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search properties, neighborhoods, wards..."
              value={filters.query}
              onChange={(e) => handleInputChange('query', e.target.value)}
              onKeyPress={handleKeyPress}
              className="pl-10 h-12 text-base"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-foreground mb-2 block"><MapPin className="inline w-4 h-4 mr-1" />City</Label>
              <Select value={filters.city} onValueChange={handleCityChange}>
                <SelectTrigger><SelectValue placeholder="Select city" /></SelectTrigger>
                <SelectContent>{CITIES.map(city => (<SelectItem key={city} value={city}>{city}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium text-foreground mb-2 block"><b>Area</b></Label>
              <Select value={filters.area} onValueChange={(value) => handleInputChange('area', value)}>
                <SelectTrigger><SelectValue placeholder="All Areas" /></SelectTrigger>
                <SelectContent>
                  {areaOptions.map(area => (<SelectItem key={area} value={area}>{area}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Popover><PopoverTrigger asChild><Button variant="outline" className={cn("justify-start text-left font-normal h-10", !filters.checkIn && "text-muted-foreground")}><CalendarIcon className="mr-2 h-4 w-4" />{filters.checkIn ? format(filters.checkIn, "MMM dd") : "Check-in"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={filters.checkIn || undefined} onSelect={(date) => handleInputChange('checkIn', date || null)} disabled={(date) => date < new Date()} initialFocus /></PopoverContent></Popover>
            <Popover><PopoverTrigger asChild><Button variant="outline" className={cn("justify-start text-left font-normal h-10", !filters.checkOut && "text-muted-foreground")}><CalendarIcon className="mr-2 h-4 w-4" />{filters.checkOut ? format(filters.checkOut, "MMM dd") : "Check-out"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={filters.checkOut || undefined} onSelect={(date) => handleInputChange('checkOut', date || null)} disabled={(date) => date < (filters.checkIn || new Date())} initialFocus /></PopoverContent></Popover>
            <div className="flex items-center border rounded-md px-3"><Users className="mr-2 h-4 w-4 text-muted-foreground" /><Button variant="ghost" size="sm" onClick={() => handleInputChange('guests', Math.max(1, filters.guests - 1))} disabled={filters.guests <= 1} className="h-6 w-6 p-0"><Minus className="h-3 w-3" /></Button><span className="mx-2 text-center text-sm">{filters.guests} guest{filters.guests > 1 ? 's' : ''}</span><Button variant="ghost" size="sm" onClick={() => handleInputChange('guests', Math.min(10, filters.guests + 1))} disabled={filters.guests >= 10} className="h-6 w-6 p-0"><Plus className="h-3 w-3" /></Button></div>
            <Button onClick={handleSearch} disabled={isLoading} size="lg" className="w-full h-10">{isLoading ? 'Searching...' : 'Search'}</Button>
          </div>
        </div>
        <div className="flex items-center justify-between border-t pt-4">
          <Button variant="link" onClick={() => setShowAdvanced(!showAdvanced)} className="text-sm p-0 h-auto">{showAdvanced ? 'Hide Advanced Filters' : 'Show Advanced Filters'}</Button>
          <Button variant="ghost" size="sm" onClick={clearFilters}><X className="w-4 h-4 mr-1" />Clear All</Button>
        </div>
        {showAdvanced && (
          <div className="space-y-6 pt-6 border-t">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label>Ward</Label>
                <Select value={filters.ward} onValueChange={(value) => handleInputChange('ward', value)} disabled={filters.city === 'All Cities'}>
                    <SelectTrigger><SelectValue placeholder="Select a city first" /></SelectTrigger>
                    <SelectContent>{availableWards.map(ward => (<SelectItem key={ward} value={ward}>{ward}</SelectItem>))}</SelectContent>
                </Select>
              </div>
              <div><Label>Bedrooms</Label><Select value={filters.bedrooms} onValueChange={(value) => handleInputChange('bedrooms', value)}><SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger><SelectContent><SelectItem value="Any">Any</SelectItem><SelectItem value="1">1</SelectItem><SelectItem value="2">2</SelectItem><SelectItem value="3">3</SelectItem><SelectItem value="4">4+</SelectItem></SelectContent></Select></div>
              <div><Label>Bathrooms</Label><Select value={filters.bathrooms} onValueChange={(value) => handleInputChange('bathrooms', value)}><SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger><SelectContent><SelectItem value="Any">Any</SelectItem><SelectItem value="1">1</SelectItem><SelectItem value="2">2</SelectItem><SelectItem value="3">3+</SelectItem></SelectContent></Select></div>
              <div><Label>WiFi Speed</Label><Select value={filters.wifi_speed} onValueChange={(value) => handleInputChange('wifi_speed', value)}><SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger><SelectContent><SelectItem value="Any">Any</SelectItem><SelectItem value="normal">Normal</SelectItem><SelectItem value="fast">Fast</SelectItem><SelectItem value="fiber">Fiber</SelectItem></SelectContent></Select></div>
              <div><Label>Workspace</Label><Select value={filters.workspace_type} onValueChange={(value) => handleInputChange('workspace_type', value)}><SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger><SelectContent><SelectItem value="Any">Any</SelectItem><SelectItem value="none">None</SelectItem><SelectItem value="simple_desk">Simple Desk</SelectItem><SelectItem value="ergonomic_setup">Ergonomic Setup</SelectItem></SelectContent></Select></div>
              <div><Label>Max Tenants</Label><Input type="number" value={filters.max_tenants} onChange={(e) => handleInputChange('max_tenants', e.target.value)} placeholder="Any" /></div>
              <div>
                <Label>Min Rental Period</Label>
                <Select value={filters.min_rental_period} onValueChange={(value) => handleInputChange('min_rental_period', value)}>
                  <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Any">Any</SelectItem>
                    <SelectItem value="1">1 Month</SelectItem>
                    <SelectItem value="3">3 Months</SelectItem>
                    <SelectItem value="6">6 Months</SelectItem>
                    <SelectItem value="12">1+ Years</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Monthly Rent Range: {(filters.priceRange[0] / 1000000).toFixed(1)}M - {(filters.priceRange[1] / 1000000).toFixed(1)}M VND</Label>
              <Slider value={filters.priceRange} onValueChange={(value) => handleInputChange('priceRange', value)} max={50000000} min={1000000} step={1000000} className="w-full mt-2" />
              <div className="flex justify-between text-xs text-muted-foreground mt-1"><span>1M VND</span><span>50M+ VND</span></div>
            </div>
            <div>
              <Label className="mb-3 block">Features & Amenities</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {AMENITIES.map(({ id, label, icon: Icon }) => (
                  <Button key={id} variant={ (['has_moped_parking', 'is_beachfront', 'is_riverfront'].includes(id) ? (filters[id as keyof SearchFilters] as boolean) : filters.amenities.includes(id)) ? "secondary" : "outline"} className='justify-start gap-2' onClick={() => toggleAmenity(id)}>
                    <Icon className="w-4 h-4" /><span>{label}</span>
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