import { useState, useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { SearchFilters } from '@/components/PropertySearch';
import type { Database, Tables } from '@/integrations/supabase/types';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';

type Property = Database["public"]["Functions"]["search_properties"]["Returns"][number] & {
  is_favorited?: boolean; // Added for favorite status
  property_images: any[];
};

interface UsePropertySearchResult {
  properties: Property[];
  setProperties: Dispatch<SetStateAction<Property[]>>;
  loading: boolean;
  error: string | null;
  total: number;
  searchProperties: (filters: SearchFilters) => Promise<Property[]>;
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
  const { user } = useAuth(); // Get logged-in user

  const augmentPropertiesWithFavorites = useCallback(async (props: Property[]) => {
    if (!user || props.length === 0) return props;

    const propertyIds = props.map(p => p.id);
    const { data: favorites, error } = await supabase
      .from('user_favorites')
      .select('property_id')
      .eq('user_id', user.id)
      .in('property_id', propertyIds);

    if (error) {
      console.error('Error fetching favorites for properties:', error);
      return props; // Return original properties if there's an error
    }

    const favoritedPropertyIds = new Set(favorites?.map(f => f.property_id));

    return props.map(p => ({
      ...p,
      is_favorited: favoritedPropertyIds.has(p.id)
    }));
  }, [user]);

  const searchProperties = useCallback(async (filters: SearchFilters): Promise<Property[]> => {
    setLoading(true);
    setError(null);
    setCurrentFilters(filters);
    setPage(0);

    try {
      let query = supabase
        .from('properties')
        .select(`*, property_images(*)`, { count: 'exact' });

      // --- CORE AVAILABILITY LOGIC ---
      query = query.in('status', ['available', 'available_from', 'reserved', 'rented']);

      if (filters.checkIn) {
        const checkInDate = format(filters.checkIn, 'yyyy-MM-dd');
        query = query.or(`available_from.is.null,available_from.lte.${checkInDate}`);
      }

      // --- OTHER FILTERS (chained as AND) ---
      if (filters.query) {
        const escapedQuery = filters.query.replace(/'/g, "''");
        query = query.or(`title.ilike.%${escapedQuery}%,description.ilike.%${escapedQuery}%,ward.ilike.%${escapedQuery}%`);
      }

      if (filters.city && filters.city !== 'All Cities') {
        query = query.eq('city', filters.city as any);
      }

      if (filters.area && filters.area !== 'All Areas') {
        query = query.eq('area', filters.area as any);
      }

      if (filters.ward && filters.ward !== 'All Wards') {
        query = query.eq('ward', filters.ward);
      }

      const isPriceRangeDefault = filters.priceRange[0] === 1000000 && filters.priceRange[1] === 50000000;

      if (filters.priceRange && !isPriceRangeDefault) {
        query = query.gte('monthly_rent_vnd', filters.priceRange[0]);
        query = query.lte('monthly_rent_vnd', filters.priceRange[1]);
      }

      if (filters.bedrooms && filters.bedrooms !== 'Any') {
        query = query.gte('bedrooms', parseInt(filters.bedrooms.replace('+', ''), 10));
      }
      if (filters.bathrooms && filters.bathrooms !== 'Any') {
        query = query.gte('bathrooms', parseInt(filters.bathrooms.replace('+', ''), 10));
      }

      if (filters.guests > 1) {
        query = query.not('max_tenants', 'is', null).gte('max_tenants', filters.guests);
      }

      if (filters.has_moped_parking) query = query.eq('has_moped_parking', true);
      if (filters.is_beachfront) query = query.eq('is_beachfront', true);
      if (filters.is_riverfront) query = query.eq('is_riverfront', true);

      if (filters.min_rental_period && filters.min_rental_period !== 'Any') {
        query = query.lte('min_rental_period', parseInt(filters.min_rental_period));
      }

      if (filters.wifi_speed && filters.wifi_speed !== 'Any') {
        query = query.eq('wifi_speed', filters.wifi_speed as any);
      }
      if (filters.workspace_type && filters.workspace_type !== 'Any') {
        query = query.eq('workspace_type', filters.workspace_type as any);
      }

      if (filters.amenities && filters.amenities.length > 0) {
        const amenityFilters = filters.amenities.reduce((acc, amenity) => {
          acc[amenity] = true;
          return acc;
        }, {} as { [key: string]: boolean });
        query = query.match(amenityFilters);
      }

      const { data, error: searchError, count } = await query
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false });

      if (searchError) {
        console.error("Supabase Search Error:", searchError);
        throw searchError;
      }

      // --- DEFINITIVE FIX FOR DUPLICATE KEYS ---
      // The Supabase query can return duplicate properties if they have multiple images.
      // We must de-duplicate them here.
      const uniqueProperties = new Map<string, Property>();
      (data as any[] || []).forEach(p => {
        if (!uniqueProperties.has(p.id)) {
          uniqueProperties.set(p.id, { ...p, property_images: p.property_images ? [p.property_images].flat() : [] });
        } else {
          const existing = uniqueProperties.get(p.id)!;
          if (p.property_images) {
            existing.property_images.push(...[p.property_images].flat());
          }
        }
      });

      const processedData = Array.from(uniqueProperties.values());
      const augmentedProperties = await augmentPropertiesWithFavorites(processedData);

      setProperties(augmentedProperties);
      setTotal(count || 0);
      setHasMore((data?.length || 0) >= ITEMS_PER_PAGE);
      return augmentedProperties;

    } catch (err: any) {
      console.error("Caught Search Error:", err);
      setError(err.message || 'An unexpected error occurred during the search.');
      setProperties([]);
      setTotal(0);
      setHasMore(false);
      return [];
    } finally {
      setLoading(false);
    }
  }, [user, augmentPropertiesWithFavorites]);

  const loadMore = useCallback(async () => {
    // Load more logic will be implemented here
  }, [currentFilters, loading, hasMore, page]);

  return { properties, setProperties, loading, error, total, searchProperties, loadMore, hasMore };
};