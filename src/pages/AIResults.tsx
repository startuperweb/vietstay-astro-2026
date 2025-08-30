import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, ArrowLeft, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import PropertyCard from '@/components/PropertyCard';
import PropertySearch, { SearchFilters } from '@/components/PropertySearch';
import { usePropertySearch } from '@/hooks/usePropertySearch';

const AIResults = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { properties: hookProperties, loading: hookLoading, searchProperties } = usePropertySearch();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('query') || '');
  const [isSearching, setIsSearching] = useState(false);
  const [aiProperties, setAiProperties] = useState<any[]>([]);
  const [aiUnderstanding, setAiUnderstanding] = useState<string>('');
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [isAiMode, setIsAiMode] = useState(true); // Track which search mode we're in

  // Load initial results if query exists
  useEffect(() => {
    const query = searchParams.get('query');
    const propertiesData = searchParams.get('properties');
    const understanding = searchParams.get('understanding');
    
    if (query && propertiesData) {
      setSearchQuery(query);
      setAiProperties(JSON.parse(decodeURIComponent(propertiesData)));
      setAiUnderstanding(understanding || '');
      setSearchHistory([query]);
      setIsAiMode(true);
    }
  }, [searchParams]);

  const handleAISearch = async (query: string, isRefinement = false) => {
    if (!query.trim()) {
      toast.error('Please enter a search query');
      return;
    }

    setIsSearching(true);
    try {
      // For refinements, include previous context
      const searchContext = isRefinement && searchHistory.length > 0 
        ? `Previous search: "${searchHistory[searchHistory.length - 1]}". Now refine with: "${query}"`
        : query;

      const { data, error } = await supabase.functions.invoke('ai-chat', {
        body: { message: searchContext }
      });

      if (error) {
        console.error('AI search error:', error);
        toast.error('Failed to search properties');
        return;
      }

      if (data.properties && data.properties.length > 0) {
        setAiProperties(data.properties);
        setAiUnderstanding(data.response || query); // Use response field from AI
        setIsAiMode(true);
        
        // Update search history
        if (isRefinement) {
          setSearchHistory(prev => [...prev, query]);
        } else {
          setSearchHistory([query]);
        }
        
        toast.success(`Found ${data.properties.length} properties!`);
      } else {
        toast.info('No properties found matching your criteria. Try adjusting your search.');
        setAiProperties([]);
      }
    } catch (error) {
      console.error('Error calling AI search:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleRegularSearch = async (filters: SearchFilters) => {
    setIsSearching(true);
    setIsAiMode(false);
    setAiUnderstanding(''); // Clear AI understanding when using regular search
    try {
      await searchProperties(filters);
      toast.success('Search completed');
    } catch (error) {
      console.error('Regular search error:', error);
      toast.error('Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  // Determine which properties to display
  const displayProperties = isAiMode ? aiProperties : hookProperties;
  const displayLoading = isSearching || (hookLoading && !isAiMode);

  const handleRefinement = () => {
    handleAISearch(searchQuery, true);
  };

  const handleNewSearch = () => {
    handleAISearch(searchQuery, false);
  };

  return (
    <main className="min-h-screen bg-background">
      {/* AI Search Bar */}
      <section className="bg-gradient-to-r from-primary/10 to-secondary/10 border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center gap-4 mb-6">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-semibold">AI Search Results</h1>
            </div>
          </div>

          {/* AI Search Input */}
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <Input 
                placeholder="Refine your search or try something new..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !isSearching) {
                    handleRefinement();
                  }
                }}
                className="flex-1"
                disabled={isSearching}
              />
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  onClick={handleRefinement}
                  disabled={isSearching || !searchQuery.trim()}
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Refining...
                    </>
                  ) : (
                    'Refine'
                  )}
                </Button>
                <Button 
                  onClick={handleNewSearch}
                  disabled={isSearching || !searchQuery.trim()}
                >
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
            </div>

            {/* Quick Suggestions */}
            <div className="flex flex-wrap gap-2">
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
                    setSearchQuery(suggestion);
                    handleAISearch(suggestion, true);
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

      {/* AI Understanding & Results */}
      <section className="py-8">
        <div className="container mx-auto px-4">
          {/* AI Understanding Box */}
          {aiUnderstanding && (
            <div className="max-w-4xl mx-auto mb-8">
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-sm font-medium text-primary">AI understood:</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Showing apartments that match: <span className="font-medium text-foreground">{aiUnderstanding}</span>
                </p>
              </div>
            </div>
          )}

          {/* Regular Search Filters */}
          <div className="max-w-4xl mx-auto mb-8">
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Or use traditional filters</h3>
              <PropertySearch onSearch={handleRegularSearch} isLoading={isSearching} />
            </div>
          </div>

          {/* Results */}
          <div className="max-w-6xl mx-auto">
            {displayLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground">Searching properties...</p>
              </div>
            ) : displayProperties.length === 0 ? (
              <div className="text-center py-12">
                <h3 className="text-lg font-semibold mb-2">No properties found</h3>
                <p className="text-muted-foreground">
                  Try refining your search or use different criteria
                </p>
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
                    <PropertyCard key={property.id} property={property} />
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