import React, { useState, useEffect } from 'react';
import PropertyCard from './PropertyCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Filter, SortAsc, Search, ChevronDown, Loader2, Sparkles } from 'lucide-react';

interface Property {
  id: string;
  title: string;
  city: string;
  area: string | null;
  address: string;
  monthly_rent_usd: number;
  bedrooms: number;
  bathrooms: number;
  size_sqm: number | null;
  is_featured: boolean;
  has_pool: boolean;
  has_gym: boolean;
  has_parking: boolean;
  wifi_speed: string;
  workspace_type: string;
  is_airy: boolean;
  is_bright: boolean;
  has_balcony: boolean;
  is_furnished: boolean;
  property_images: Array<{
    image_url: string;
    alt_text: string | null;
  }>;
}

const PropertyGrid = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [filteredProperties, setFilteredProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiSearching, setAiSearching] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    city: '',
    minPrice: 50,
    maxPrice: 200,
    bedrooms: '',
    hasPool: false,
    hasGym: false,
    hasParking: false,
    wifiSpeed: '',
    workspaceType: '',
    isAiry: false,
    isFurnished: false
  });
  const [sortBy, setSortBy] = useState('featured');
  const { toast } = useToast();

  useEffect(() => {
    fetchProperties();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [properties, filters, sortBy]);

  const fetchProperties = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select(`
          *,
          property_images (
            image_url,
            alt_text
          )
        `)
        .eq('status', 'available')
        .order('is_featured', { ascending: false });

      if (error) throw error;
      setProperties(data || []);
    } catch (error) {
      console.error('Error fetching properties:', error);
      toast({
        title: "Error",
        description: "Failed to load properties",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...properties];

    // Apply filters
    if (filters.city) {
      filtered = filtered.filter(p => p.city === filters.city);
    }
    
    filtered = filtered.filter(p => 
      p.monthly_rent_usd >= filters.minPrice && 
      p.monthly_rent_usd <= filters.maxPrice
    );

    if (filters.bedrooms) {
      filtered = filtered.filter(p => p.bedrooms >= parseInt(filters.bedrooms));
    }

    if (filters.hasPool) {
      filtered = filtered.filter(p => p.has_pool);
    }

    if (filters.hasGym) {
      filtered = filtered.filter(p => p.has_gym);
    }

    if (filters.hasParking) {
      filtered = filtered.filter(p => p.has_parking);
    }

    if (filters.wifiSpeed) {
      filtered = filtered.filter(p => p.wifi_speed === filters.wifiSpeed);
    }

    if (filters.workspaceType) {
      filtered = filtered.filter(p => p.workspace_type === filters.workspaceType);
    }

    if (filters.isAiry) {
      filtered = filtered.filter(p => p.is_airy);
    }

    if (filters.isFurnished) {
      filtered = filtered.filter(p => p.is_furnished);
    }

    // Apply sorting
    switch (sortBy) {
      case 'price_low':
        filtered.sort((a, b) => a.monthly_rent_usd - b.monthly_rent_usd);
        break;
      case 'price_high':
        filtered.sort((a, b) => b.monthly_rent_usd - a.monthly_rent_usd);
        break;
      case 'bedrooms':
        filtered.sort((a, b) => b.bedrooms - a.bedrooms);
        break;
      case 'featured':
      default:
        filtered.sort((a, b) => {
          if (a.is_featured && !b.is_featured) return -1;
          if (!a.is_featured && b.is_featured) return 1;
          return 0;
        });
        break;
    }

    setFilteredProperties(filtered);
  };

  const handleAISearch = async () => {
    if (!searchQuery.trim()) return;
    
    setAiSearching(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('natural-language-search', {
        body: { query: searchQuery }
      });

      if (error) throw error;

      if (data.properties) {
        setFilteredProperties(data.properties);
        toast({
          title: "AI Search Complete",
          description: `Found ${data.properties.length} properties matching "${searchQuery}".`,
        });
      } else {
        // Fallback to simple text search
        const searchResults = properties.filter(p => 
          p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.area && p.area.toLowerCase().includes(searchQuery.toLowerCase()))
        );
        
        setFilteredProperties(searchResults);
        toast({
          title: "Search Complete",
          description: `Found ${searchResults.length} properties matching your criteria.`,
        });
      }
    } catch (error) {
      console.error('AI search error:', error);
      // Fallback to simple text search
      const searchResults = properties.filter(p => 
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.area && p.area.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      
      setFilteredProperties(searchResults);
      toast({
        title: "Search Complete",
        description: `Found ${searchResults.length} properties (fallback search used).`,
        variant: "destructive",
      });
    } finally {
      setAiSearching(false);
    }
  };

  const handleFiltersChange = (filters: any) => {
    setAppliedFilters(filters);
    // Apply filters to existing properties or search results
    const propertiesToFilter = searchResults.length > 0 ? searchResults : properties;
    const filtered = propertiesToFilter.filter(property => {
      // Price filter
      if (filters.priceRange && (property.monthly_rent_usd < filters.priceRange[0] || property.monthly_rent_usd > filters.priceRange[1])) {
        return false;
      }
      // Add more filter logic here as needed
      return true;
    });
    setProperties(filtered);
  };

  const resetFilters = () => {
    setFilters({
      city: '',
      minPrice: 50,
      maxPrice: 200,
      bedrooms: '',
      hasPool: false,
      hasGym: false,
      hasParking: false,
      wifiSpeed: '',
      workspaceType: '',
      isAiry: false,
      isFurnished: false
    });
    setSearchQuery('');
  };

  if (loading) {
    return (
      <section className="py-16 bg-gradient-subtle">
        <div className="container mx-auto px-4 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading properties...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-gradient-subtle">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Featured Properties
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover handpicked apartments in Vietnam's most beautiful cities
          </p>
        </div>

        {/* AI Search Bar */}
        <div className="max-w-2xl mx-auto mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Try: &quot;Airy apartment near beach with strong WiFi and workspace&quot;"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    onKeyPress={(e) => e.key === 'Enter' && handleAISearch()}
                  />
                </div>
                <Button 
                  onClick={handleAISearch}
                  disabled={aiSearching || !searchQuery.trim()}
                  className="bg-gradient-primary hover:opacity-90"
                >
                  {aiSearching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 space-y-4 sm:space-y-0">
            <div className="flex items-center space-x-4">
              <Collapsible open={showFilters} onOpenChange={setShowFilters}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="flex items-center space-x-2">
                    <Filter className="w-4 h-4" />
                    <span>Filters</span>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
              
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="featured">Featured First</SelectItem>
                  <SelectItem value="price_low">Price: Low to High</SelectItem>
                  <SelectItem value="price_high">Price: High to Low</SelectItem>
                  <SelectItem value="bedrooms">Most Bedrooms</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="text-sm text-muted-foreground">
              Showing {filteredProperties.length} of {properties.length} properties
            </div>
          </div>

          <Collapsible open={showFilters} onOpenChange={setShowFilters}>
            <CollapsibleContent>
              <Card>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {/* City Filter */}
                    <div>
                      <Label>City</Label>
                      <Select value={filters.city} onValueChange={(value) => 
                        setFilters(prev => ({ ...prev, city: value }))
                      }>
                        <SelectTrigger>
                          <SelectValue placeholder="All Cities" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">All Cities</SelectItem>
                          <SelectItem value="Da Nang">Da Nang</SelectItem>
                          <SelectItem value="Hanoi">Hanoi</SelectItem>
                          <SelectItem value="Ho Chi Minh City">Ho Chi Minh City</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Price Range */}
                    <div>
                      <Label>Price Range (USD)</Label>
                      <div className="mt-2">
                        <Slider
                          value={[filters.minPrice, filters.maxPrice]}
                          onValueChange={([min, max]) => 
                            setFilters(prev => ({ ...prev, minPrice: min, maxPrice: max }))
                          }
                          max={500}
                          min={50}
                          step={25}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-muted-foreground mt-1">
                          <span>${filters.minPrice}</span>
                          <span>${filters.maxPrice}</span>
                        </div>
                      </div>
                    </div>

                    {/* Bedrooms */}
                    <div>
                      <Label>Minimum Bedrooms</Label>
                      <Select value={filters.bedrooms} onValueChange={(value) => 
                        setFilters(prev => ({ ...prev, bedrooms: value }))
                      }>
                        <SelectTrigger>
                          <SelectValue placeholder="Any" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Any</SelectItem>
                          <SelectItem value="1">1+</SelectItem>
                          <SelectItem value="2">2+</SelectItem>
                          <SelectItem value="3">3+</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* WiFi Speed */}
                    <div>
                      <Label>WiFi Speed</Label>
                      <Select value={filters.wifiSpeed} onValueChange={(value) => 
                        setFilters(prev => ({ ...prev, wifiSpeed: value }))
                      }>
                        <SelectTrigger>
                          <SelectValue placeholder="Any Speed" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Any Speed</SelectItem>
                          <SelectItem value="fast">Fast</SelectItem>
                          <SelectItem value="fiber">Fiber</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex justify-end mt-4">
                    <Button variant="outline" onClick={resetFilters}>
                      Reset Filters
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Property Grid */}
        {filteredProperties.length === 0 ? (
          <div className="text-center py-12">
            <h3 className="text-lg font-semibold mb-2">No properties found</h3>
            <p className="text-muted-foreground mb-4">
              Try adjusting your filters or search criteria
            </p>
            <Button variant="outline" onClick={resetFilters}>
              Clear All Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PropertyGrid;