import { atom } from 'nanostores';
import { supabase } from '@/integrations/supabase/client';
import { $user } from './authStore';
import { toast } from 'sonner';

// --- Nano Stores ---
export const $favoriteIds = atom<Set<string>>(new Set());
export const $favoritesLoading = atom<boolean>(false);

// --- Actions ---

export async function fetchFavorites() {
  const user = $user.get();
  if (!user) {
    $favoriteIds.set(new Set());
    return;
  }

  $favoritesLoading.set(true);
  try {
    const { data, error } = await supabase
      .from('user_favorites')
      .select('property_id')
      .eq('user_id', user.id);

    if (error) throw error;

    const ids = new Set(data?.map(f => f.property_id) || []);
    $favoriteIds.set(ids);
  } catch (error: any) {
    console.error('favoritesStore: Error fetching favorites:', error.message);
  } finally {
    $favoritesLoading.set(false);
  }
}

export async function toggleFavorite(propertyId: string) {
  const user = $user.get();
  if (!user) {
    toast.info("Please log in to save favorites");
    return;
  }

  const currentIds = new Set($favoriteIds.get());
  const isFavorited = currentIds.has(propertyId);

  try {
    if (isFavorited) {
      const { error } = await supabase
        .from('user_favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('property_id', propertyId);
      
      if (error) throw error;
      
      currentIds.delete(propertyId);
      $favoriteIds.set(currentIds);
      toast.success("Removed from favorites");
    } else {
      const { error } = await supabase
        .from('user_favorites')
        .upsert({ user_id: user.id, property_id: propertyId }, { onConflict: 'user_id,property_id' });
      
      if (error) throw error;
      
      currentIds.add(propertyId);
      $favoriteIds.set(currentIds);
      toast.success("Added to favorites");
    }
  } catch (error: any) {
    console.error('favoritesStore: Error toggling favorite:', error.message);
    toast.error("Failed to update favorites");
    // Refresh from DB to be sure
    fetchFavorites();
  }
}

// Auto-fetch when user changes
if (typeof window !== 'undefined') {
  // Initial check in case user is already loaded before listener starts
  const currentUser = $user.get();
  if (currentUser) {
    console.log('favoritesStore: Initial user detected, fetching favorites');
    fetchFavorites();
  }

  $user.listen((user) => {
    console.log('favoritesStore: User state changed:', !!user);
    if (user) {
      fetchFavorites();
    } else {
      $favoriteIds.set(new Set());
    }
  });
}
