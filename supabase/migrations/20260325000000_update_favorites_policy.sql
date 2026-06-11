-- Add UPDATE policy to user_favorites to support upsert correctly
-- This prevents "Failed to update favorites" error when upserting an existing favorite.

DROP POLICY IF EXISTS "Users can update their own favorites" ON public.user_favorites;

CREATE POLICY "Users can update their own favorites" ON public.user_favorites
FOR UPDATE USING (auth.uid() = user_id);
