import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Hero from "@/components/Hero";
import PropertySearch, { SearchFilters } from "@/components/PropertySearch";
import PropertyGrid from "@/components/PropertyGrid";
import FeaturedGrid from "@/components/FeaturedGrid";
import NewArrivals from "@/components/NewArrivals";
import Features from "@/components/Features";
import Footer from "@/components/Footer";
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const Index = () => {
  const navigate = useNavigate();
  const [featuredProperties, setFeaturedProperties] = useState<any[] | null>(null);
  const [newArrivals, setNewArrivals] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProperties = async () => {
      setLoading(true);
      try {
        // Fetch Featured
        const { data: featuredData, error: featuredError } = await supabase
          .from('properties')
          .select('*, property_images(*)')
          .eq('is_featured', true)
          .in('status', ['available', 'available_from'])
          .order('created_at', { ascending: false })
          .limit(3);

        if (featuredError) throw featuredError;
        setFeaturedProperties(featuredData);

        // Fetch New Arrivals (Just latest available)
        const { data: newData, error: newError } = await supabase
          .from('properties')
          .select('*, property_images(*)')
          .in('status', ['available', 'available_from'])
          .order('created_at', { ascending: false })
          .limit(4);

        if (newError) throw newError;
        setNewArrivals(newData);

      } catch (error) {
        console.error('Error fetching properties:', error);
        toast.error('Failed to load properties.');
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  const handleSearch = (filters: SearchFilters) => {
    const searchParams = new URLSearchParams();

    // Serialize filters into URL parameters
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        if (Array.isArray(value)) {
          if (value.length > 0) {
            // For priceRange, join with a separator
            if (key === 'priceRange') {
              searchParams.append(key, value.join('-'));
            } else {
              searchParams.append(key, value.join(','));
            }
          }
        } else if (value instanceof Date) {
          searchParams.append(key, value.toISOString());
        } else if (typeof value === 'boolean') {
          searchParams.append(key, value.toString());
        }
        else {
          searchParams.append(key, value.toString());
        }
      }
    });

    // Add a flag to indicate it's a manual search
    searchParams.append('type', 'manual');

    // Navigate to the results page with the filters
    navigate(`/ai-results?${searchParams.toString()}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <main className="flex-1">
        <Hero />

        {/* Traditional Search Section */}
        <section className="relative z-10 container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto space-y-4 text-center mb-8">
            <h2 className="text-3xl md:text-5xl font-serif text-foreground mb-2">Find Your Perfect Property</h2>
            <p className="text-muted-foreground font-light max-w-2xl mx-auto">
              Search through our curated selection of apartments in Vietnam's most beautiful cities
            </p>
          </div>
          <PropertySearch onSearch={handleSearch} />
        </section>

        {/* Featured Section */}
        <div id="featured">
          <FeaturedGrid properties={featuredProperties || []} loading={loading} />
        </div>

        {/* New Arrivals Section */}
        <div id="new-arrivals">
          <NewArrivals properties={newArrivals || []} loading={loading} />
        </div>

        {/* Traditional Search Fallback Section - Optional if they want it visible on home still */}
        {/* Keeping it simple as per design request, but maybe a link or small section? 
            The design has search in Hero. We can hide the big PropertySearch block for now 
            or style it darker if needed. Let's omit it to match the clean luxury look, 
            as Hero has the main entry point. 
        */}

        <Features />
      </main>
      <Footer />
    </div>
  );
}; // End Component

export default Index;