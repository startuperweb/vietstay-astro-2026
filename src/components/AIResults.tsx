import { AppProvider } from '@/components/SharedProvider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Sparkles, Info, X, SearchX, Map as MapIcon, LayoutGrid } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import PropertyCard from '@/components/PropertyCard';
import PropertySearch from '@/components/PropertySearch';
import type { SearchFilters } from '@/components/PropertySearch';
import ResultsMap from '@/components/ResultsMap';
import { usePropertySearch } from '@/hooks/usePropertySearch';
import { useAuth } from '@/hooks/useAuth';
import type { Tables } from '@/integrations/supabase/types';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { format } from 'date-fns';
import { useStore } from '@nanostores/react';
import { $favoriteIds } from '@/store/favoritesStore';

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
    has_moped_parking: !!p.p_has_moped_parking,
    is_beachfront: !!p.p_is_beachfront,
    is_riverfront: !!p.p_is_riverfront,
    wifi_speed: p.p_wifi_speed || 'Any',
    workspace_type: p.p_workspace_type || 'Any',
    checkIn: p.p_check_in ? new Date(p.p_check_in) : null,
    max_tenants: p.p_max_tenants ? String(p.p_max_tenants) : 'Any',
    min_rental_period: p.p_min_rental_period ? String(p.p_min_rental_period) : 'Any',
    guests: 1,
    checkOut: null
  };
};

const formatPrice = (price: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(price);
};

const AMENITY_LABELS: Record<string, string> = {
  is_furnished: 'Furnished',
  has_kitchen: 'Kitchen',
  has_air_conditioning: 'AC',
  has_balcony: 'Balcony',
  has_pool: 'Pool',
  has_gym: 'Gym',
  has_parking: 'Parking',
  has_moped_parking: 'Moped Parking',
  has_elevator: 'Elevator',
  has_washing_machine: 'Washer',
  has_tv: 'TV',
  is_serviced: 'Serviced',
  is_pet_friendly: 'Pet Friendly',
  is_beachfront: 'Beachfront',
  is_riverfront: 'Riverfront',
  is_airy: 'Airy',
  is_bright: 'Bright',
};

// Helper to format unknown keys nicely (e.g. is_luxurious -> Is Luxurious)
const formatLabel = (key: string) => {
  if (AMENITY_LABELS[key]) return AMENITY_LABELS[key];
  return key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};



