import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ArrowLeft, Sparkles, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import PropertyCard from '@/components/PropertyCard';
import PropertySearch, { SearchFilters } from '@/components/PropertySearch';
import { usePropertySearch } from '@/hooks/usePropertySearch';
import { useAuth } from '@/hooks/useAuth';

// AIResults.tsx — add near the top (after imports)
const toUiFilters = (ai: any): Partial<SearchFilters> => {
  const p = ai || {};
  const amenityList = Array.isArray(p.p_amenities) ? p.p_amenities : [];
  const has = (id: string) => amenityList.includes(id);

  const uiAmenities = amenityList.filter((id: string) =>
    !['has_moped_parking', 'is_beachfront', 'is_riverfront'].includes(id)
  );

  return {
    query: p.p_query || '',
    city: p.p_city || 'All Cities',
    area: p.p_area || 'All Areas',
    ward: p.p_ward || 'All Wards',
    priceRange: [
      typeof p.p_min_price === 'number' ? p.p_min_price : 1000000,
      typeof p.p_max_price === 'number' ? p.p_max_price : 50000000
    ],
    bedrooms: typeof p.p_min_bedrooms === 'number' ? String(p.p_min_bedrooms) : 'Any',
    bathrooms: typeof p.p_min_bathrooms === 'number' ? String(p.p_min_bathrooms) : 'Any',
    amenities: uiAmenities,
    has_moped_parking: has('has_moped_parking'),
    is_beachfront: has('is_beachfront'),
    is_riverfront: has('is_riverfront'),
    wifi_speed: p.p_wifi_speed || 'Any',
    workspace_type: p.p_workspace_type || 'Any',
    checkIn: p.p_check_in ? new Date(p.p_check_in) : null,
    max_tenants: p.p_max_tenants ? String(p.p_max_tenants) : 'Any',
    min_rental_period: p.p_min_rental_period ? String(p.p_min_rental_period) : 'Any',
    guests: 1,
    checkOut: null
  };
};

const AIResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { properties: manualProperties, setProperties: setManualProperties, loading: manualLoading, searchProperties } = usePropertySearch();
  const { user } = useAuth();

  const [refineQuery, setRefineQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [aiProperties, setAiProperties] = useState<any[]>([]);
  const [aiUnderstanding, setAiUnderstanding] = useState<string>('');
  const [originalQuery, setOriginalQuery] = useState<string>('');
  const [isAiMode, setIsAiMode] = useState(true);
  const [aiExtractedFilters, setAiExtractedFilters] = useState<Partial<SearchFilters>>({});
  const [totalResults, setTotalResults] = useState<number | null>(null);
  
  const stableSearchParams = useMemo(() => searchParams.toString(), [searchParams]);

  const augmentPropertiesWithFavorites = useCallback(async (props: any[]) => {
    if (!user || props.length === 0) return props;
    const propertyIds = props.map(p => p.id);
    const { data: favorites, error } = await supabase
      .from('user_favorites')
      .select('property_id')
      .eq('user_id', user.id)
      .in('property_id', propertyIds);
    if (error) {
      console.error('Error fetching favorites for properties:', error);
      return props;
    }
    const favoritedPropertyIds = new Set(favorites?.map(f => f.property_id));
    return props.map(p => ({
      ...p,
      is_favorited: favoritedPropertyIds.has(p.id)
    }));
  }, [user]);

  const performAISearch = useCallback(async (query: string): Promise<{properties:any[]; understanding:string; filters:any}> => {
    if (!query) return { properties: [], understanding: '', filters: {} };
    setIsSearching(true);
    setAiProperties([]);
    try {
      const { data, error } = await supabase.functions.invoke('natural-language-search', { body: { query } });
      if (error) throw error;
  
      const augmentedProperties = await augmentPropertiesWithFavorites(data.properties || []);
      const uiFilters = toUiFilters(data.filters || {});
  
      setAiProperties(augmentedProperties);
      setAiUnderstanding(data.understanding || '');
      setOriginalQuery(query);
      setAiExtractedFilters(uiFilters);
  
      return { properties: augmentedProperties, understanding: data.understanding || '', filters: uiFilters };
    } catch (err:any) {
      console.error("Full AI Search Error:", err);
      const errorMessage = err.context?.error_message || err.message || 'An unexpected error occurred during the AI search.';
      toast.error("AI Search Failed", { description: errorMessage });
      return { properties: [], understanding: '', filters: {} };
    } finally {
      setIsSearching(false);
    }
  }, [augmentPropertiesWithFavorites]);

  const handleSearchWithCache = useCallback((query: string, type: 'ai' | 'manual', filters?: SearchFilters, searchResults?: any[], understanding?: string) => {
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set('query', query);
    newParams.set('type', type);

    if (type === 'manual' && filters) {
        Object.entries(filters).forEach(([key, value]) => {
            if (value && key !== 'query') {
                if (Array.isArray(value) && value.length > 0) newParams.set(key, value.join(','));
                else if (value instanceof Date) newParams.set(key, value.toISOString());
                else if (typeof value === 'boolean' || (typeof value !== 'object' && value.toString().length > 0)) newParams.set(key, value.toString());
            }
        });
    }

    if (searchResults) {
      const safeResults = btoa(encodeURIComponent(JSON.stringify(searchResults)));
      newParams.set('results', safeResults);
    }
    if (understanding) {
      newParams.set('understanding', understanding);
    }
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const query = searchParams.get('query') || '';
    const type = searchParams.get('type');
    const results = searchParams.get('results');

    setOriginalQuery(query);
    setIsAiMode(type === 'ai');
    setTotalResults(null); // Reset on new search

    if (results) {
      try {
        const decodedResults = JSON.parse(decodeURIComponent(atob(results)));
        if (type === 'ai') setAiProperties(decodedResults);
        else setManualProperties(decodedResults);
        
        setTotalResults(decodedResults.length);
        const understanding = searchParams.get('understanding');
        if (understanding) setAiUnderstanding(understanding);
        return;
      } catch (error) {
        console.error('Failed to parse results from URL', error);
      }
    }

    if (type === 'ai') {
        performAISearch(query).then(({ properties, understanding }) => {
          setTotalResults(properties.length);
          toast.success(`Found ${properties.length} properties matching your search.`);
          handleSearchWithCache(query, 'ai', undefined, properties, understanding);
        });
      } else {
      const filters: SearchFilters = {
        query: searchParams.get('query') || '',
        city: searchParams.get('city') || 'All Cities',
        area: searchParams.get('area') || 'All Areas',
        ward: searchParams.get('ward') || 'All Wards',
        priceRange: (searchParams.get('priceRange')?.split('-').map(Number) as [number, number]) || [1000000, 50000000],
        bedrooms: searchParams.get('bedrooms') || 'Any',
        bathrooms: searchParams.get('bathrooms') || 'Any',
        amenities: searchParams.get('amenities')?.split(',').filter(Boolean) || [],
        has_moped_parking: searchParams.get('has_moped_parking') === 'true',
        is_beachfront: searchParams.get('is_beachfront') === 'true',
        is_riverfront: searchParams.get('is_riverfront') === 'true',
        wifi_speed: searchParams.get('wifi_speed') || 'Any',
        workspace_type: searchParams.get('workspace_type') || 'Any',
        min_rental_period: searchParams.get('min_rental_period') || 'Any',
        checkIn: searchParams.get('checkIn') ? new Date(searchParams.get('checkIn')!) : null,
        checkOut: searchParams.get('checkOut') ? new Date(searchParams.get('checkOut')!) : null,
        guests: Number(searchParams.get('guests')) || 1,
        max_tenants: searchParams.get('max_tenants') || 'Any',
      };
      searchProperties(filters).then(searchResults => {
        setTotalResults(searchResults.length);
        toast.success(`Found ${searchResults.length} properties matching your filters.`);
        handleSearchWithCache(query, 'manual', filters, searchResults);
      });
    }
  }, [stableSearchParams]);

  const handleRefineSearch = async () => {
    if (!refineQuery.trim()) return;
    const combinedQuery = `${originalQuery} ${refineQuery}`;
    const { properties, understanding } = await performAISearch(combinedQuery);
    handleSearchWithCache(combinedQuery, 'ai', undefined, properties, understanding);
  };
  
  const handleNewSearch = async () => {
    if (!refineQuery.trim()) return;
    const { properties, understanding } = await performAISearch(refineQuery);
    handleSearchWithCache(refineQuery, 'ai', undefined, properties, understanding);
  };

  const handleRefineWithSuggestion = async (suggestion: string) => {
    const combinedQuery = `${originalQuery} ${suggestion}`;
    const { properties, understanding } = await performAISearch(combinedQuery);
    handleSearchWithCache(combinedQuery, 'ai', undefined, properties, understanding);
  };

  // The corrected handleManualSearch function
  const handleManualSearch = (filters: SearchFilters) => {
    // DO NOT MERGE the filters. A manual search is a new, clean search.
    // It should only use the filters passed from the PropertySearch component.
    searchProperties(filters).then(searchResults => {
      // The useEffect hook will handle the toast and result count when the URL updates.
      // The key is to cache the results with the correct, un-merged filters.
      handleSearchWithCache(filters.query, 'manual', filters, searchResults);
    });
  };
  
  const displayProperties = isAiMode ? aiProperties : manualProperties;
  const displayLoading = isSearching || manualLoading;

  return (
    <main className="min-h-screen bg-background">
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="flex items-center gap-2 mb-6"><ArrowLeft className="w-4 h-4" />Back to Home</Button>

          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2 mb-4"><Sparkles className="w-5 h-5 text-primary" /><h1 className="text-xl font-semibold">AI Search Results</h1></div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <Input placeholder={`Refine your search: "${originalQuery}"`} value={refineQuery} onChange={(e) => setRefineQuery(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleRefineSearch()} disabled={isSearching}/>
              <Button variant="outline" onClick={handleRefineSearch} disabled={isSearching || !refineQuery.trim()}>
                {isSearching ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Refining...</> : 'Refine'}
              </Button>
              <Button onClick={handleNewSearch} disabled={isSearching || !refineQuery.trim()}>
                {isSearching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Searching...
                  </>
                ) : (
                  'New Search'
                )}
              </Button>
            </div>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {[
                'Add balcony view', 'Near restaurants', 'Swimming pool', 'Under 10 million VND', 'Pet-friendly'
              ].map((suggestion) => (
                <Button key={suggestion} variant="ghost" size="sm" className="text-xs" onClick={() => handleRefineWithSuggestion(suggestion)} disabled={isSearching}>
                  + {suggestion}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {isAiMode && aiUnderstanding && (
        <div className="container mx-auto px-4 py-6">
            <div className="max-w-4xl mx-auto bg-primary/5 border border-primary/20 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2"><Info className="w-4 h-4 text-primary" /><span className="text-sm font-medium text-primary">AI understood:</span></div>
                <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">{aiUnderstanding}</span></p>
            </div>
        </div>
      )}

      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto mb-8">
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Or use traditional filters</h3>
              <PropertySearch onSearch={handleManualSearch} isLoading={manualLoading} initialFilters={{...aiExtractedFilters} as SearchFilters} />
            </div>
          </div>

          <div className="max-w-6xl mx-auto">
            {!displayLoading && totalResults !== null && (
              <div className="mb-6 text-center">
                <p className="text-lg text-muted-foreground">
                  Found <span className="font-bold text-foreground">{totalResults}</span> matching properties.
                </p>
              </div>
            )}
            {displayLoading ? (
              <div className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" /><p className="text-muted-foreground">Loading properties...</p></div>
            ) : displayProperties.length === 0 ? (
              <div className="text-center py-12"><h3 className="text-lg font-semibold mb-2">No properties found</h3><p className="text-muted-foreground">Try a different search or refinement.</p></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">{displayProperties.map((property) => (<PropertyCard key={property.id} property={property} source="ai-results" />))}</div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};

export default AIResults;
