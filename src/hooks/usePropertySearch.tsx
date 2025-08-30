import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SearchFilters } from '@/components/PropertySearch';

interface Property {
  id: string;
  title: string;
  city: string;
  area: string | null;
  address: string;
  monthly_rent_usd: number;
  bedrooms: number;
  bathrooms: number;
  size_sqm: number | null;
  is_featured: boolean;
  has_pool: boolean;
  has_gym: boolean;
  has_parking: boolean;
  wifi_speed: string | null;
  workspace_type: string | null;
  is_airy: boolean | null;
  is_bright: boolean | null;
  has_balcony: boolean | null;
  is_furnished: boolean | null;
  property_images: Array<{
    image_url: string;
    alt_text: string | null;
  }>;
}

interface UsePropertySearchResult {
  properties: Property[];
  loading: boolean;
  error: string | null;
  total: number;
  searchProperties: (filters: SearchFilters) => void;
  loadMore: () => void;
  hasMore: boolean;
}

const ITEMS_PER_PAGE = 12;

export const usePropertySearch = (): UsePropertySearchResult => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [currentFilters, setCurrentFilters] = useState<SearchFilters | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const buildWhereClause = (filters: SearchFilters) => {
    const conditions: string[] = ["status.eq.available"];

    // Text search
    if (filters.query.trim()) {
      conditions.push(`or(title.ilike.%${filters.query}%,description.ilike.%${filters.query}%,address.ilike.%${filters.query}%)`);
    }

    // Location filters
    if (filters.city && filters.city !== 'all' && filters.city !== '' && filters.city !== 'Both Cities') {
      conditions.push(`city.eq.${filters.city}`);
    }
    if (filters.area && filters.area !== 'all' && filters.area !== '') {
      conditions.push(`area.eq.${filters.area}`);
    }

    // Price range
    conditions.push(`monthly_rent_usd.gte.${filters.priceRange[0]}`);
    conditions.push(`monthly_rent_usd.lte.${filters.priceRange[1]}`);

    // Bedrooms
    if (filters.bedrooms && filters.bedrooms !== 'any' && filters.bedrooms !== '') {
      const bedroomCount = parseInt(filters.bedrooms);
      if (bedroomCount >= 4) {
        conditions.push(`bedrooms.gte.4`);
      } else {
        conditions.push(`bedrooms.eq.${bedroomCount}`);
      }
    }

    // Bathrooms
    if (filters.bathrooms && filters.bathrooms !== 'any' && filters.bathrooms !== '') {
      const bathroomCount = parseInt(filters.bathrooms);
      if (bathroomCount >= 3) {
        conditions.push(`bathrooms.gte.3`);
      } else {
        conditions.push(`bathrooms.eq.${bathroomCount}`);
      }
    }

    // Amenities
    filters.amenities.forEach(amenity => {
      switch (amenity) {
        case 'wifi':
          conditions.push('has_wifi.eq.true');
          break;
        case 'parking':
          conditions.push('has_parking.eq.true');
          break;
        case 'kitchen':
          conditions.push('has_kitchen.eq.true');
          break;
        case 'tv':
          conditions.push('has_tv.eq.true');
          break;
        case 'gym':
          conditions.push('has_gym.eq.true');
          break;
        case 'pool':
          conditions.push('has_pool.eq.true');
          break;
        case 'aircon':
          conditions.push('has_air_conditioning.eq.true');
          break;
        case 'balcony':
          conditions.push('has_balcony.eq.true');
          break;
        case 'elevator':
          conditions.push('has_elevator.eq.true');
          break;
      }
    });

    return conditions.join(',');
  };

  const searchProperties = useCallback(async (filters: SearchFilters) => {
    setLoading(true);
    setError(null);
    setCurrentFilters(filters);
    setPage(0);

    try {
      // Use a simpler approach to avoid TypeScript complexity
      const whereClause = buildWhereClause(filters);
      
      const { data, error: searchError, count } = await supabase
        .from('properties')
        .select(`
          *,
          property_images(
            image_url,
            alt_text,
            sort_order
          )
        `, { count: 'exact' })
        .or(whereClause)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .range(0, ITEMS_PER_PAGE - 1);

      if (searchError) throw searchError;

      // Process the data to match our Property interface
      const processedData: Property[] = (data || []).map((property: any) => ({
        id: property.id,
        title: property.title,
        city: property.city,
        area: property.area,
        address: property.address,
        monthly_rent_usd: property.monthly_rent_usd,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        size_sqm: property.size_sqm,
        is_featured: property.is_featured,
        has_pool: property.has_pool || false,
        has_gym: property.has_gym || false,
        has_parking: property.has_parking || false,
        wifi_speed: property.wifi_speed || 'normal',
        workspace_type: property.workspace_type || 'none',
        is_airy: property.is_airy || false,
        is_bright: property.is_bright || false,
        has_balcony: property.has_balcony || false,
        is_furnished: property.is_furnished || false,
        property_images: property.property_images?.map((img: any) => ({
          image_url: img.image_url,
          alt_text: img.alt_text
        })).sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0)) || []
      }));

      setProperties(processedData);
      setTotal(count || 0);
      setHasMore((data?.length || 0) === ITEMS_PER_PAGE);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while searching');
      setProperties([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!currentFilters || loading || !hasMore) return;

    setLoading(true);
    const nextPage = page + 1;
    const offset = nextPage * ITEMS_PER_PAGE;

    try {
      const whereClause = buildWhereClause(currentFilters);
      
      const { data, error: loadError } = await supabase
        .from('properties')
        .select(`
          *,
          property_images(
            image_url,
            alt_text,
            sort_order
          )
        `)
        .or(whereClause)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .range(offset, offset + ITEMS_PER_PAGE - 1);

      if (loadError) throw loadError;

      if (data && data.length > 0) {
        // Process the data to match our Property interface
        const processedData: Property[] = data.map((property: any) => ({
          id: property.id,
          title: property.title,
          city: property.city,
          area: property.area,
          address: property.address,
          monthly_rent_usd: property.monthly_rent_usd,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          size_sqm: property.size_sqm,
          is_featured: property.is_featured,
          has_pool: property.has_pool || false,
          has_gym: property.has_gym || false,
          has_parking: property.has_parking || false,
          wifi_speed: property.wifi_speed || 'normal',
          workspace_type: property.workspace_type || 'none',
          is_airy: property.is_airy || false,
          is_bright: property.is_bright || false,
          has_balcony: property.has_balcony || false,
          is_furnished: property.is_furnished || false,
          property_images: property.property_images?.map((img: any) => ({
            image_url: img.image_url,
            alt_text: img.alt_text
          })).sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0)) || []
        }));

        setProperties(prev => [...prev, ...processedData]);
        setPage(nextPage);
        setHasMore(data.length === ITEMS_PER_PAGE);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while loading more properties');
    } finally {
      setLoading(false);
    }
  }, [currentFilters, loading, hasMore, page]);

  // Initial load with empty filters
  useEffect(() => {
    const defaultFilters: SearchFilters = {
      query: '',
      city: 'Both Cities', // Default to "Both Cities" instead of empty string
      area: '',
      priceRange: [200, 2000],
      bedrooms: '',
      bathrooms: '',
      amenities: [],
      propertyType: '',
      checkIn: null,
      checkOut: null,
      guests: 1
    };
    searchProperties(defaultFilters);
  }, [searchProperties]);

  return {
    properties,
    loading,
    error,
    total,
    searchProperties,
    loadMore,
    hasMore
  };
};