const AIResultsContent = ({ hideSearch }: { hideSearch?: boolean }) => {
  useEffect(() => {
    console.log("AIResultsContent: MOUNTED");
    return () => console.log("AIResultsContent: UNMOUNTED");
  }, []);

  const [searchParams, setSearchParams] = useState(typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams());
  const navigate = (path: string) => {
    window.location.href = path;
  };
  const location = typeof window !== 'undefined' ? window.location : { pathname: '', search: '', state: {} } as any;
  const { properties: manualProperties, setProperties: setManualProperties, loading: manualLoading, searchProperties } = usePropertySearch();
  const { user, loading: authLoading } = useAuth();

  const [refineQuery, setRefineQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [aiProperties, setAiProperties] = useState<any[]>([]);
  const [aiUnderstanding, setAiUnderstanding] = useState<string>('');
  const [originalQuery, setOriginalQuery] = useState<string>('');
  const [isAiMode, setIsAiMode] = useState(true);
  const [isRefining, setIsRefining] = useState(false);
  const [isSearchingNew, setIsSearchingNew] = useState(false);
  const [visibleCount, setVisibleCount] = useState(9);
  const [aiExtractedFilters, setAiExtractedFilters] = useState<Partial<SearchFilters>>({});
  const [isMapView, setIsMapView] = useState(false);
  const [mapState, setMapState] = useState<{ center: [number, number], zoom: number } | null>(null);
  const [totalResults, setTotalResults] = useState<number | null>(null);
  const [aiReasoning, setAiReasoning] = useState<{ perfect_match_count: number; summary: string } | null>(null);
  const favoriteIds = useStore($favoriteIds);
  const lastSearchTriggeredRef = useRef<string | null>(null);
  const resultsListRef = useRef<HTMLDivElement>(null);

  const updateSearchCache = useCallback((updates: any) => {
    const searchId = searchParams.get('searchId');
    if (!searchId) return;
    const cacheKey = `search_${searchId}`;
    const cachedDataStr = sessionStorage.getItem(cacheKey);
    if (cachedDataStr) {
      try {
        const cachedData = JSON.parse(cachedDataStr);
        const newData = { ...cachedData, ...updates };
        sessionStorage.setItem(cacheKey, JSON.stringify(newData));
      } catch (e) {
        console.error("Failed to update cache", e);
      }
    }
  }, [searchParams]);

  const toggleMapView = (view: boolean) => {
    setIsMapView(view);
    updateSearchCache({ isMapView: view });
  };

  const handleMapChange = useCallback((center: [number, number], zoom: number) => {
    setMapState({ center, zoom });
    updateSearchCache({ mapCenter: center, mapZoom: zoom });
  }, [updateSearchCache]);

  const handleMarkerClick = useCallback((id: string) => {
    console.log("Marker clicked:", id);
  }, []);

  const mapProperties = useMemo(() => {
    const displayProperties = isAiMode ? aiProperties : manualProperties;
    return displayProperties.map((prop, index) => ({
      ...prop,
      isPerfectMatch: isAiMode && aiReasoning && index < aiReasoning.perfect_match_count,
      isFavorited: favoriteIds.has(prop.id)
    }));
  }, [aiProperties, manualProperties, isAiMode, aiReasoning, favoriteIds]);

  // Handle custom event from map popups
  useEffect(() => {
    const handleViewProperty = (e: any) => {
      const propertyId = e.detail;
      navigate(`/property/${propertyId}`);
    };

    window.addEventListener('viewProperty', handleViewProperty);
    return () => window.removeEventListener('viewProperty', handleViewProperty);
  }, [navigate]);

  useEffect(() => {
    console.log("Current AI Reasoning State:", aiReasoning);
  }, [aiReasoning]);

  const showResultToast = useCallback((count: number) => {
    toast.success(`Found ${count} propert${count === 1 ? 'y' : 'ies'}`, {
      description: `Matching your ${isAiMode ? 'AI' : 'manual'} search criteria.`,
      icon: <Sparkles className="h-5 w-5 text-primary" />,
      duration: 5000,
    });
  }, [isAiMode]);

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

  const performAISearch = useCallback(async (query: string, loadingSetter?: (val: boolean) => void): Promise<{ properties: any[]; understanding: string; filters: any; reasoning?: any }> => {
    if (!query) return { properties: [], understanding: '', filters: {} };
    if (loadingSetter) loadingSetter(true);
    else setIsSearching(true);
    
    setAiProperties([]);
    setVisibleCount(9); // Reset pagination on search
    try {
      const { data, error } = await supabase.functions.invoke('natural-language-search', {
        method: 'POST',
        body: { query }
      });
      if (error) throw error;

      console.log("AI Search Raw Data:", data);

      const augmentedProperties = await augmentPropertiesWithFavorites(data.properties || []);
      const uiFilters = toUiFilters(data.filters || {});

      setAiProperties(augmentedProperties);
      setAiUnderstanding(data.understanding || '');
      setOriginalQuery(query);
      setAiExtractedFilters(uiFilters);

      const reasoning = data.reasoning || {
        perfect_match_count: augmentedProperties.length,
        summary: "I found some great properties that match your request."
      };

      console.log("Setting AI Reasoning State:", reasoning);
      setAiReasoning(reasoning);

      return {
        properties: augmentedProperties,
        understanding: data.understanding || '',
        filters: uiFilters,
        reasoning: reasoning
      };
    } catch (err: any) {
      console.error("Full AI Search Error Object:", err);
      if (err.context) {
        try {
          const body = await err.context.json();
          console.error("AI Search Error Body:", body);
        } catch (e) {
          console.error("Could not parse error body as JSON");
        }
      }

      const errorMessage = err.message || 'An unexpected error occurred during the AI search.';

      toast.error("AI Search Failed", {
        description: `${errorMessage}. Please check the console for details or try again.`,
        duration: 8000
      });
      return { properties: [], understanding: '', filters: {} };
    } finally {
      if (loadingSetter) loadingSetter(false);
      else setIsSearching(false);
    }
  }, [augmentPropertiesWithFavorites]);

  const handleSearchWithCache = useCallback((query: string, type: 'ai' | 'manual', filters?: SearchFilters, searchResults?: any[], understanding?: string, reasoning?: any, viewState?: { isMapView?: boolean, mapCenter?: [number, number], mapZoom?: number }) => {
    const newParams = new URLSearchParams(searchParams.toString());
    const searchId = crypto.randomUUID();

    try {
      const cacheData = {
        query,
        type,
        filters,
        results: searchResults,
        understanding: type === 'manual' ? null : understanding,
        reasoning: type === 'manual' ? null : (reasoning || aiReasoning),
        timestamp: Date.now(),
        ...(viewState || {})
      };
      sessionStorage.setItem(`search_${searchId}`, JSON.stringify(cacheData));

      newParams.delete('results');
      newParams.delete('query');
      newParams.set('searchId', searchId);
      newParams.set('type', type);

      // Persist filters to URL for shareability and timezone fix (YYYY-MM-DD)
      if (filters) {
        if (filters.city && filters.city !== 'All Cities') newParams.set('city', filters.city);
        if (filters.area && filters.area !== 'All Areas') newParams.set('area', filters.area);
        if (filters.ward && filters.ward !== 'All Wards') newParams.set('ward', filters.ward);
        if (filters.checkIn) newParams.set('checkIn', format(filters.checkIn, 'yyyy-MM-dd'));
        if (filters.checkOut) newParams.set('checkOut', format(filters.checkOut, 'yyyy-MM-dd'));
      }

      setSearchParams(newParams);
      window.history.replaceState({ searchId }, '', '?' + newParams.toString());
    } catch (e) {
      console.error("Failed to save search to session storage", e);
    }
  }, [searchParams, aiReasoning, isMapView]);

  const handleManualSearch = (filters: SearchFilters) => {
    setAiExtractedFilters(filters);
    setVisibleCount(9); // Reset pagination
    setIsAiMode(false);
    setAiReasoning(null);
    setAiUnderstanding('');
    searchProperties(filters).then(searchResults => {
      setMapState(null); // Reset bounds
      handleSearchWithCache(filters.query, 'manual', filters, searchResults, undefined, null, { isMapView });
      setManualProperties(searchResults);
      showResultToast(searchResults.length);
    });
  };

  const handleRemoveFilter = (key: keyof SearchFilters, value?: string) => {
    const newFilters = { ...aiExtractedFilters } as SearchFilters;

    if (key === 'amenities' && value) {
      newFilters.amenities = newFilters.amenities.filter(a => a !== value);
    } else if (key === 'priceRange') {
      newFilters.priceRange = [1000000, 50000000];
    } else if (typeof newFilters[key] === 'boolean') {
      (newFilters as any)[key] = false;
    } else if (key === 'bedrooms' || key === 'bathrooms' || key === 'wifi_speed' || key === 'workspace_type' || key === 'max_tenants' || key === 'min_rental_period') {
      (newFilters as any)[key] = 'Any';
    } else if (key === 'city') {
      newFilters.city = 'All Cities';
      newFilters.ward = 'All Wards';
    } else if (key === 'area') {
      newFilters.area = 'All Areas';
    } else if (key === 'ward') {
      newFilters.ward = 'All Wards';
    }

    handleManualSearch(newFilters);
  };

  useEffect(() => {
    const searchId = searchParams.get('searchId');
    const type = searchParams.get('type');
    const stateQuery = (location.state as any)?.query;
    const query = stateQuery || searchParams.get('query') || '';

    console.log("AIResults useEffect trigger:", { searchId, type, query, authLoading, user: !!user });

    if (searchId) {
      const cachedDataStr = sessionStorage.getItem(`search_${searchId}`);
      if (cachedDataStr) {
        try {
          const cachedData = JSON.parse(cachedDataStr);

          setOriginalQuery(cachedData.query);
          setIsAiMode(cachedData.type === 'ai');
          if (cachedData.type === 'ai') {
            setAiProperties(cachedData.results);
          } else {
            setManualProperties(cachedData.results);
          }
          setTotalResults(cachedData.results.length);
          if (cachedData.understanding) setAiUnderstanding(cachedData.understanding);
          if (cachedData.filters) setAiExtractedFilters(cachedData.filters);
          if (cachedData.reasoning) setAiReasoning(cachedData.reasoning);
          if (cachedData.isMapView !== undefined) setIsMapView(cachedData.isMapView);
          if (cachedData.mapCenter) setMapState({ center: cachedData.mapCenter, zoom: cachedData.mapZoom });

          return;
        } catch (e) {
          console.error("Failed to parse cached search data", e);
        }
      }
    }

    if (query || type === 'manual' || hideSearch) {
      /*
      // Redirect unauthenticated users if trying to search (fixing NEW-02)
      if (!user && !authLoading) {
        toast.info('Please log in to see search results.');
        navigate(`/auth?redirectTo=${encodeURIComponent(location.pathname + location.search)}`);
        return;
      } else if (!user && authLoading) {
        return; // Wait silently
      }
      */

      setOriginalQuery(query || '');
      setIsAiMode(type === 'ai');
      setTotalResults(null);

      if (type === 'ai') {
        const currentSearchHash = `ai_${query}_${searchId || ''}`;
        if (lastSearchTriggeredRef.current === currentSearchHash) return;
        lastSearchTriggeredRef.current = currentSearchHash;

        console.log("AIResults: Starting performAISearch for:", query);
        performAISearch(query).then(({ properties, understanding, reasoning }) => {
          setTotalResults(properties.length);
          showResultToast(properties.length);
          handleSearchWithCache(query, 'ai', undefined, properties, understanding, reasoning, { isMapView });
        });
      } else {
        const currentSearchHash = `manual_${stableSearchParams}_${hideSearch}`;
        if (lastSearchTriggeredRef.current === currentSearchHash) return;
        lastSearchTriggeredRef.current = currentSearchHash;

        const filters: SearchFilters = {
          query: query,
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
          checkIn: searchParams.get('checkIn') ? new Date(searchParams.get('checkIn')! + 'T00:00:00') : null,
          checkOut: searchParams.get('checkOut') ? new Date(searchParams.get('checkOut')! + 'T00:00:00') : null,
          guests: Number(searchParams.get('guests')) || 1,
          max_tenants: searchParams.get('max_tenants') || 'Any',
        };

        console.log("AIResults: Starting manual search with filters:", filters);
        searchProperties(filters).then(searchResults => {
          setTotalResults(searchResults.length);
          if (query || type === 'manual') showResultToast(searchResults.length);
          handleSearchWithCache(query || '', 'manual', filters, searchResults, undefined, undefined, { isMapView });
        }).catch(err => {
          console.error("Manual search error:", err);
          setTotalResults(0);
        });
      }
    }
    
    // Auto-scroll to results if on dedicated properties page
    if (hideSearch && resultsListRef.current) {
      setTimeout(() => {
        resultsListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [stableSearchParams, authLoading, user]);

  const handleRefineSearch = async () => {
    if (!refineQuery.trim()) return;
    const combinedQuery = `${originalQuery} ${refineQuery}`;
    const { properties, understanding, reasoning } = await performAISearch(combinedQuery, setIsRefining);
    showResultToast(properties.length);
    setMapState(null); // Reset bounds
    handleSearchWithCache(combinedQuery, 'ai', undefined, properties, understanding, reasoning, { isMapView });
    setRefineQuery('');
  };

  const handleNewSearch = async () => {
    if (!refineQuery.trim()) return;
    const { properties, understanding, reasoning } = await performAISearch(refineQuery, setIsSearchingNew);
    showResultToast(properties.length);
    setMapState(null); // Reset bounds
    handleSearchWithCache(refineQuery, 'ai', undefined, properties, understanding, reasoning, { isMapView });
    setRefineQuery('');
  };



  const displayProperties = isAiMode ? aiProperties : manualProperties;
  const displayLoading = isSearching || manualLoading;

  const renderFilterChips = () => {
    const chips = [];
    const f = aiExtractedFilters;
    if (!f) return null;

    if (f.city && f.city !== 'All Cities') chips.push({ key: 'city', label: `City: ${f.city}`, onRemove: () => handleRemoveFilter('city') });
    if (f.area && f.area !== 'All Areas') chips.push({ key: 'area', label: `Area: ${f.area}`, onRemove: () => handleRemoveFilter('area') });
    if (f.ward && f.ward !== 'All Wards') chips.push({ key: 'ward', label: `Ward: ${f.ward}`, onRemove: () => handleRemoveFilter('ward') });

    if (f.bedrooms && f.bedrooms !== 'Any') chips.push({ key: 'bedrooms', label: `${f.bedrooms} Bed+`, onRemove: () => handleRemoveFilter('bedrooms') });
    if (f.bathrooms && f.bathrooms !== 'Any') chips.push({ key: 'bathrooms', label: `${f.bathrooms} Bath+`, onRemove: () => handleRemoveFilter('bathrooms') });

    if (f.priceRange && (f.priceRange[0] !== 1000000 || f.priceRange[1] !== 50000000)) {
      chips.push({ key: 'priceRange', label: `${formatPrice(f.priceRange[0])} - ${formatPrice(f.priceRange[1])}`, onRemove: () => handleRemoveFilter('priceRange') });
    }

    if (f.wifi_speed && f.wifi_speed !== 'Any') chips.push({ key: 'wifi_speed', label: `WiFi: ${f.wifi_speed}`, onRemove: () => handleRemoveFilter('wifi_speed') });
    if (f.workspace_type && f.workspace_type !== 'Any') chips.push({ key: 'workspace_type', label: `Workspace: ${f.workspace_type}`, onRemove: () => handleRemoveFilter('workspace_type') });

    if (f.is_beachfront) chips.push({ key: 'is_beachfront', label: 'Beachfront', onRemove: () => handleRemoveFilter('is_beachfront') });
    if (f.is_riverfront) chips.push({ key: 'is_riverfront', label: 'Riverfront', onRemove: () => handleRemoveFilter('is_riverfront') });
    if (f.has_moped_parking) chips.push({ key: 'has_moped_parking', label: 'Moped Parking', onRemove: () => handleRemoveFilter('has_moped_parking') });

    f.amenities?.forEach(amenity => {
      // Use formatLabel here to ensure nice display for any key
      chips.push({ key: `amenity-${amenity}`, label: formatLabel(amenity), onRemove: () => handleRemoveFilter('amenities', amenity) });
    });

    if (chips.length === 0) return null;

    return (
      <div className="flex flex-wrap gap-2 mt-3">
        {chips.map((chip) => (
          <Badge key={chip.key} variant="secondary" className="px-3 py-1 text-sm font-normal flex items-center gap-2 border border-[#C5A065]/30">
            {chip.label}
            <button onClick={chip.onRemove} className="hover:bg-black/10 rounded-full p-0.5 transition-colors">
              <X className="w-3 h-3" />
            </button>
          </Badge>
        ))}
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-background">
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="flex items-center gap-2 mb-6 border border-[#C5A065]/30 hover:bg-[#C5A065]/10">
            <ArrowLeft className="w-4 h-4" />Back to Home
          </Button>

          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2 mb-4"><Sparkles className="w-5 h-5 text-primary" /><h1 className="text-xl font-semibold text-foreground">AI Search Results</h1></div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Input placeholder={`Refine your search: "${originalQuery}"`} value={refineQuery} onChange={(e) => setRefineQuery(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleRefineSearch()} disabled={isSearching || isRefining || isSearchingNew} />
              <Button variant="outline" onClick={handleRefineSearch} disabled={isSearching || isRefining || isSearchingNew || !refineQuery.trim()} className="border-[#C5A065]/50 hover:bg-[#C5A065]/10">
                {isRefining ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Refining...</> : 'Refine'}
              </Button>
              <Button onClick={handleNewSearch} disabled={isSearching || isRefining || isSearchingNew || !refineQuery.trim()} className="border-[#C5A065]/50 hover:bg-[#C5A065]/20">
                {isSearchingNew ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Searching...
                  </>
                ) : (
                  'New Search'
                )}
              </Button>
            </div>

          </div>
        </div>
      </section>

      {isAiMode && (aiUnderstanding || (aiExtractedFilters && Object.keys(aiExtractedFilters).length > 0) || aiReasoning) && (
        <div className="container mx-auto px-4 py-6">
          <div className="max-w-4xl mx-auto space-y-4">
            {/* AI Insight Card */}
            {aiReasoning && (
              <div className="bg-[#C5A065]/10 border border-[#C5A065]/30 rounded-lg p-5 animate-fade-in">
                <div className="flex items-center gap-3 mb-3">
                  <div className="bg-[#C5A065] p-1.5 rounded-full">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-lg font-serif font-medium text-[#C5A065] tracking-wide">Search Insight</h3>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl font-bold text-foreground">{aiReasoning.perfect_match_count}</span>
                      <span className="text-sm uppercase tracking-wider text-muted-foreground">
                        {aiReasoning.perfect_match_count === 1 ? 'Perfect Match' : 'Perfect Matches'}
                      </span>
                    </div>
                    {totalResults !== null && totalResults > aiReasoning.perfect_match_count && (
                      <div className="flex items-center gap-2 border-l border-border pl-4">
                        <span className="text-2xl font-bold text-muted-foreground">
                          {Math.max(0, totalResults - aiReasoning.perfect_match_count)}
                        </span>
                        <span className="text-sm uppercase tracking-wider text-muted-foreground">Relevant Suggestions</span>
                      </div>
                    )}
                  </div>

                  {aiReasoning.summary && (
                    <div className="flex gap-2 items-start bg-background/50 p-3 rounded border border-[#C5A065]/20">
                      <Info className="w-4 h-4 text-[#C5A065] mt-0.5 flex-shrink-0" />
                      <p className="text-sm italic leading-relaxed text-muted-foreground">
                        {String(aiReasoning.summary || '').replace(/^["']|["']$/g, '')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AI Understanding & Filters */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
              {aiUnderstanding && (
                <div className="mb-2">
                  <div className="flex items-center gap-2 mb-1">
                    <Info className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-primary">AI interpreted filters:</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{aiUnderstanding}</span>
                  </p>
                </div>
              )}
              {renderFilterChips()}
            </div>
          </div>
        </div>
      )}

      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto mb-8">
            <div className={`bg-card border border-border rounded-lg p-6 relative ${isSearching ? 'opacity-50 pointer-events-none' : ''}`}>
              {isSearching && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/20 backdrop-blur-[1px] rounded-lg">
                  <div className="bg-background/90 p-3 rounded-full shadow-lg border border-border">
                    <Loader2 className="w-5 h-5 text-primary animate-spin" />
                  </div>
                </div>
              )}
              <h3 className="text-lg font-semibold mb-4 text-foreground">Or use traditional filters</h3>
              <PropertySearch onSearch={handleManualSearch} isLoading={manualLoading || isSearching} initialFilters={{ ...aiExtractedFilters } as SearchFilters} />
            </div>
          </div>
          
          <div ref={resultsListRef} />
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4 relative">
          {(isSearchingNew || isRefining) && (
            <div className="absolute inset-0 z-20 flex pt-32 justify-center bg-background/40 backdrop-blur-sm rounded-xl mx-4 animate-in fade-in duration-200">
              <div className="flex flex-col items-center bg-card/95 border border-border p-6 rounded-2xl shadow-xl h-fit">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <h3 className="text-lg font-medium text-foreground">AI is finding the best matches...</h3>
                <p className="text-sm text-muted-foreground mt-2">Analyzing property descriptions and amenities.</p>
              </div>
            </div>
          )}
          <div className={`max-w-6xl mx-auto transition-opacity duration-300 ${(isSearchingNew || isRefining) ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
            <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
              {(displayLoading || isSearchingNew || isRefining) && (
                <div className="flex items-center gap-3 order-2 sm:order-1">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <p className="text-lg text-muted-foreground font-serif tracking-wide italic">AI is matching the best properties for you...</p>
                </div>
              )}
              {!displayLoading && !isSearchingNew && !isRefining && totalResults !== null && (
                <p className="text-lg text-muted-foreground order-2 sm:order-1">
                  Found <span className="font-bold text-foreground">{totalResults}</span> matching properties.
                </p>
              )}
              {!displayLoading && displayProperties.length > 0 && (
                <div className="flex items-center bg-muted/50 p-1 rounded-lg border border-border order-1 sm:order-2">
                  <Button
                    variant={isMapView ? "ghost" : "secondary"}
                    size="sm"
                    onClick={() => toggleMapView(false)}
                    className="flex items-center gap-2 h-8"
                  >
                    <LayoutGrid className="w-4 h-4" />
                    Grid
                  </Button>
                  <Button
                    variant={isMapView ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => toggleMapView(true)}
                    className="flex items-center gap-2 h-8"
                  >
                    <MapIcon className="w-4 h-4" />
                    Map
                  </Button>
                </div>
              )}
            </div>
            {displayLoading ? (
              <div className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" /><p className="text-muted-foreground">Loading properties...</p></div>
            ) : displayProperties.length === 0 ? (
              <div className="bg-card border border-dashed border-border rounded-xl p-8 text-center max-w-2xl mx-auto">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
                  <SearchX className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No exact matches found</h3>
                <p className="text-muted-foreground mb-6">
                  We couldn't find properties matching all your specific criteria.
                </p>
                <div className="bg-primary/5 rounded-lg p-4 text-left">
                  <p className="text-sm font-medium mb-2 text-primary">Suggestions to get more results:</p>
                  <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-4">
                    <li>Try removing specific filters (like "Pool" or "Gym") using the badges above.</li>
                    <li>Broaden your location (e.g., search "Da Nang" instead of a specific street).</li>
                    <li>Increase your price range slightly.</li>
                    <li>Search for core features (e.g., "2 bedroom apartment") and check descriptions for details like "quiet".</li>
                  </ul>
                </div>
                <Button variant="outline" className="mt-6 border-[#C5A065]/50 hover:bg-[#C5A065]/10" onClick={() => handleNewSearch()}>Start a New Search</Button>
              </div>
            ) : isMapView ? (
              <div className="w-full h-[600px] animate-fade-in">
                <ResultsMap
                  properties={mapProperties}
                  onMarkerClick={handleMarkerClick}
                  initialCenter={mapState?.center}
                  initialZoom={mapState?.zoom}
                  onMapChange={handleMapChange}
                />
              </div>
            ) : (
              <div className="space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {displayProperties.slice(0, visibleCount).map((property, index) => {
                    const isPerfectMatch = isAiMode && aiReasoning && index < aiReasoning.perfect_match_count;
                    return (
                      <PropertyCard
                        key={property.id}
                        property={property}
                        source="ai-results"
                        isPerfectMatch={isPerfectMatch || false}
                      />
                    );
                  })}
                </div>
                
                {displayProperties.length > visibleCount && (
                  <div className="flex justify-center mt-12">
                    <Button 
                      onClick={() => setVisibleCount(prev => prev + 9)}
                      variant="outline"
                      className="border-[#C5A065] text-[#C5A065] hover:bg-[#C5A065] hover:text-white px-8 h-12 rounded-none uppercase tracking-widest text-sm font-medium transition-all duration-300"
                    >
                      Load More Properties
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};

export default function AIResults({ hideSearch }: { hideSearch?: boolean }) {
  return (
    <AppProvider>
      <AIResultsContent hideSearch={hideSearch} />
    </AppProvider>
  );
}