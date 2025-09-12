import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { format } from "https://deno.land/std@0.208.0/datetime/mod.ts";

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
    
    const today = new Date();
    const currentDate = format(today, "yyyy-MM-dd");

    const systemPrompt = `You are an API that converts natural language real estate queries into a structured JSON object. Today's date is ${currentDate}. Respond ONLY with a valid JSON object.
    
    Filter Parameters:
    - city: string ('Da Nang' or 'Hoi An').
    - area: string ('Beach Side', 'City Side', 'Country Side', or a specific ward name).
    - min_price_vnd / max_price_vnd: number
    - bedrooms: number
    - amenities: array of strings.
    - location_keywords: array of descriptive phrases.
    - available_after: string (format: YYYY-MM-DD).

    Area Mapping Instructions:
    - If the query mentions 'beach side' or 'near the beach' in Da Nang, set city to 'Da Nang' and area to 'Beach Side'.
    - If the query mentions 'city side' or 'downtown' in Da Nang, set city to 'Da Nang' and area to 'City Side'.
    - If the query mentions 'country side' in Da Nang, set city to 'Da Nang' and area to 'Country Side'.
    - If the query mentions 'beach side' in Hoi An, set city to 'Hoi An' and area to 'Beach Side'.
    - If the query mentions 'city side' or 'ancient town' in Hoi An, set city to 'Hoi An' and area to 'City Side'.
    - If the query mentions 'country side' or 'rural' in Hoi An, set city to 'Hoi An' and area to 'Country Side'.

    Date Instructions:
    - If the user specifies a date, you MUST convert it to YYYY-MM-DD format and place it in 'available_after'.
    - Examples:
      - "available next month" -> calculate the first day of next month.
      - "in September" -> calculate the first day of the upcoming September.
      - "after October 15th" -> calculate the date for the upcoming Oct 15.
      - "available now" or no date mentioned -> DO NOT include 'available_after'.

    Amenity Mapping Instructions:
    - For "pet-friendly", "pets allowed", or "dog-friendly", use "is_pet_friendly".
    - For "airy", use "is_airy".
    - For "bright", use "is_bright".
    - For "pool", use "has_pool"; "gym", use "has_gym"; "parking", use "has_parking"; "furnished", use "is_furnished"; "kitchen", use "has_kitchen"; "TV", use "has_tv"; "balcony", use "has_balcony"; "elevator", use "has_elevator"; "washing machine", use "has_washing_machine"; "serviced", use "is_serviced"; "air conditioning", use "has_air_conditioning"; "fast wifi", use "wifi_fast".

    Descriptive Keyword Mapping:
    - For "quiet", "calm", "peaceful", or "serene", use the keyword "quiet".
    - For "spacious", "roomy", or "large", use the keyword "spacious".
    - For "beachfront", "beach front", use the keyword "beachfront".

    Critical Rules:
    1. NEVER include generic housing types like 'apartment', 'house', 'studio', 'property', 'place', 'home', or their plurals in 'location_keywords'.
    2. Respond with a single, valid JSON object and nothing else.

    Response format: {"filters": {...}, "understanding": "A single sentence in English summarizing the user's request."}`;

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

    const { data: properties, error } = await supabase.rpc('search_properties_new', { filters });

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
