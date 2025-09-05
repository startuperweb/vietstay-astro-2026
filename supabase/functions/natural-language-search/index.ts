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
      throw new Error('"message" is required and must be a string');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const systemPrompt = `You are an API that converts natural language real estate queries into a structured JSON object for a property rental platform in Vietnam. Your entire response will be a single JSON object with two keys: "filters" and "understanding".

    **IMPORTANT INSTRUCTIONS:**
    1.  **Respond ONLY with a valid JSON object.** Do not wrap it in markdown or add any other text.
    2.  **CITY PRIORITY:** If a city is explicitly mentioned (e.g., "Hoi An", "Da Nang"), you MUST set that as the primary and ONLY 'city' filter. Use one of these exact values: "Da Nang", "Hanoi", "Ho Chi Minh City", "Hoi An". Correct user input like "da nang" to "Da Nang".
    3.  **AMENITY MAPPING:** Map user amenity terms to their exact database values. Specifically:
        - "fast internet", "strong wifi", "very fast internet" -> "wifi_fast"
        - "pool", "swimming" -> "has_pool"
        - "gym", "fitness" -> "has_gym"
        - "parking", "car" -> "has_parking"
        - "furnished" -> "is_furnished"
        - "kitchen" -> "has_kitchen"
        - "tv" -> "has_tv"
        - "balcony" -> "has_balcony"
        - "airy" -> "is_airy"
        - "bright" -> "is_bright"
        - "elevator" -> "has_elevator"
        - "washing machine" -> "has_washing_machine"
        - "serviced" -> "is_serviced"
        - "air conditioning", "ac", "aircon" -> "has_air_conditioning"
    4.  **KEYWORD HANDLING:** Your primary job is to extract filters like city, amenities, and price. After this, analyze the remaining terms. Use only descriptive or location-specific phrases for 'location_keywords' (e.g., "beach", "quiet", "river view"). **CRITICALLY, do NOT use generic housing types (e.g., 'apartment', 'house', 'studio', 'property') or their misspellings as keywords.**

    Available filter parameters:
    - city: string (one of "Da Nang", "Hanoi", "Ho Chi Minh City", "Hoi An")
    - min_price: number (in USD)
    - max_price: number (in USD)
    - bedrooms: number
    - amenities: array of strings
    - location_keywords: array of strings

    **Step 1: Create the "filters" object based on the user's query.**
    **Step 2: Create the "understanding" message.** This is a single sentence explaining the search you performed.

    Examples:
    User: "da nang apartment with strong wifi"
    Response: {"filters": {"city": "Da Nang", "amenities": ["wifi_fast"]}, "understanding": "Here are apartments in Da Nang with strong wifi."}

    User: "quiet 2 bedroom property in Hoi An near the beach under $1200"
    Response: {"filters": {"city": "Hoi An", "bedrooms": 2, "max_price": 1200, "location_keywords": ["quiet", "beach"]}, "understanding": "Here are 2-bedroom properties in Hoi An near the beach under $1200."}
    `;

    const fullPrompt = `${systemPrompt}\n\nUser: "${message}"`;

    const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GOOGLE_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1000,
          responseMimeType: 'application/json',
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

    let parsedResponse;
    try {
      let cleanedJson = jsonResponse.replace(/```json|```/g, '').trim();
      parsedResponse = JSON.parse(cleanedJson);
    } catch (e) {
      console.error("Failed to parse AI JSON response:", jsonResponse);
      throw new Error("The AI failed to return valid search criteria.");
    }

    const { filters, understanding } = parsedResponse;
    let queryBuilder = supabase.from('properties').select('*, property_images(image_url, alt_text)').eq('status', 'available');

    if (filters.city) {
      queryBuilder = queryBuilder.eq('city', filters.city);
    }
    if (filters.min_price) {
      queryBuilder = queryBuilder.gte('monthly_rent_usd', filters.min_price);
    }
    if (filters.max_price) {
      queryBuilder = queryBuilder.lte('monthly_rent_usd', filters.max_price);
    }
    if (filters.bedrooms) {
      queryBuilder = queryBuilder.gte('bedrooms', filters.bedrooms);
    }
    
    if (filters.amenities && Array.isArray(filters.amenities)) {
      filters.amenities.forEach(amenity => {
        if (amenity === 'wifi_fast') {
          queryBuilder = queryBuilder.in('wifi_speed', ['fast', 'fiber']);
        } else {
          queryBuilder = queryBuilder.eq(amenity, true);
        }
      });
    }

    // Correctly handle multiple keywords with AND logic using a single .or() call
    if (filters.location_keywords && Array.isArray(filters.location_keywords) && filters.location_keywords.length > 0) {
      const keywordFilters = filters.location_keywords.map(keyword => 
        `or(description.ilike.%${keyword}%,title.ilike.%${keyword}%)`
      ).join(',');
      queryBuilder = queryBuilder.or(keywordFilters);
    }

    const { data: properties, error } = await queryBuilder.order('is_featured', { ascending: false });

    if (error) throw error;

    return new Response(JSON.stringify({
      properties: properties || [],
      understanding: understanding || `Showing results for: "${message}"`,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Critical error in function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
