import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ArrowLeft, Sparkles, Info, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import PropertyCard from '@/components/PropertyCard';
import PropertySearch, { SearchFilters } from '@/components/PropertySearch';
import { usePropertySearch } from '@/hooks/usePropertySearch';

const AIResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { properties: manualProperties, loading: manualLoading, searchProperties } = usePropertySearch();

  const [refineQuery, setRefineQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [aiProperties, setAiProperties] = useState<any[]>([]);
  const [aiUnderstanding, setAiUnderstanding] = useState<string>('');
  const [isAiMode, setIsAiMode] = useState(false); // Default to false

  useEffect(() => {
    const searchType = searchParams.get('type');
    
    // AI Search Path
    if (searchParams.get('properties')) {
      try {
        setAiProperties(JSON.parse(decodeURIComponent(searchParams.get('properties')!)));
        setAiUnderstanding(searchParams.get('understanding') || '');
        setIsAiMode(true);
      } catch (e) {
        console.error("Failed to parse AI properties from URL", e);
        toast.error("Could not load AI search results.");
        navigate('/');
      }
    } 
    // Manual Search Path
    else if (searchType === 'manual') {
      setIsAiMode(false);
      const filters: SearchFilters = {
        query: searchParams.get('query') || '',
        city: searchParams.get('city') || 'Both Cities',
        area: searchParams.get('area') || '',
        priceRange: (searchParams.get('priceRange')?.split('-').map(Number) as [number, number]) || [200, 2000],
        bedrooms: searchParams.get('bedrooms') || 'Any',
        bathrooms: searchParams.get('bathrooms') || 'Any',
        amenities: searchParams.get('amenities')?.split(',') || [],
        checkIn: searchParams.get('checkIn') ? new Date(searchParams.get('checkIn')!) : null,
        checkOut: searchParams.get('checkOut') ? new Date(searchParams.get('checkOut')!) : null,
        guests: Number(searchParams.get('guests')) || 1,
      };
      searchProperties(filters);
    }
  }, [searchParams, navigate, searchProperties]);

  const handleRefineSearch = async (query: string) => {
    if (!query.trim()) return;

    setIsSearching(true);
    try {
      const payload = {
        message: query,
        propertyIds: (isAiMode ? aiProperties : manualProperties).map(p => p.id)
      };

      const { data, error } = await supabase.functions.invoke('natural-language-search', { body: payload });
      if (error) throw error;
      
      const newParams = new URLSearchParams();
      newParams.set('properties', encodeURIComponent(JSON.stringify(data.properties || [])));
      newParams.set('understanding', data.understanding || `Refined results for: "${query}"`);
      setSearchParams(newParams);

    } catch (err: any) {
      toast.error(err.message || 'Failed to refine search.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleManualSearch = (filters: SearchFilters) => {
    const newParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        if (Array.isArray(value)) {
          if (value.length > 0) {
            newParams.append(key, key === 'priceRange' ? value.join('-') : value.join(','));
          }
        } else {
          newParams.append(key, value.toString());
        }
      }
    });
    newParams.append('type', 'manual');
    setSearchParams(newParams);
  };

  const displayProperties = isAiMode ? aiProperties : manualProperties;
  const displayLoading = isSearching || manualLoading;

  return (
    <main className="min-h-screen bg-background">
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="flex items-center gap-2 mb-6"><ArrowLeft className="w-4 h-4" />Back to Home</Button>

          <div className="max-w-4xl mx-auto">
            {isAiMode && (
              <>
                <div className="flex items-center gap-2 mb-4"><Sparkles className="w-5 h-5 text-primary" /><h1 className="text-xl font-semibold">AI Search Results</h1></div>
                {aiUnderstanding && (
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-8">
                    <div className="flex items-center gap-2 mb-2"><Info className="w-4 h-4 text-primary" /><span className="text-sm font-medium text-primary">AI understood:</span></div>
                    <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">{aiUnderstanding}</span></p>
                  </div>
                )}
              </>
            )}

            {!isAiMode && <h1 className="text-xl font-semibold mb-4">Search Results</h1>}
            
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <Input placeholder="Refine results... e.g., 'with a balcony' or 'under $800'" value={refineQuery} onChange={(e) => setRefineQuery(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleRefineSearch(refineQuery)} disabled={isSearching}/>
              <Button variant="outline" onClick={() => handleRefineSearch(refineQuery)} disabled={isSearching || !refineQuery.trim()}>{isSearching ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Refining...</> : 'Refine'}</Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto mb-8">
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Search Filters</h3>
              <PropertySearch onSearch={handleManualSearch} isLoading={manualLoading} />
            </div>
          </div>

          <div className="max-w-6xl mx-auto">
            {displayLoading ? (
              <div className="text-center py-12"><Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" /><p className="text-muted-foreground">Loading properties...</p></div>
            ) : displayProperties.length === 0 ? (
              <div className="text-center py-12"><h3 className="text-lg font-semibold mb-2">No properties found</h3><p className="text-muted-foreground">Try a different search or refinement.</p></div>
            ) : (
              <>
                <div className="text-center mb-8"><p className="text-muted-foreground">Found {displayProperties.length} propert{displayProperties.length === 1 ? 'y' : 'ies'}</p></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">{displayProperties.map((property) => (<PropertyCard key={property.id} property={property} source="ai-results" />))}</div>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};

export default AIResults;
