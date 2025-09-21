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
  - area: string ('Beach Side', 'City Side', 'Country Side'). This is a large geographical district.
  - is_beachfront: boolean. This is a specific attribute for properties with direct beach access or view.
  - ward: string (The specific ward name, e.g., 'My An', 'Cam Pho').
  - min_price_vnd / max_price_vnd: number
  - bedrooms: number
  - amenities: array of strings.
  - has_moped_parking: boolean
  - is_riverfront: boolean
  - min_rental_period: number (in months, e.g., 1, 3, 6, 12).
  - location_keywords: array of descriptive phrases.
  - available_after: string (format: YYYY-MM-DD).

  Instructions:
  - CRITICAL: Distinguish between the geographical 'area' called "Beach Side" and the specific attribute 'is_beachfront'. A property can be in the "Beach Side" area without being 'beachfront'. If a user asks for "beachfront", set is_beachfront to true. If they ask for the "Beach Side area", set area to "Beach Side".
  - If a specific ward like 'Phuoc My' or 'Son Phong' is mentioned, extract it into the 'ward' parameter.
  
  Area Mapping Instructions:
  - 'beach side area', 'on the beach side' in Da Nang -> city: 'Da Nang', area: 'Beach Side'.
  - 'city side', 'downtown' in Da Nang -> city: 'Da Nang', area: 'City Side'.
  - 'country side' in Da Nang -> city: 'Da Nang', area: 'Country Side'.
  - 'beach side area' in Hoi An -> city: 'Hoi An', area: 'Beach Side'.
  - 'city side', 'ancient town' in Hoi An -> city: 'Hoi An', area: 'City Side'.
  - 'country side', 'rural' in Hoi An -> city: 'Hoi An', area: 'Country Side'.

  Date Instructions:
  - If a date is mentioned, convert it to YYYY-MM-DD format for 'available_after'.
  - "available now" or no date mentioned -> DO NOT include 'available_after'.

  Rental Period Instructions:
  - "long-term", "1 year", "yearly" -> min_rental_period: 12.
  - "6 months" -> min_rental_period: 6.
  - "3 months" -> min_rental_period: 3.
  - "1 month", "monthly" -> min_rental_period: 1.

  Amenity Mapping Instructions:
  - "airy" -> is_airy: true.
  - "bright" -> is_bright: true.
  - "pet-friendly" -> is_pet_friendly: true.
  - "pool" -> has_pool: true.
  - "gym" -> has_gym: true.
  - "car parking" -> has_parking: true.
  - "moped parking" -> has_moped_parking: true.
  - "riverfront", "river views", "next to the river", "riverside" -> is_riverfront: true.
  - "beachfront", "oceanfront", "seafront", "on the beach", "direct beach access", "apartments with beachfront views" -> is_beachfront: true.

  Descriptive Keyword Mapping:
  - "quiet", "peaceful" -> "quiet".
  - "spacious", "large" -> "spacious".

  Critical Rules:
  1. NEVER include generic housing types like 'apartment', 'house', 'studio', in 'location_keywords'.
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

    if (properties.length > 1) {
      const rerankPrompt = `You are a meticulous property verification AI. Your primary goal is to ensure the properties you recommend strictly match the user's core requirements.

User Query: "${message}"

Properties:
${JSON.stringify(properties.map(p => ({ id: p.id, title: p.title, description: p.description?.substring(0, 1000) })).slice(0, 15))}

Instructions:
1.  **Identify Non-Negotiable Requirements:** From the user query, identify the core, absolute requirements (e.g., "pet-friendly", "must have a pool").
2.  **Scan for Contradictions:** For each property, scan its description for explicit statements that directly contradict any non-negotiable requirement. Examples:
    *   If the user wants "pet-friendly", look for phrases like "no pets allowed", "sorry, no pets", or "pets are not permitted".
    *   If the user wants a "pool", look for phrases like "pool is under maintenance", "no pool access", or "pool is not available".
3.  **Filter and Exclude:** Create a final list of property IDs by completely removing any property that contains a direct contradiction.
4.  **Re-rank the Valid Properties:** From the filtered list, re-rank the remaining valid properties from best to worst match based on the other qualitative aspects of the user's query.
5.  **Final Output:** Return ONLY a valid JSON array of the property IDs in the new, correct, and filtered order.

Response:`;

      const rerankResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GOOGLE_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: rerankPrompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2000,
            responseMimeType: 'application/json',
          }
        }),
      });

      if (!rerankResponse.ok) throw new Error(`Google AI API error during re-ranking: ${rerankResponse.status} ${await rerankResponse.text()}`);

      const rerankData = await rerankResponse.json();
      const rerankJsonResponse = rerankData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      try {
        const rerankedIds = JSON.parse(rerankJsonResponse.replace(/```json|```/g, '').trim());
        if (Array.isArray(rerankedIds)) {
          const propertyMap = new Map(properties.map(p => [p.id, p]));
          const rerankedProperties = rerankedIds.map(id => propertyMap.get(id)).filter(Boolean);
          return new Response(JSON.stringify({
            properties: rerankedProperties,
            understanding: understandingText,
            filters: filters,
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
      } catch (e) {
        console.error("Re-ranking failed. Returning original property list. Error:", e);
      }
    }

    return new Response(JSON.stringify({
      properties: properties || [],
      understanding: understandingText,
      filters: filters,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (error) {
    console.error('Critical error in function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});