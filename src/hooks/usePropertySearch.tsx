import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SearchFilters } from '@/components/PropertySearch';
import { Tables } from '@/integrations/supabase/types';
import { format } from 'date-fns';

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

const DA_NANG_AREAS = {
  'Beach Side': ['Sơn Trà', 'Ngũ Hành Sơn'],
  'City Side': ['Hải Châu', 'Thanh Khê'],
  'Others': ['Cẩm Lệ', 'Liên Chiểu', 'Hòa Vang']
};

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

      // --- CORE AVAILABILITY LOGIC ---
      // 1. Base filter: Exclude properties that are definitely not available.
      // This is the correct base query for all searches.
      query = query.in('status', ['available', 'available_from']);

      // 2. Date filter: If a check-in date is provided, filter out properties that become available AFTER that date.
      // This correctly includes properties that are available now (available_from is null).
      if (filters.checkIn) {
        const checkInDate = format(filters.checkIn, 'yyyy-MM-dd');
        query = query.or(`available_from.is.null,available_from.lte.${checkInDate}`);
      }
      // If no check-in date is provided, we do NOT add any more date/status filters, 
      // which means all properties with status 'available' or 'available_from' (past, present, or future) will be included.

      // --- OTHER FILTERS (chained as AND) ---

      // Keyword Search
      if (filters.query) {
        const escapedQuery = filters.query.replace(/'/g, "''");
        query = query.or(`title.ilike.%${escapedQuery}%,description.ilike.%${escapedQuery}%`);
      }

      // Location Filters
      if (filters.city && filters.city !== 'All Cities') {
        query = query.eq('city', filters.city);
      }
      if (filters.area && filters.area !== 'All Wards') {
        if (filters.city === 'Da Nang' && DA_NANG_AREAS[filters.area as keyof typeof DA_NANG_AREAS]) {
          query = query.in('area', DA_NANG_AREAS[filters.area as keyof typeof DA_NANG_AREAS]);
        } else {
          query = query.eq('area', filters.area);
        }
      }

      // Price Range Filter
      if (filters.priceRange && (filters.priceRange[0] > 1000000 || filters.priceRange[1] < 50000000)) {
        query = query.gte('monthly_rent_vnd', filters.priceRange[0]);
        query = query.lte('monthly_rent_vnd', filters.priceRange[1]);
      }

      // Bedroom/Bathroom Filters
      if (filters.bedrooms && filters.bedrooms !== 'Any') {
        query = query.gte('bedrooms', parseInt(filters.bedrooms.replace('+', ''), 10));
      }
      if (filters.bathrooms && filters.bathrooms !== 'Any') {
        query = query.gte('bathrooms', parseInt(filters.bathrooms.replace('+', ''), 10));
      }

      // Specific Feature Filters
      if (filters.wifi_speed && filters.wifi_speed !== 'Any') {
        query = query.eq('wifi_speed', filters.wifi_speed);
      }
      if (filters.workspace_type && filters.workspace_type !== 'Any') {
        query = query.eq('workspace_type', filters.workspace_type);
      }

      // Amenities Filter
      if (filters.amenities && filters.amenities.length > 0) {
        filters.amenities.forEach(amenity => {
          query = query.eq(amenity, true);
        });
      }

      // --- Execute Final Query ---
      const { data, error: searchError, count } = await query
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })
        .range(0, ITEMS_PER_PAGE - 1);

      if (searchError) {
        console.error("Supabase Search Error:", searchError);
        throw searchError;
      }

      setProperties(data as Property[] || []);
      setTotal(count || 0);
      setHasMore((data?.length || 0) >= ITEMS_PER_PAGE);

    } catch (err: any) {
      console.error("Caught Search Error:", err);
      setError(err.message || 'An unexpected error occurred during the search.');
      setProperties([]);
      setTotal(0);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    // Load more logic will be implemented here
  }, [currentFilters, loading, hasMore, page]);

  return { properties, loading, error, total, searchProperties, loadMore, hasMore };
};
