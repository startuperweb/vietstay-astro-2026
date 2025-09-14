import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Hero from "@/components/Hero";
import PropertySearch, { SearchFilters } from "@/components/PropertySearch";
import PropertyGrid from "@/components/PropertyGrid";
import Features from "@/components/Features";
import Footer from "@/components/Footer";
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const Index = () => {
  const navigate = useNavigate();
  const [featuredProperties, setFeaturedProperties] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeaturedProperties = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('properties')
          .select('*, property_images(*)')
          .eq('is_featured', true)
          .in('status', ['available', 'available_from'])
          .order('created_at', { ascending: false });

        if (error) throw error;
        setFeaturedProperties(data);
      } catch (error) {
        console.error('Error fetching featured properties:', error);
        toast.error('Failed to load featured properties.');
      } finally {
        setLoading(false);
      }
    };

    fetchFeaturedProperties();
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
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">
        <Hero />
        <section className="py-12 md:py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold tracking-tight">Find Your Perfect Property</h2>
              <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">Search through our curated selection of apartments in Vietnam's most beautiful cities</p>
            </div>
            <PropertySearch onSearch={handleSearch} isLoading={false} />
          </div>
        </section>
        <PropertyGrid properties={featuredProperties} loading={loading} source="home" />
        <Features />
      </main>
      <Footer />
    </div>
  );
};

export default Index;