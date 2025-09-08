import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!GOOGLE_API_KEY) throw new Error('Google API key not configured');
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Supabase configuration missing');

    const { query: message } = await req.json();
    if (!message || typeof message !== 'string') {
      throw new Error('"query" is required and must be a string');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const systemPrompt = `You are an API that converts natural language real estate queries into a structured JSON object. Respond ONLY with a valid JSON object.
    
    Filter Parameters:
    - city: string or array of strings (one or more of "Da Nang", "Hoi An"). If multiple cities are mentioned, return them as an array of strings. If only one, return a single string.
    - min_price_vnd / max_price_vnd: number
    - bedrooms: number
    - amenities: array of ["wifi_fast", "has_pool", "has_gym", "has_parking", "is_furnished", "has_kitchen", "has_tv", "has_balcony", "is_airy", "is_bright", "has_elevator", "has_washing_machine", "is_serviced", "has_air_conditioning", "is_pet_friendly"]
    - location_keywords: array of descriptive phrases (e.g., "beach", "quiet"). 
    - **CRITICAL RULE:** NEVER include generic housing types like 'apartment', 'house', 'studio', 'property', 'place', 'home', or their plurals in the 'location_keywords' array.

    Response format is a single JSON object: {"filters": {...}, "understanding": "A single sentence in English."}`;

    const fullPrompt = `${systemPrompt}\n\nUser: "${message}"`;

    const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GOOGLE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: 0.1, maxOutputTokens: 1000, responseMimeType: 'application/json',
        }
      }),
    });

    if (!aiResponse.ok) throw new Error(`Google AI API error: ${aiResponse.status} ${await aiResponse.text()}`);

    const aiData = await aiResponse.json();
    const jsonResponse = aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!jsonResponse) throw new Error("Received an empty response from the AI.");

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(jsonResponse.replace(/```json|```/g, '').trim());
    } catch (e) {
      throw new Error("The AI failed to return valid search criteria.");
    }

    const filters = parsedResponse.filters || {};
    const understanding = parsedResponse.understanding;

    const understandingText = typeof understanding === 'string'
      ? understanding
      : `I understood your query as: "${message}"`;

    // --- START: IDIOMATIC SUPABASE QUERY BUILDER ---

    let queryBuilder = supabase.from('properties').select('*, property_images(image_url, alt_text)');

    // 1. Apply all strict filters. Chained methods are implicitly joined with AND.
    queryBuilder = queryBuilder.eq('status', 'available');

    if (filters.city) {
      if (Array.isArray(filters.city) && filters.city.length > 0) {
        const validCities = filters.city.filter(c => typeof c === 'string' && c);
        if (validCities.length > 0) {
          queryBuilder = queryBuilder.in('city', validCities);
        }
      } else if (typeof filters.city === 'string') {
        queryBuilder = queryBuilder.eq('city', filters.city);
      }
    }
    
    if (filters.min_price_vnd) queryBuilder = queryBuilder.gte('monthly_rent_vnd', filters.min_price_vnd);
    if (filters.max_price_vnd) queryBuilder = queryBuilder.lte('monthly_rent_vnd', filters.max_price_vnd);
    if (filters.bedrooms) queryBuilder = queryBuilder.gte('bedrooms', filters.bedrooms);

    const validAmenities = (Array.isArray(filters.amenities) ? filters.amenities : []).filter(a => typeof a === 'string' && a);
    validAmenities.forEach(amenity => {
      if (amenity === 'wifi_fast') {
        queryBuilder = queryBuilder.in('wifi_speed', ['fast', 'fiber']);
      } else {
        queryBuilder = queryBuilder.eq(amenity, true);
      }
    });

    // 2. Sanitize keywords and apply the OR filter for them at the end.
    const genericHousingTerms = new Set(['apartment', 'apartments', 'house', 'houses', 'studio', 'studios', 'property', 'properties', 'place', 'places', 'home', 'homes']);
    const validKeywords = (Array.isArray(filters.location_keywords) ? filters.location_keywords : []).filter(kw => typeof kw === 'string' && kw);
    const cleanedKeywords = validKeywords.filter(kw => !genericHousingTerms.has(kw.toLowerCase()));

    if (cleanedKeywords.length > 0) {
      // Create the OR string just for the keywords
      const keywordOrFilter = cleanedKeywords.flatMap(kw => [
        `title.ilike.%${kw}%`,
        `description.ilike.%${kw}%`
      ]).join(',');
      // Chain the .or() method. It will be ANDed with all previous filters.
      queryBuilder = queryBuilder.or(keywordOrFilter);
    }

    // --- END: IDIOMATIC SUPABASE QUERY BUILDER ---

    const { data: properties, error } = await queryBuilder.order('is_featured', { ascending: false });
    if (error) throw error;

    return new Response(JSON.stringify({
      properties: properties || [],
      understanding: understandingText,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Critical error in function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});