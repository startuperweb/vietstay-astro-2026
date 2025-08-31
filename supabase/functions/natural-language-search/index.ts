import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOOGLE_API_KEY = Deno.env.get('GOOGLE_API_KEY');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');

    if (!GOOGLE_API_KEY) throw new Error('Google API key not configured');
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Supabase configuration missing');

    const { body } = await req.json();
    const { query } = body;
    
    if (!query || typeof query !== 'string') {
      throw new Error('Query is required and must be a string');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    const systemPrompt = `You are an API that converts natural language real estate queries into structured JSON filters. Respond ONLY with a valid JSON object.
    
    Available filters:
    - city: "Da Nang", "Hanoi", "Ho Chi Minh City"
    - min_price: number
    - max_price: number
    - bedrooms: number
    - amenities: ["has_pool", "has_gym", "has_parking", "is_furnished", "has_kitchen"]
    - location_keywords: ["beach", "city center"]`;

    const fullPrompt = `${systemPrompt}\n\nUser: "${query}"`;

    // CORRECT MODEL: Using the exact model identifier you provided.
    const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${googleApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      throw new Error(`Google AI API error: ${aiResponse.status} ${errorText}`);
    }

    const aiData = await aiResponse.json();
    const jsonResponse = aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!jsonResponse) throw new Error("Received an empty response from the AI.");

    let filters = {};
    try {
      let cleanedJson = jsonResponse.replace(/```json|```/g, '').trim();
      filters = JSON.parse(cleanedJson);
    } catch (e) {
      console.error("Failed to parse AI JSON response:", jsonResponse);
    }
    
    let queryBuilder = supabase.from('properties').select('*, property_images(image_url, alt_text)').eq('status', 'available');

    if (filters.city) queryBuilder = queryBuilder.ilike('city', `%${filters.city}%`);
    if (filters.min_price) queryBuilder = queryBuilder.gte('monthly_rent_usd', filters.min_price);
    if (filters.max_price) queryBuilder = queryBuilder.lte('monthly_rent_usd', filters.max_price);
    if (filters.bedrooms) queryBuilder = queryBuilder.gte('bedrooms', filters.bedrooms);
    if (filters.amenities && Array.isArray(filters.amenities)) {
        filters.amenities.forEach(amenity => queryBuilder = queryBuilder.eq(amenity, true));
    }
    if (filters.location_keywords && Array.isArray(filters.location_keywords)) {
        const keyword = filters.location_keywords[0];
        queryBuilder = queryBuilder.or(`title.ilike.%${keyword}%,description.ilike.%${keyword}%`);
    }

    const { data: properties, error } = await queryBuilder.order('is_featured', { ascending: false });

    if (error) throw error;

    return new Response(JSON.stringify({
      properties: properties || [],
      understanding: `Showing results for: "${query}"`,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Critical error in function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});