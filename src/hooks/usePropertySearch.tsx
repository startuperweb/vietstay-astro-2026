import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SearchFilters } from '@/components/PropertySearch';

interface Property {
  id: string;
  title: string;
  address: string;
  city: string;
  area: string | null;
  monthly_rent_usd: number;
  bedrooms: number;
  bathrooms: number;
  size_sqm: number | null;
  is_featured: boolean;
  status: string;
  description: string | null;
  has_air_conditioning: boolean | null;
  has_wifi: boolean | null;
  has_parking: boolean | null;
  has_kitchen: boolean | null;
  has_tv: boolean | null;
  has_gym: boolean | null;
  has_pool: boolean | null;
  has_balcony: boolean | null;
  has_elevator: boolean | null;
  wifi_speed: string | null;
  property_images?: Array<{
    id: string;
    image_url: string;
    alt_text: string | null;
    sort_order: number;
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

// Move buildQuery outside to avoid recursion issues
const buildSearchQuery = (filters: SearchFilters, offset: number = 0) => {
  let query = supabase
    .from('properties')
    .select(`
      *,
      property_images(
        id,
        image_url,
        alt_text,
        sort_order
      )
    `)
    .eq('status', 'available')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .range(offset, offset + ITEMS_PER_PAGE - 1);

  // Text search (title, description, address)
  if (filters.query.trim()) {
    query = query.or(`title.ilike.%${filters.query}%,description.ilike.%${filters.query}%,address.ilike.%${filters.query}%`);
  }

  // Location filters
  if (filters.city) {
    query = query.eq('city', filters.city as any);
  }
  if (filters.area) {
    query = query.eq('area', filters.area as any);
  }

  // Price range
  query = query
    .gte('monthly_rent_usd', filters.priceRange[0])
    .lte('monthly_rent_usd', filters.priceRange[1]);

  // Bedrooms
  if (filters.bedrooms) {
    const bedroomCount = parseInt(filters.bedrooms);
    if (bedroomCount >= 4) {
      query = query.gte('bedrooms', 4);
    } else {
      query = query.eq('bedrooms', bedroomCount);
    }
  }

  // Bathrooms
  if (filters.bathrooms) {
    const bathroomCount = parseInt(filters.bathrooms);
    if (bathroomCount >= 3) {
      query = query.gte('bathrooms', 3);
    } else {
      query = query.eq('bathrooms', bathroomCount);
    }
  }

  // Amenities
  filters.amenities.forEach(amenity => {
    switch (amenity) {
      case 'wifi':
        query = query.eq('has_wifi' as any, true);
        break;
      case 'parking':
        query = query.eq('has_parking', true);
        break;
      case 'kitchen':
        query = query.eq('has_kitchen', true);
        break;
      case 'tv':
        query = query.eq('has_tv', true);
        break;
      case 'gym':
        query = query.eq('has_gym', true);
        break;
      case 'pool':
        query = query.eq('has_pool', true);
        break;
      case 'aircon':
        query = query.eq('has_air_conditioning', true);
        break;
      case 'balcony':
        query = query.eq('has_balcony', true);
        break;
      case 'elevator':
        query = query.eq('has_elevator', true);
        break;
    }
  });

  return query;
};

export const usePropertySearch = (): UsePropertySearchResult => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [currentFilters, setCurrentFilters] = useState<SearchFilters | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const searchProperties = useCallback(async (filters: SearchFilters) => {
    setLoading(true);
    setError(null);
    setCurrentFilters(filters);
    setPage(0);

    try {
      const query = buildSearchQuery(filters, 0);
      const { data, error: searchError, count } = await query;

      if (searchError) throw searchError;

      // Process the data to match our Property interface
      const processedData: Property[] = (data || []).map((property: any) => ({
        id: property.id,
        title: property.title,
        address: property.address,
        city: property.city,
        area: property.area,
        monthly_rent_usd: property.monthly_rent_usd,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        size_sqm: property.size_sqm,
        is_featured: property.is_featured,
        status: property.status,
        description: property.description,
        has_air_conditioning: property.has_air_conditioning,
        has_wifi: property.has_wifi,
        has_parking: property.has_parking,
        has_kitchen: property.has_kitchen,
        has_tv: property.has_tv,
        has_gym: property.has_gym,
        has_pool: property.has_pool,
        has_balcony: property.has_balcony,
        has_elevator: property.has_elevator,
        wifi_speed: property.wifi_speed,
        property_images: property.property_images?.sort((a: any, b: any) => a.sort_order - b.sort_order) || []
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
      const query = buildSearchQuery(currentFilters, offset);
      const { data, error: loadError } = await query;

      if (loadError) throw loadError;

      if (data && data.length > 0) {
        // Process the data to match our Property interface
        const processedData: Property[] = data.map((property: any) => ({
          id: property.id,
          title: property.title,
          address: property.address,
          city: property.city,
          area: property.area,
          monthly_rent_usd: property.monthly_rent_usd,
          bedrooms: property.bedrooms,
          bathrooms: property.bathrooms,
          size_sqm: property.size_sqm,
          is_featured: property.is_featured,
          status: property.status,
          description: property.description,
          has_air_conditioning: property.has_air_conditioning,
          has_wifi: property.has_wifi,
          has_parking: property.has_parking,
          has_kitchen: property.has_kitchen,
          has_tv: property.has_tv,
          has_gym: property.has_gym,
          has_pool: property.has_pool,
          has_balcony: property.has_balcony,
          has_elevator: property.has_elevator,
          wifi_speed: property.wifi_speed,
          property_images: property.property_images?.sort((a: any, b: any) => a.sort_order - b.sort_order) || []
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
      city: '',
      area: '',
      priceRange: [200, 2000],
      bedrooms: '',
      bathrooms: '',
      amenities: [],
      propertyType: ''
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