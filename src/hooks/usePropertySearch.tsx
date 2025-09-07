import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SearchFilters } from '@/components/PropertySearch';
import { Tables } from '@/integrations/supabase/types';

type Property = Tables<'properties'> & {
  property_images: Tables<'property_images'>[];
};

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

  const searchProperties = useCallback(async (filters: SearchFilters) => {
    setLoading(true);
    setError(null);
    setCurrentFilters(filters);
    setPage(0);

    try {
      let query = supabase
        .from('properties')
        .select(`*, property_images(*)`, { count: 'exact' });

      if (filters.query) {
        query = query.or(`title.ilike.%${filters.query}%,description.ilike.%${filters.query}%`);
      }
      if (filters.city && filters.city !== 'All Cities') {
        query = query.eq('city', filters.city);
      }
      if (filters.area && filters.area !== 'All Areas' && !filters.area.includes('All of')) {
        query = query.eq('area', filters.area);
      }
      if (filters.priceRange) {
        query = query.gte('monthly_rent_vnd', filters.priceRange[0]);
        query = query.lte('monthly_rent_vnd', filters.priceRange[1]);
      }
      if (filters.bedrooms && filters.bedrooms !== 'Any') {
        query = query.gte('bedrooms', parseInt(filters.bedrooms.replace('+', ''), 10));
      }
      if (filters.bathrooms && filters.bathrooms !== 'Any') {
        query = query.gte('bathrooms', parseInt(filters.bathrooms.replace('+', ''), 10));
      }
      if (filters.wifi_speed && filters.wifi_speed !== 'Any') {
        query = query.eq('wifi_speed', filters.wifi_speed);
      }
      if (filters.workspace_type && filters.workspace_type !== 'Any') {
        query = query.eq('workspace_type', filters.workspace_type);
      }
      if (filters.amenities && filters.amenities.length > 0) {
        filters.amenities.forEach(amenity => {
          query = query.eq(amenity, true);
        });
      }

      const { data, error: searchError, count } = await query
        .eq('status', 'available')
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .range(0, ITEMS_PER_PAGE - 1);

      if (searchError) throw searchError;

      setProperties(data as Property[] || []);
      setTotal(count || 0);
      setHasMore((data?.length || 0) >= ITEMS_PER_PAGE);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    // Load more logic can be implemented here if needed
  }, [currentFilters, loading, hasMore, page]);

  return { properties, loading, error, total, searchProperties, loadMore, hasMore };
};
