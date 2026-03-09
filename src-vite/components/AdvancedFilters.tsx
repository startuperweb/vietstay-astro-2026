import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { X, Filter, Bookmark } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface AdvancedFiltersProps {
  onFiltersChange: (filters: any) => void;
  initialFilters?: any;
}

interface SavedSearch {
  id: string;
  name: string;
  search_criteria: any;
}

const AdvancedFilters: React.FC<AdvancedFiltersProps> = ({ onFiltersChange, initialFilters = {} }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [saveSearchName, setSaveSearchName] = useState('');
  
  const [filters, setFilters] = useState({
    priceRange: initialFilters.priceRange || [0, 2000],
    bedrooms: initialFilters.bedrooms || 'any',
    bathrooms: initialFilters.bathrooms || 'any',
    city: initialFilters.city || 'all',
    area: initialFilters.area || '',
    amenities: initialFilters.amenities || [],
    propertyType: initialFilters.propertyType || '',
    ...initialFilters
  });

  const amenitiesList = [
    { id: 'has_air_conditioning', label: 'Air Conditioning' },
    { id: 'has_kitchen', label: 'Kitchen' },
    { id: 'has_washing_machine', label: 'Washing Machine' },
    { id: 'has_balcony', label: 'Balcony' },
    { id: 'has_parking', label: 'Parking' },
    { id: 'has_elevator', label: 'Elevator' },
    { id: 'has_pool', label: 'Swimming Pool' },
    { id: 'has_gym', label: 'Gym' },
    { id: 'has_tv', label: 'TV' },
    { id: 'is_furnished', label: 'Furnished' }
  ];

  const cities = [
    { value: 'ho_chi_minh', label: 'Ho Chi Minh City' },
    { value: 'hanoi', label: 'Hanoi' },
    { value: 'da_nang', label: 'Da Nang' },
    { value: 'hoi_an', label: 'Hoi An' },
    { value: 'nha_trang', label: 'Nha Trang' }
  ];

  React.useEffect(() => {
    if (user) {
      fetchSavedSearches();
    }
  }, [user]);

  const fetchSavedSearches = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('saved_searches')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching saved searches:', error);
    } else {
      setSavedSearches(data || []);
    }
  };

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleAmenityChange = (amenityId: string, checked: boolean) => {
    const newAmenities = checked 
      ? [...filters.amenities, amenityId]
      : filters.amenities.filter((id: string) => id !== amenityId);
    
    handleFilterChange('amenities', newAmenities);
  };

  const clearFilters = () => {
    const clearedFilters = {
      priceRange: [0, 2000],
      bedrooms: 'any',
      bathrooms: 'any',
      city: 'all',
      area: '',
      amenities: [],
      propertyType: ''
    };
    setFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  const saveSearch = async () => {
    if (!user || !saveSearchName.trim()) return;

    const { error } = await supabase
      .from('saved_searches')
      .insert({
        user_id: user.id,
        name: saveSearchName,
        search_criteria: filters
      });

    if (error) {
      toast.error('Failed to save search');
    } else {
      toast.success('Search saved successfully!');
      setSaveSearchName('');
      fetchSavedSearches();
    }
  };

  const loadSavedSearch = (search: SavedSearch) => {
    setFilters(search.search_criteria);
    onFiltersChange(search.search_criteria);
    toast.success(`Loaded search: ${search.name}`);
  };

  const deleteSavedSearch = async (searchId: string) => {
    const { error } = await supabase
      .from('saved_searches')
      .delete()
      .eq('id', searchId);

    if (error) {
      toast.error('Failed to delete saved search');
    } else {
      toast.success('Saved search deleted');
      fetchSavedSearches();
    }
  };

  return (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2"
      >
        <Filter className="h-4 w-4" />
        Advanced Filters
        {Object.values(filters).some(value => 
          Array.isArray(value) ? value.length > 0 : value !== '' && !(Array.isArray(value) && value[0] === 0 && value[1] === 2000)
        ) && (
          <Badge variant="secondary" className="ml-2">
            Active
          </Badge>
        )}
      </Button>

      {isOpen && (
        <Card className="absolute top-12 right-0 w-96 z-50 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg">Advanced Filters</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Price Range */}
            <div className="space-y-2">
              <Label>Price Range (USD/month)</Label>
              <Slider
                value={filters.priceRange}
                onValueChange={(value) => handleFilterChange('priceRange', value)}
                max={2000}
                step={50}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>${filters.priceRange[0]}</span>
                <span>${filters.priceRange[1]}</span>
              </div>
            </div>

            {/* Location */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>City</Label>
                <Select value={filters.city} onValueChange={(value) => handleFilterChange('city', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any city" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any city</SelectItem>
                    {cities.map(city => (
                      <SelectItem key={city.value} value={city.value}>
                        {city.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Area</Label>
                <Input
                  placeholder="e.g. District 1"
                  value={filters.area}
                  onChange={(e) => handleFilterChange('area', e.target.value)}
                />
              </div>
            </div>

            {/* Bedrooms & Bathrooms */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Bedrooms</Label>
                <Select value={filters.bedrooms} onValueChange={(value) => handleFilterChange('bedrooms', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="1">1+</SelectItem>
                    <SelectItem value="2">2+</SelectItem>
                    <SelectItem value="3">3+</SelectItem>
                    <SelectItem value="4">4+</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Bathrooms</Label>
                <Select value={filters.bathrooms} onValueChange={(value) => handleFilterChange('bathrooms', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Any" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any</SelectItem>
                    <SelectItem value="1">1+</SelectItem>
                    <SelectItem value="2">2+</SelectItem>
                    <SelectItem value="3">3+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Amenities */}
            <div className="space-y-2">
              <Label>Amenities</Label>
              <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                {amenitiesList.map(amenity => (
                  <div key={amenity.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={amenity.id}
                      checked={filters.amenities.includes(amenity.id)}
                      onCheckedChange={(checked) => handleAmenityChange(amenity.id, checked as boolean)}
                    />
                    <Label 
                      htmlFor={amenity.id}
                      className="text-sm font-normal cursor-pointer"
                    >
                      {amenity.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Saved Searches */}
            {user && savedSearches.length > 0 && (
              <div className="space-y-2">
                <Label>Saved Searches</Label>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {savedSearches.map(search => (
                    <div key={search.id} className="flex items-center justify-between p-2 rounded border">
                      <button
                        onClick={() => loadSavedSearch(search)}
                        className="text-sm text-left flex-1 hover:text-primary"
                      >
                        {search.name}
                      </button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteSavedSearch(search.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Save Search */}
            {user && (
              <div className="space-y-2">
                <Label>Save Current Search</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Search name"
                    value={saveSearchName}
                    onChange={(e) => setSaveSearchName(e.target.value)}
                  />
                  <Button onClick={saveSearch} size="icon" disabled={!saveSearchName.trim()}>
                    <Bookmark className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={clearFilters}>
                Clear All
              </Button>
              <Button onClick={() => setIsOpen(false)}>
                Apply Filters
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AdvancedFilters;