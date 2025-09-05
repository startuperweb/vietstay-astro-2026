import { useState, useEffect } from 'react';
import Hero from "@/components/Hero";
import PropertySearch, { SearchFilters } from "@/components/PropertySearch";
import PropertyGrid from "@/components/PropertyGrid";
import Features from "@/components/Features";
import Footer from "@/components/Footer";
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const Index = () => {
  const [properties, setProperties] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const fetchFeaturedProperties = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('properties')
          .select('*, property_images(*)')
          .eq('is_featured', true)
          .eq('status', 'available')
          .order('created_at', { ascending: false });

        if (error) throw error;
        setProperties(data);
      } catch (error) {
        console.error('Error fetching featured properties:', error);
        toast.error('Failed to load featured properties.');
      } finally {
        setLoading(false);
      }
    };

    if (!properties) {
      fetchFeaturedProperties();
    }
  }, []); // Run only on initial mount

  const handleAIPropertiesFound = (aiProperties: any[]) => {
    setProperties(aiProperties);
  };

  const handleSearch = async (filters: SearchFilters) => {
    setIsSearching(true);
    setLoading(true);
    try {
      let query = supabase
        .from('properties')
        .select('*, property_images(*)');

      if (filters.query) {
        query = query.ilike('title', `%${filters.query}%`);
      }
      if (filters.city && filters.city !== 'Both Cities') {
        query = query.eq('city', filters.city);
      }
      if (filters.area && filters.area !== 'All Areas' && !filters.area.includes('All of')) {
        query = query.eq('area', filters.area);
      }
      if (filters.priceRange) {
        query = query.gte('monthly_rent_usd', filters.priceRange[0]);
        query = query.lte('monthly_rent_usd', filters.priceRange[1]);
      }
      if (filters.bedrooms && filters.bedrooms !== 'Any') {
        if (filters.bedrooms === '4+') {
          query = query.gte('bedrooms', 4);
        } else {
          query = query.eq('bedrooms', parseInt(filters.bedrooms, 10));
        }
      }
      if (filters.bathrooms && filters.bathrooms !== 'Any') {
        if (filters.bathrooms === '3+') {
          query = query.gte('bathrooms', 3);
        } else {
          query = query.eq('bathrooms', parseInt(filters.bathrooms, 10));
        }
      }
      if (filters.amenities && filters.amenities.length > 0) {
        filters.amenities.forEach(amenity => {
          query = query.eq(amenity, true);
        });
      }

      const { data, error } = await query
        .eq('status', 'available')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProperties(data);
      toast.success(`${data.length} properties found.`);

    } catch (error: any) {
      console.error('Error searching properties:', error);
      toast.error('Failed to search for properties.', { description: error.message });
    } finally {
      setIsSearching(false);
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">
        <Hero onAIPropertiesFound={handleAIPropertiesFound} />
        <section className="py-12 md:py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold tracking-tight">Find Your Perfect Property</h2>
              <p className="text-muted-foreground mt-2 max-w-2xl mx-auto">Search through our curated selection of apartments in Vietnam's most beautiful cities</p>
            </div>
            <PropertySearch onSearch={handleSearch} isLoading={isSearching} />
          </div>
        </section>
        <PropertyGrid properties={properties} loading={loading} source="home" />
        <Features />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
