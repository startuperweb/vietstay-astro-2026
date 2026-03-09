import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Hero from "@/components/Hero";
import PropertySearch, { SearchFilters } from "@/components/PropertySearch";
import PropertyGrid from "@/components/PropertyGrid";
import FeaturedGrid from "@/components/FeaturedGrid";
import NewArrivals from "@/components/NewArrivals";
import Features from "@/components/Features";
import Footer from "@/components/Footer";
import GovernmentMap from "@/components/GovernmentMap";
import { MapPin } from 'lucide-react';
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
          .order('created_at', { ascending: false });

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

        {/* Explore by Area Section */}
        <section className="bg-black/5 py-24 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(197,160,101,0.05),transparent_70%)]" />
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-4xl mx-auto text-center mb-16 space-y-6">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#C5A065]/10 border border-[#C5A065]/20 text-[#C5A065] text-xs font-bold uppercase tracking-widest animate-fade-in">
                <MapPin className="w-3 h-3" /> Geographical Discovery
              </div>
              <h2 className="text-4xl md:text-6xl font-serif text-foreground leading-tight">Explore by Area</h2>
              <p className="text-muted-foreground font-light text-lg max-w-2xl mx-auto">
                Not sure about the name? Use our interactive reference map to discover the unique vibes of Da Nang's premier coastal and city-side districts.
              </p>
            </div>

            <div className="flex flex-col lg:flex-row items-center gap-12">
              <div className="flex-1 w-full animate-fade-in-up">
                <GovernmentMap />
              </div>

              <div className="flex-1 max-w-xl space-y-12 animate-fade-in-up delay-200">
                <div className="space-y-4">
                  <h3 className="text-2xl font-serif text-primary">Geographic Reference</h3>
                  <p className="font-light text-muted-foreground leading-relaxed">
                    Use our reference map to understand the layout of Da Nang. From the pristine beaches of <span className="text-primary font-medium">Son Tra</span> to the historic charm of <span className="text-primary font-medium">Hoi An</span>, get a clear view of where your next luxury stay could be.
                  </p>
                </div>
                <div className="space-y-4">
                  <h3 className="text-2xl font-serif text-primary">District Insights</h3>
                  <p className="font-light text-muted-foreground leading-relaxed">
                    Explore the unique characteristics of each district. Whether you prefer the urban vibrancy of <span className="text-primary font-medium">Hai Chau</span> or the tranquil resort atmosphere of <span className="text-primary font-medium">Ngu Hanh Son</span>, this guide helps you navigate Da Nang with ease.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Section */}
        <div id="featured">
          <FeaturedGrid properties={featuredProperties || []} loading={loading} />
        </div>

        {/* New Arrivals Section */}
        <div id="new-arrivals">
          <NewArrivals properties={newArrivals || []} loading={loading} />
        </div>

        <Features />
      </main>
      <Footer />
    </div>
  );
};

export default Index;