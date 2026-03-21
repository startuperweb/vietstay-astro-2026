import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
import { format } from "https://deno.land/std@0.168.0/datetime/mod.ts";
import { corsHeaders } from "./cors.ts";
import type { Database } from "./database.types.ts";
// Force deployment with updated model identifier: gemini-flash-lite-latest

type Property = Database["public"]["Functions"]["search_properties_v2"]["Returns"][number];

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Edge Function natural-language-search: Request received");
    const GOOGLE_API_KEY = Deno.env.get("GOOGLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY",
    );

    if (!GOOGLE_API_KEY) throw new Error("Google API key not configured");
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Supabase configuration missing");
    }

    const { query: message } = await req.json();
    console.log("User query:", message);
    if (!message || typeof message !== "string") {
      throw new Error('"query" is required and must be a string');
    }

    const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const today = new Date();
    const currentDate = format(today, "yyyy-MM-dd");

    const systemPrompt = `You are an expert Real Estate Broker Assistant for "Danang Dream Rentals". Your goal is to interpret a user's natural language request and convert it into a strict set of database filters.

  Today's date is ${currentDate}. Respond ONLY with a valid JSON object.

  Your task is to create a 'filters' object. Every key in this object MUST start with 'p_'.

  Filter Parameters:
  - p_query: string. ***STRICTLY FOR PROPER NOUNS ONLY***. Use this ONLY for specific Building Names (e.g., 'Hiyori', 'Monarchy', 'Azura', 'FHome'), Specific Streets (e.g., 'An Thuong', 'Le Quang Dao'), or Famous Landmarks (e.g., 'Dragon Bridge', 'My Khe Beach'). **NEVER** put adjectives or general nouns here.
  - p_city: string ('Da Nang', 'Hoi An', or 'All Cities'). 
      * IF the query mentions BOTH EXPLICIT NAMES "Da Nang" AND "Hoi An", you MUST set this to "All Cities".
      * IF the query mentions NO city, you MUST set this to "All Cities". Do not assume a city based on words like 'city'.
      * ONLY set to "Da Nang" or "Hoi An" if the user explicitly types the exact name "Da Nang" (or "Danang") or "Hoi An".
  - p_area: string ('Beach Side', 'City Side', 'Country Side').
      * "Near the beach", "Close to beach", "Beach area" -> "Beach Side"
      * "Near the river", "Close to river", "River area" -> "City Side"
  - p_ward: string.
  - p_min_price: number (in VND).
  - p_max_price: number (in VND).
  - p_min_bedrooms: number.
  - p_min_bathrooms: number.
  - p_amenities: array of strings (requirements the property MUST HAVE).
  - p_negative_amenities: array of strings (features the property MUST NOT HAVE, e.g. if the user says "no pets", add "is_pet_friendly" here).
  - p_is_beachfront: boolean. Set to true if the user wants beachfront, beach view, or direct beach access.
  - p_is_riverfront: boolean. Set to true if the user wants riverfront or river view.
  - p_has_moped_parking: boolean. Set to true if the user explicitly asks for moped or bike parking.
  - p_wifi_speed: string ('normal', 'fast', 'fiber').
  - p_workspace_type: string ('none', 'simple_desk', 'ergonomic_setup').
  - p_check_in: string (format: YYYY-MM-DD).
  - p_guests: number.
  - p_max_tenants: number.
  - p_min_rental_period: number (in months).

  CRITICAL Instructions for "p_query":
  1.  **NO ADJECTIVES:** Words like "luxury", "modern", "quiet", "peaceful", "spacious", "clean", "cheap", "best", "nice" MUST NOT go into 'p_query'. These are subjective vibes. You should filter by price/amenities if possible, but leave the "vibe" matching for the Re-ranking step.
  2.  **NO GENERIC TYPES:** Words like "apartment", "studio", "villa", "house", "room" MUST NOT go into 'p_query'.
  3.  **ONLY ENTITIES:** Only put names of things that would definitely be in a title or address.
      - User: "Quiet luxury apartment in Hiyori" -> p_query: "Hiyori" (Hiyori is a building).
      - User: "Quiet luxury apartment" -> p_query: "" (Empty).

  CRITICAL Instructions for Amenities:
  1.  **Strict Mapping:** Map user requirements to these EXACT strings:
      ['is_serviced', 'has_balcony', 'has_pool', 'has_gym', 'has_tv', 'has_kitchen', 'is_airy', 'is_bright', 'has_parking', 'has_elevator', 'is_furnished', 'has_washing_machine', 'has_air_conditioning', 'is_pet_friendly'].
  2.  **Positive vs Negative:** If they want it, put the string in 'p_amenities'. If they explicitly DO NOT want it ("no pets", "without pool"), put the string in 'p_negative_amenities'.
  3.  **Booleans Only:** ALL boolean features go here EXCEPT for beachfront, riverfront, and moped parking which use their own top-level p_ keys.

  CRITICAL Instructions for Price (VND default):
  1.  "triệu"/"trieu" = million (10^6). "10 triệu" = 10000000.
  2.  "luxury" or "high end" -> Set p_min_price: 20000000 (unless user sets a budget).
  3.  "cheap" or "budget" -> Set p_max_price: 10000000.

  Example Output:
  - User: "The most luxurious apartments you have" -> {"filters": {"p_min_price": 25000000, "p_query": ""}, "understanding": "...", "is_generalized_search": false}
  - User: "City center locations" -> {"filters": {"p_city": "All Cities", "p_area": "City Side"}, "understanding": "...", "is_generalized_search": false}
  - User: "quiet and peaceful area with luxurious standard" -> {"filters": {"p_min_price": 20000000, "p_query": ""}, "understanding": "...", "is_generalized_search": false}
  - User: "show me all properties" -> {"filters": {}, "understanding": "...", "is_generalized_search": true}
  - User: "apartments in Da Nang" -> {"filters": {"p_city": "Da Nang"}, "understanding": "...", "is_generalized_search": true}

  Final JSON format: {"filters": {...}, "understanding": "A single sentence in English summarizing the user's request.", "is_generalized_search": boolean}`;

    const fullPrompt = `${systemPrompt}\n\nUser: "${message}"`;

    console.log("Calling Google AI API with query...");
    const aiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${GOOGLE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: {
            temperature: 0.0,
            maxOutputTokens: 1000,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    if (!aiResponse.ok) {
      const errorBody = await aiResponse.text();
      throw new Error(
        `Google AI API error: ${aiResponse.status} ${errorBody}`,
      );
    }

    const aiData = await aiResponse.json();
    console.log("AI Response received from Google");
    const jsonResponse = aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!jsonResponse) {
      console.error("AI Response candidates structure:", JSON.stringify(aiData.candidates));
      throw new Error("Received an empty response from the AI.");
    }

    let parsedResponse;
    try {
      const extracted = jsonResponse.match(/\{[\s\S]*\}/)?.[0] || jsonResponse;
      parsedResponse = JSON.parse(extracted);
      console.log("Parsed AI filters:", JSON.stringify(parsedResponse.filters));
    } catch (_e) {
      console.error("Failed to parse AI JSON response:", jsonResponse);
      throw new Error(`The AI returned malformed JSON. Response: ${jsonResponse}`);
    }

    const filters = parsedResponse.filters || {};

    // --- SANITIZATION BLOCK ---
    // 1. Validate Amenities against DB schema
    const allowedAmenities = new Set([
      'is_serviced', 'has_balcony', 'has_pool', 'has_gym', 'has_tv', 'has_kitchen',
      'is_airy', 'is_bright', 'has_parking', 'has_elevator',
      'is_furnished', 'has_washing_machine', 'has_air_conditioning', 'is_pet_friendly'
    ]);

    if (filters.p_amenities && Array.isArray(filters.p_amenities)) {
      filters.p_amenities = filters.p_amenities.filter((a: string) => allowedAmenities.has(a));
    }
    if (filters.p_negative_amenities && Array.isArray(filters.p_negative_amenities)) {
      filters.p_negative_amenities = filters.p_negative_amenities.filter((a: string) => allowedAmenities.has(a));
    }

    // 2. Sanitize p_query (Safety Net)
    if (filters.p_query) {
      const forbiddenWords = [
        "luxury", "luxurious", "beautiful", "modern", "quiet", "peaceful", "calm",
        "private", "safe", "secure", "cheap", "best", "nice", "clean", "spacious",
        "high-end", "premium", "area", "standard", "place", "places", "location", "with", "and", "in", "a", "the",
        "apartment", "apartments", "studio", "studios", "room", "rooms", "villa", "villas", "house", "houses", "flat", "flats",
        "pet", "pets", "friendly", "pet-friendly", "dog", "cat", "dogs", "cats",
        "pool", "gym", "balcony", "view", "beach", "river", "center", "city",
        "beachfront", "riverfront", "oceanfront"
      ];
      let cleanedQuery = filters.p_query;

      forbiddenWords.forEach(word => {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        cleanedQuery = cleanedQuery.replace(regex, '');
      });
      
      // Additional cleanup for leftover hyphen from "pet-friendly" if split
      cleanedQuery = cleanedQuery.replace(/-/g, ' ');

      cleanedQuery = cleanedQuery.replace(/\s+/g, ' ').trim();

      if (cleanedQuery.length === 0 || cleanedQuery.length < 2) {
        delete filters.p_query;
      } else {
        filters.p_query = cleanedQuery;
      }
    }

    // 3. Remove zero/empty/default values to let DB defaults handle them (Fix for zero-results bug)
    Object.keys(filters).forEach(key => {
      const val = filters[key];
      // Strip 0 for numeric fields (except guests if specified as 0, but usually min 1)
      // Strip empty strings
      // Strip "none" for workspace/wifi
      // Strip "All Cities" for city
      if (
        val === 0 || 
        val === false ||
        val === "" || 
        val === "none" || 
        val === "Any" ||
        (val === "All Cities") ||
        (val === "All Areas") ||
        (val === "All Wards") ||
        (Array.isArray(val) && val.length === 0)
      ) {
        delete filters[key];
      }
    });

    // --------------------------

    const understanding = parsedResponse.understanding;
    const isGeneralizedSearch = parsedResponse.is_generalized_search === true;

    const understandingText = typeof understanding === "string"
      ? understanding
      : `I understood your query as: "${message}"`;

    let properties, error;
    try {
      console.log(`Calling database search_properties_v2 RPC with filters (isGeneralized=${isGeneralizedSearch}):`, JSON.stringify(filters));
      const rpcResponse = await supabase.rpc("search_properties_v2", filters);
      properties = rpcResponse.data;
      error = rpcResponse.error;
      console.log(`Database returned ${properties?.length || 0} properties`);
    } catch (rpcError) {
      console.error("Database RPC error:", rpcError);
      throw new Error(`Database error: ${(rpcError as Error).message}`);
    }

    if (error) throw error;

    if (properties && properties.length > 0 && !isGeneralizedSearch) {
      const rerankPrompt =
        `You are an intelligent Property Broker Assistant. I have found ${properties.length} candidate properties matching the user's hard filters (location, price, etc.).
        
Your job is to READ the descriptions and titles of these candidates and rank them by how well they match the user's *specific semantic requests* (vibe, atmosphere, specific features).

User Query: "${message}"

Candidate Properties:
${JSON.stringify(
          properties.map((p: Property) => ({
            id: p.id,
            title: p.title,
            description: p.description?.substring(0, 1000),
            bedrooms: p.bedrooms,
            monthly_rent_vnd: p.monthly_rent_vnd,
            features: [
              p.has_pool ? "Pool" : null,
              p.has_gym ? "Gym" : null,
              p.is_pet_friendly ? "Pet Friendly" : null,
              p.is_beachfront ? "Beachfront" : null
            ].filter(Boolean).join(", ")
          })),
        )
        }

Ranking Instructions:
1.  **Match the Vibe:** If the user wants "quiet", "peaceful", "calm", look for those words OR synonyms (private, secluded, soundproof, residential area) in the description. Properties describing "bustling" or "center of action" should be ranked lower.
2.  **Match the Standard:** If user wants "luxury", "high end", look for "modern", "renovated", "premium", "newly built".
3.  **Handle Unique Words:** If the user uses specific or unique descriptive words not covered by filters (e.g., "artistic", "minimalist", "huge terrace", "no construction"), you MUST read the descriptions carefully to find these. Score matches significantly higher.
4.  **Handle Synonyms:** User asked for "${message}". Interpret this broadly. "Work from home" -> look for "desk", "fast wifi", "quiet".
5.  **Rank, Don't Filter:** Return ALL valid property IDs, but ordered from Best Match to Worst Match. Your list must exactly mirror your logical ranking.
6.  **Reasoning Metadata:** You MUST also provide a summary explaining the categorization. **CRITICAL: When referring to specific properties in your explanation, you MUST use their Title, NEVER their ID. DO NOT state specific rank numbers (like "Property X is ranked last") because the UI handles displaying them.**
7.  **Match Count:** The properties provided to you have already passed strict database filters. However, you should evaluate how many of them perfectly match the *semantic/vibe* request. Your \`perfect_match_count\` represents how many of the top-ranked properties are truly perfect fits for the vibe.

Final Output: Return a JSON object with:
- "ordered_ids": [array of all property IDs EXACTLY ordered from best matching to worst matching]
- "perfect_match_count": number (Count of properties that perfectly fit the "vibe" and semantic request. This MUST be <= the total number of property IDs returned.)
- "summary": (A concise, friendly explanation of why you chose these. Use property Titles. e.g., "I found 2 perfect matches. The Industrial Loft is a great central option, while The Monarchy offers a quiet area.")`;

      console.log(`Sending ${properties.length} properties for re-ranking...`);

      const rerankResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${GOOGLE_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: rerankPrompt }] }],
            generationConfig: {
              temperature: 0.1, // Lower temperature for more stable JSON
              maxOutputTokens: 2000,
              responseMimeType: "application/json",
            },
          }),
        },
      );

      if (!rerankResponse.ok) {
        throw new Error(
          `Google AI API error during re-ranking: ${rerankResponse.status} ${await rerankResponse.text()}`,
        );
      }

      const rerankData = await rerankResponse.json();
      const rerankJsonResponse = rerankData.candidates?.[0]?.content?.parts?.[0]
        ?.text?.trim();

      try {
        const rerankExtracted = rerankJsonResponse.match(/\{[\s\S]*\}/)?.[0] || rerankJsonResponse;
        const rerankResult = JSON.parse(rerankExtracted);

        // Support both snake_case and camelCase from AI
        const orderedIds = rerankResult.ordered_ids || rerankResult.orderedIds;
        const perfectCount = rerankResult.perfect_match_count ?? rerankResult.perfectMatchCount;
        const summary = rerankResult.summary || rerankResult.explanation;

        if (orderedIds && Array.isArray(orderedIds)) {
          const propertyMap = new Map(properties.map((p: any) => [p.id, p]));
          
          // 1. Get properties the AI explicitly ranked
          const rerankedProperties = orderedIds.map((id: string) =>
            propertyMap.get(id)
          ).filter(Boolean);

          // 2. Find any properties the AI dropped or forgot, and append them to the end
          const rankedIds = new Set(rerankedProperties.map((p: any) => p.id));
          const omittedProperties = properties.filter((p: any) => !rankedIds.has(p.id));
          
          const finalProperties = [...rerankedProperties, ...omittedProperties];

          console.log(`Re-ranking successful. Perfect matches: ${perfectCount}, Original total: ${properties.length}, Final total: ${finalProperties.length}`);

          return new Response(
            JSON.stringify({
              properties: finalProperties,
              understanding: understandingText,
              filters: filters,
              reasoning: {
                perfect_match_count: typeof perfectCount === 'number' ? perfectCount : finalProperties.length,
                summary: summary || "I've re-ordered these results to better match your specific request."
              }
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
      } catch (e) {
        console.error("Re-ranking parse failed:", e, "Raw AI output:", rerankJsonResponse);
      }
    }

    return new Response(
      JSON.stringify({
        properties: properties || [],
        understanding: understandingText,
        filters: filters,
        reasoning: {
          perfect_match_count: isGeneralizedSearch ? 0 : (properties?.length || 0),
          summary: isGeneralizedSearch
            ? (properties && properties.length > 0 ? `Here are all the properties you requested.` : "I couldn't find any matching properties.")
            : (properties && properties.length > 0 
                ? `I found ${properties.length} options that match your core criteria.` 
                : "I couldn't find any exact matches, but please try adjusting your filters.")
        }
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Edge Function Error:", error);
    return new Response(JSON.stringify({
      error: (error as Error).message,
      stack: (error as Error).stack,
      details: "Check function logs for full trace"
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});