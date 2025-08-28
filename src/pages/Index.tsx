import { useState } from 'react';
import Hero from '@/components/Hero';
import PropertySearch, { SearchFilters } from '@/components/PropertySearch';
import PropertyCard from '@/components/PropertyCard';
import { usePropertySearch } from '@/hooks/usePropertySearch';
import Features from '@/components/Features';
import Footer from '@/components/Footer';
import { Loader2 } from 'lucide-react';

const Index = () => {
  const { properties, loading, searchProperties, loadMore, hasMore } = usePropertySearch();
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (filters: SearchFilters) => {
    setIsSearching(true);
    try {
      await searchProperties(filters);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <main>
      <Hero />
      
      {/* Search Section */}
      <section className="py-16 bg-gradient-subtle">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-foreground mb-4">
              Find Your Perfect Property
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Search through our curated selection of apartments in Vietnam's most beautiful cities
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto mb-12">
            <PropertySearch onSearch={handleSearch} isLoading={isSearching} />
          </div>

          {/* Results */}
          {loading || isSearching ? (
            <div className="text-center py-12">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading properties...</p>
            </div>
          ) : properties.length === 0 ? (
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
                  Showing {properties.length} propert{properties.length === 1 ? 'y' : 'ies'}
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
                {properties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>

              {hasMore && (
                <div className="text-center">
                  <button
                    onClick={loadMore}
                    className="px-8 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
                  >
                    Load More Properties
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <Features />
      <Footer />
    </main>
  );
};

export default Index;
