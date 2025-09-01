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

    const { query } = await req.json();

    if (!query || typeof query !== 'string') {
      throw new Error('"query" is required and must be a string');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const systemPrompt = `You are a dedicated API that converts natural language real estate queries into a structured JSON object for a property rental platform in Vietnam.

    You must interpret the user's query and respond with ONLY a valid JSON object containing the filter parameters you extract. The JSON object should not be in markdown.

    Available filter parameters:
    - city: "Da Nang", "Hanoi", "Ho Chi Minh City", "Hoi An"
    - min_price: number
    - max_price: number
    - bedrooms: number
    - amenities: array of strings. Map user terms to these exact values: ["has_pool", "has_gym", "has_parking", "is_furnished", "has_kitchen", "has_tv", "has_balcony"]
    - location_keywords: array of strings like "beach", "city center", "quiet"

    Examples:
    User: "Apartment near the beach in Hoi An with a pool"
    Response: {"city": "Hoi An", "location_keywords": ["beach"], "amenities": ["has_pool"]}

    User: "A 2 bedroom apartment in Da Nang under $1000"
    Response: {"city": "Da Nang", "bedrooms": 2, "max_price": 1000}
    `;

    const fullPrompt = `${systemPrompt}\n\nUser: "${query}"`;

    const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GOOGLE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 500,
        }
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
      console.error("Failed to parse AI JSON response, falling back to keyword search:", jsonResponse);
      filters = { location_keywords: query.split(' ') };
    }
    
    let queryBuilder = supabase.from('properties').select('*, property_images(image_url, alt_text)').eq('status', 'available');

    if (filters.city) queryBuilder = queryBuilder.eq('city', filters.city);
    if (filters.min_price) queryBuilder = queryBuilder.gte('monthly_rent_usd', filters.min_price);
    if (filters.max_price) queryBuilder = queryBuilder.lte('monthly_rent_usd', filters.max_price);
    if (filters.bedrooms) queryBuilder = queryBuilder.gte('bedrooms', filters.bedrooms);
    if (filters.amenities && Array.isArray(filters.amenities)) {
        filters.amenities.forEach(amenity => queryBuilder = queryBuilder.eq(amenity, true));
    }
    if (filters.location_keywords && Array.isArray(filters.location_keywords)) {
      const keywordConditions = filters.location_keywords.map(keyword => `description.ilike.%${keyword}%`).join(',');
      queryBuilder = queryBuilder.or(keywordConditions);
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