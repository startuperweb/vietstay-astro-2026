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
  const [initialQuery, setInitialQuery] = useState('');
  const [isAiMode, setIsAiMode] = useState(true);

  useEffect(() => {
    const query = searchParams.get('query');
    const propertiesData = searchParams.get('properties');
    const understanding = searchParams.get('understanding');
    
    if (query && propertiesData) {
      try {
        setInitialQuery(query);
        setAiProperties(JSON.parse(decodeURIComponent(propertiesData)));
        setAiUnderstanding(understanding || '');
        setIsAiMode(true);
      } catch (e) {
        console.error("Failed to parse properties from URL", e);
        toast.error("Could not load search results from URL.");
        navigate('/');
      }
    }
  }, [searchParams, navigate]);

  const handleRefineSearch = async (query: string, isNewSearch = false) => {
    if (!query.trim()) {
      toast.error('Please enter a search query');
      return;
    }

    setIsSearching(true);
    try {
      let payload: { message: string; propertyIds?: string[] } = { message: query };
      
      if (!isNewSearch && aiProperties.length > 0) {
        payload.propertyIds = aiProperties.map(p => p.id);
      }

      const { data, error } = await supabase.functions.invoke('natural-language-search', {
        body: payload
      });

      if (error) throw error;

      if (data.properties) {
        setAiProperties(data.properties);
        setAiUnderstanding(data.understanding);
        setIsAiMode(true);
        setRefineQuery('');

        const newParams = new URLSearchParams();
        newParams.set('query', query);
        newParams.set('properties', encodeURIComponent(JSON.stringify(data.properties)));
        newParams.set('understanding', data.understanding);
        setSearchParams(newParams, { replace: true });
        
        toast.success(`Found ${data.properties.length} properties!`);
      } else {
        toast.info('No properties found matching your refinement.');
        setAiProperties([]);
      }
    } catch (err: any) {
      console.error('AI search error:', err);
      toast.error(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleManualSearch = async (filters: SearchFilters) => {
    setIsAiMode(false);
    searchProperties(filters);
  };

  const handleClearAIState = () => {
    setAiProperties([]);
    setAiUnderstanding('');
    setRefineQuery('');
    setInitialQuery('');
    setIsAiMode(false);
    setSearchParams({});
    navigate('/');
  };

  const displayProperties = isAiMode ? aiProperties : manualProperties;
  const displayLoading = isSearching || (!isAiMode && manualLoading);

  return (
    <main className="min-h-screen bg-background">
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleClearAIState}
              className="flex items-center gap-2 text-red-500 hover:bg-red-50"
            >
              <X className="w-4 h-4" />
              Clear AI Search
            </Button>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-semibold">AI Search Results</h1>
            </div>

            {aiUnderstanding && (
              <div className="max-w-4xl mx-auto mb-8">
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Info className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-primary">AI understood:</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{aiUnderstanding}</span>
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <Input 
                placeholder="Refine your search e.g., 'with a balcony' or 'under $800'"
                value={refineQuery}
                onChange={(e) => setRefineQuery(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !isSearching) handleRefineSearch(refineQuery);
                }}
                className="flex-1"
                disabled={isSearching}
              />
              <Button 
                variant="outline"
                onClick={() => handleRefineSearch(refineQuery)}
                disabled={isSearching || !refineQuery.trim()}
              >
                {isSearching ? (
                  <><Loader2 className="w-4 h-4 animate-spin mr-2" />Refining...</>
                ) : (
                  'Refine'
                )}
              </Button>
            </div>

            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {[
                'Add balcony view',
                'Near restaurants', 
                'Swimming pool',
                'Under $800/month',
                'Pet-friendly'
              ].map((suggestion) => (
                <Button 
                  key={suggestion}
                  variant="ghost" 
                  size="sm"
                  className="text-xs"
                  onClick={() => {
                    setRefineQuery(suggestion);
                    handleRefineSearch(suggestion);
                  }}
                  disabled={isSearching}
                >
                  + {suggestion}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto mb-8">
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Or use traditional filters</h3>
              <PropertySearch onSearch={handleManualSearch} isLoading={manualLoading} />
            </div>
          </div>

          <div className="max-w-6xl mx-auto">
            {displayLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground">Loading properties...</p>
              </div>
            ) : displayProperties.length === 0 ? (
              <div className="text-center py-12">
                <h3 className="text-lg font-semibold mb-2">No properties found</h3>
                <p className="text-muted-foreground">Try a different search or refinement.</p>
              </div>
            ) : (
              <>
                <div className="text-center mb-8">
                  <p className="text-muted-foreground">
                    Found {displayProperties.length} propert{displayProperties.length === 1 ? 'y' : 'ies'}
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {displayProperties.map((property) => (
                    <PropertyCard key={property.id} property={property} source="ai-results" />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
};

export default AIResults;
