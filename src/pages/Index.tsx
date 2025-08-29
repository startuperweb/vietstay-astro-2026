import { useState } from 'react';
import Hero from '@/components/Hero';
import PropertySearch, { SearchFilters } from '@/components/PropertySearch';
import PropertyCard from '@/components/PropertyCard';
import { usePropertySearch } from '@/hooks/usePropertySearch';
import Features from '@/components/Features';
import Footer from '@/components/Footer';
import AIChat from '@/components/AIChat';
import { Loader2 } from 'lucide-react';

const Index = () => {
  const { properties, loading, searchProperties, loadMore, hasMore } = usePropertySearch();
  const [isSearching, setIsSearching] = useState(false);
  const [aiProperties, setAiProperties] = useState<any[]>([]);
  const [showAiResults, setShowAiResults] = useState(false);

  const handleSearch = async (filters: SearchFilters) => {
    setIsSearching(true);
    setShowAiResults(false); // Hide AI results when doing manual search
    try {
      await searchProperties(filters);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAIPropertiesFound = (properties: any[]) => {
    setAiProperties(properties);
    setShowAiResults(true);
    // Scroll to results section
    setTimeout(() => {
      const resultsSection = document.getElementById('search-results');
      if (resultsSection) {
        resultsSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const displayProperties = showAiResults ? aiProperties : properties;

  return (
    <main>
      <Hero 
        onAIPropertiesFound={handleAIPropertiesFound} 
        onSearch={handleSearch}
        isSearchLoading={isSearching}
      />
      
      {/* Search Section */}
      <section className="py-16 bg-gradient-subtle">
        <div className="container mx-auto px-4">
          {/* Results */}
          <div id="search-results">
            {/* Advanced Filters */}
            <div className="max-w-4xl mx-auto mb-12">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-foreground mb-4">
                  Advanced Filters
                </h2>
                <p className="text-muted-foreground">
                  Refine your search with detailed filters
                </p>
              </div>
              <PropertySearch onSearch={handleSearch} isLoading={isSearching} />
            </div>
            {loading || isSearching ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground">Loading properties...</p>
              </div>
            ) : displayProperties.length === 0 ? (
              <div className="text-center py-12">
                <h3 className="text-lg font-semibold mb-2">No properties found</h3>
                <p className="text-muted-foreground">
                  Try adjusting your search criteria or browse all available properties
                </p>
              </div>
            ) : (
              <>
                <div className="text-center mb-8">
                  <p className="text-muted-foreground">
                    {showAiResults ? 'AI found' : 'Showing'} {displayProperties.length} propert{displayProperties.length === 1 ? 'y' : 'ies'}
                    {showAiResults && (
                      <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                        AI Search Results
                      </span>
                    )}
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
                  {displayProperties.map((property) => (
                    <PropertyCard key={property.id} property={property} />
                  ))}
                </div>

                {!showAiResults && hasMore && (
                  <div className="text-center">
                    <button
                      onClick={loadMore}
                      className="px-8 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                    >
                      Load More Properties
                    </button>
                  </div>
                )}
                
                {showAiResults && (
                  <div className="text-center">
                    <button
                      onClick={() => setShowAiResults(false)}
                      className="px-8 py-3 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors"
                    >
                      View All Properties
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <Features />
      <Footer />
      <AIChat onPropertiesFound={handleAIPropertiesFound} />
    </main>
  );
};

export default Index;
