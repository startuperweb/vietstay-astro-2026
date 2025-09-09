import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-control-allow-origin': '*',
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

    // --- START: ENHANCED SYSTEM PROMPT WITH ADVANCED PRICE HANDLING ---
    const systemPrompt = `You are an API that converts natural language real estate queries into a structured JSON object. Respond ONLY with a valid JSON object.
    
    Filter Parameters:
    - city: string or array of strings (one or more of "Da Nang", "Hoi An").
    - min_price_vnd / max_price_vnd: number
    - bedrooms: number
    - amenities: array of strings.
    - location_keywords: array of descriptive phrases.

    Price Instructions:
    - For queries like "over X", "above X", "from X", or "at least X", use "min_price_vnd".
    - For queries like "under X", "below X", "up to X", or "less than X", use "max_price_vnd".
    - For queries like "between X and Y", use both "min_price_vnd" and "max_price_vnd".

    Amenity Mapping Instructions:
    - This is your highest priority. If a query contains any of the following terms, you MUST map them to the corresponding amenity value.
    - For "pet-friendly", use "is_pet_friendly".
    - For "airy", use "is_airy".
    - For "bright", use "is_bright".
    - For "pool", use "has_pool"; "gym", use "has_gym"; "parking", use "has_parking"; "furnished", use "is_furnished"; "kitchen", use "has_kitchen"; "TV", use "has_tv"; "balcony", use "has_balcony"; "elevator", use "has_elevator"; "washing machine", use "has_washing_machine"; "serviced", use "is_serviced"; "air conditioning" or "AC", use "has_air_conditioning"; "fast wifi", use "wifi_fast".

    Keyword Instructions:
    - Use 'location_keywords' for descriptive terms NOT covered by Amenity Mapping (e.g., "quiet", "beachfront").

    **Examples of Correct Behavior:**
    - User: "pet-friendly places under 10 million"
    - You MUST respond: {"filters": {"amenities": ["is_pet_friendly"], "max_price_vnd": 10000000}, "understanding": "Searching for pet-friendly places under 10 million."}
    
    - User: "furnished apartments over 20 million in Hoi An"
    - You MUST respond: {"filters": {"amenities": ["is_furnished"], "min_price_vnd": 20000000, "city": "Hoi An"}, "understanding": "Searching for furnished apartments over 20 million in Hoi An."}

    - User: "2 bedroom house between 15 and 25 million"
    - You MUST respond: {"filters": {"bedrooms": 2, "min_price_vnd": 15000000, "max_price_vnd": 25000000}, "understanding": "Searching for 2 bedroom houses between 15 and 25 million."}

    Critical Rules:
    1. NEVER include generic housing types like 'apartment', 'house', 'place', 'home' in 'location_keywords'.
    2. ALWAYS prioritize Amenity and Price instructions.
    3. Respond with a single, valid JSON object and nothing else.

    Response format: {"filters": {...}, "understanding": "A single sentence in English summarizing the user's request."}`;
    // --- END: ENHANCED SYSTEM PROMPT ---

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
      console.error("Failed to parse AI response:", jsonResponse); // Added for better debugging
      throw new Error("The AI failed to return valid search criteria.");
    }

    const filters = parsedResponse.filters || {};
    const understanding = parsedResponse.understanding;
    
    console.log("AI FILTERS RECEIVED:", JSON.stringify(filters, null, 2));

    const understandingText = typeof understanding === 'string'
      ? understanding
      : `I understood your query as: "${message}"`;

    let queryBuilder = supabase.from('properties').select('*, property_images(image_url, alt_text)');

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

    const genericHousingTerms = new Set(['apartment', 'apartments', 'house', 'houses', 'studio', 'studios', 'property', 'properties', 'place', 'places', 'home', 'homes']);
    const validKeywords = (Array.isArray(filters.location_keywords) ? filters.location_keywords : []).filter(kw => typeof kw === 'string' && kw);
    const cleanedKeywords = validKeywords.filter(kw => !genericHousingTerms.has(kw.toLowerCase()));

    if (cleanedKeywords.length > 0) {
      const keywordOrFilter = cleanedKeywords.flatMap(kw => [
        `title.ilike.%${kw}%`,
        `description.ilike.%${kw}%`
      ]).join(',');
      queryBuilder = queryBuilder.or(keywordOrFilter);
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