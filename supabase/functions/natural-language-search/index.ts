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

    const systemPrompt = `You are an API that converts natural language real estate queries into a structured JSON object for a property rental platform in Vietnam. Your entire response will be a single JSON object with two keys: "filters" and "understanding".

    **IMPORTANT INSTRUCTIONS:**
    1.  **Respond ONLY with a valid JSON object.** Do not wrap it in markdown or add any other text.
    2.  **CITY PRIORITY:** If a city is mentioned (e.g., "Hoi An", "Da Nang"), you MUST set that as the primary and ONLY 'city' filter.
    3.  **PRICE HANDLING (VND):**
        - The user will specify the price in Vietnamese Dong (VND, Đồng, triệu, tr).
        - Your final JSON output for min_price_vnd and max_price_vnd MUST be in VND.
        - "under 10 million vnd" -> \`{"max_price_vnd": 10000000}\`.
        - "from 5 to 7 triệu" -> \`{"min_price_vnd": 5000000, "max_price_vnd": 7000000}\`.
        - If USD ($) is used, assume 25,000 VND per USD. e.g., "$400" -> \`{"max_price_vnd": 10000000}\`.
    4.  **AMENITY MAPPING:** Map user terms to their exact database values.
        - "fast internet", "strong wifi" -> "wifi_fast"
        - "pool" -> "has_pool"
        - "gym" -> "has_gym"
        - "parking" -> "has_parking"
        - "furnished" -> "is_furnished"
        - "kitchen" -> "has_kitchen"
        - "tv" -> "has_tv"
        - "balcony" -> "has_balcony"
        - "airy" -> "is_airy"
        - "bright" -> "is_bright"
        - "elevator" -> "has_elevator"
        - "washing machine" -> "has_washing_machine"
        - "serviced" -> "is_serviced"
        - "air conditioning", "ac" -> "has_air_conditioning"
    5.  **KEYWORD HANDLING (CRITICAL):**
        - Use only descriptive or location-specific phrases for 'location_keywords' (e.g., "beach", "quiet", "river view").
        - **NEVER, under any circumstances, include generic housing types like 'apartment', 'house', 'studio', 'property', 'place', 'home', or their plurals in the 'location_keywords' array.** This is a strict rule.
    6.  **UNDERSTANDING MESSAGE:** The 'understanding' field must be a single, user-facing sentence in English.

    Available filter parameters:
    - city: string (one of "Da Nang", "Hoi An")
    - min_price_vnd: number
    - max_price_vnd: number
    - bedrooms: number
    - amenities: array of strings
    - location_keywords: array of strings
    `;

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

    const { filters, understanding } = parsedResponse;

    // **FIX:** Ensure the 'understanding' field is always a string before sending to frontend.
    const understandingText = typeof understanding === 'string'
      ? understanding
      : `Showing results for: "${message}"`;

    let queryBuilder = supabase.from('properties').select('*, property_images(image_url, alt_text)').eq('status', 'available');

    if (filters.city) queryBuilder = queryBuilder.eq('city', filters.city);
    if (filters.min_price_vnd) queryBuilder = queryBuilder.gte('monthly_rent_vnd', filters.min_price_vnd);
    if (filters.max_price_vnd) queryBuilder = queryBuilder.lte('monthly_rent_vnd', filters.max_price_vnd);
    if (filters.bedrooms) queryBuilder = queryBuilder.gte('bedrooms', filters.bedrooms);
    
    if (filters.amenities && Array.isArray(filters.amenities)) {
      filters.amenities.forEach(amenity => {
        if (amenity === 'wifi_fast') queryBuilder = queryBuilder.in('wifi_speed', ['fast', 'fiber']);
        else queryBuilder = queryBuilder.eq(amenity, true);
      });
    }

    if (filters.location_keywords && Array.isArray(filters.location_keywords) && filters.location_keywords.length > 0) {
      const keywordFilters = filters.location_keywords.map(kw => `(title.ilike.%${kw}% OR description.ilike.%${kw}%)`).join(',');
      queryBuilder = queryBuilder.or(keywordFilters);
    }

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
