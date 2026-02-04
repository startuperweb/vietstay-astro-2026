import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { format } from "std/datetime/mod.ts";
import { corsHeaders } from "./cors.ts";
import type { Database } from "./database.types.ts";

type Property = Database["public"]["Functions"]["search_properties"]["Returns"][number];

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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
    if (!message || typeof message !== "string") {
      throw new Error('"query" is required and must be a string');
    }

    const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const today = new Date();
    const currentDate = format(today, "yyyy-MM-dd");

    const systemPrompt = `You are an API that converts natural language queries into a structured JSON object for a database function. Today's date is ${currentDate}. Respond ONLY with a valid JSON object.

  Your task is to create a 'filters' object. Every key in this object MUST start with 'p_'.

  Filter Parameters:
  - p_query: string. For general keywords ('quiet') and specific landmarks ('Cầu Rồng').
  - p_city: string ('Da Nang' or 'Hoi An').
  - p_area: string ('Beach Side', 'City Side', 'Country Side').
  - p_ward: string.
  - p_min_price: number (in VND).
  - p_max_price: number (in VND).
  - p_min_bedrooms: number.
  - p_min_bathrooms: number.
  - p_amenities: array of strings (for required features).
  - p_negative_amenities: array of strings (for excluded features).
  - p_wifi_speed: string ('normal', 'fast', 'fiber').
  - p_workspace_type: string ('none', 'simple_desk', 'ergonomic_setup').
  - p_check_in: string (format: YYYY-MM-DD).
  - p_max_tenants: number.
  - p_min_rental_period: number (in months).

  CRITICAL Instructions:
  1.  **Amenity Rule:** ALL boolean-like features (e.g., pool, gym, pet-friendly, beachfront) MUST be placed inside the 'p_amenities' or 'p_negative_amenities' array. DO NOT create top-level keys like "p_is_pet_friendly".
  2.  **Price Rule (VND is default):**
      - "triệu" or "trieu" means million. "10 triệu" = 10000000.
      - "under 10 million" -> "p_max_price": 10000000.
      - "over 15 million" -> "p_min_price": 15000000.
      - "between 10 and 15 million" -> "p_min_price": 10000000, "p_max_price": 15000000.
      - "around 20 million" -> Create a +/- 10% range: "p_min_price": 18000000, "p_max_price": 22000000.
      - If no currency is mentioned ("under 10"), assume million VND.
  3.  **Landmark Rule:** Put specific locations like 'Cầu Rồng' or 'Dragon Bridge' into 'p_query'.

  Example Queries & Correct Output:
  - User: "pet-friendly places" -> {"filters": {"p_amenities": ["is_pet_friendly"]}}
  - User: "apartments with a pool and a gym" -> {"filters": {"p_amenities": ["has_pool", "has_gym"]}}
  - User: "apartments near Cầu Rồng for 15 triệu" -> {"filters": {"p_query": "Cầu Rồng", "p_max_price": 15000000}}
  - User: "2 bedrooms without a gym" -> {"filters": {"p_min_bedrooms": 2, "p_negative_amenities": ["has_gym"]}}
  - User: "beachfront apartment" -> {"filters": {"p_amenities": ["is_beachfront"]}}

  Final JSON format: {"filters": {...}, "understanding": "A single sentence in English summarizing the user's request."}`;

    const fullPrompt = `${systemPrompt}\n\nUser: "${message}"`;

    const aiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GOOGLE_API_KEY}`,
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
    const jsonResponse = aiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!jsonResponse) throw new Error("Received an empty response from the AI.");

    let parsedResponse;
    try {
        const extracted = jsonResponse.match(/\{[\s\S]*\}/)?.[0] || jsonResponse;
        parsedResponse = JSON.parse(extracted);
    } catch (_e) {
        console.error("Failed to parse AI JSON response:", jsonResponse);
        throw new Error(`The AI returned malformed JSON. Response: ${jsonResponse}`);
    }

    const filters = parsedResponse.filters || {};
    const understanding = parsedResponse.understanding;

    const understandingText = typeof understanding === "string"
      ? understanding
      : `I understood your query as: "${message}"`;

    let properties, error;
    try {
      const rpcResponse = await supabase.rpc("search_properties", filters);
      properties = rpcResponse.data;
      error = rpcResponse.error;
    } catch (rpcError) {
      console.error("Database RPC error:", rpcError);
      throw new Error(`Database error: ${(rpcError as Error).message}`);
    }

    if (error) throw error;

    if (properties && properties.length > 1) {
      const rerankPrompt =
        `You are an intelligent property re-ranking AI. Your goal is to re-order a list of properties to best match a user's query.

User Query: "${message}"

Properties:
${
          JSON.stringify(
            properties.map((p: Property) => ({
              id: p.id,
              title: p.title,
              description: p.description?.substring(0, 1000),
              // Include structured data for better ranking
              bedrooms: p.bedrooms,
              monthly_rent_vnd: p.monthly_rent_vnd,
              is_pet_friendly: p.is_pet_friendly
            })),
          )
        }

Instructions:
1.  **Analyze the User's Intent:** Identify key requirements from the query (price, amenities, subjective qualities like "nice", "beautiful", "good vibes").
2.  **Handle Subjectivity:** For subjective terms, look for proxy indicators in the descriptions. A query for "nice apartment" should rank properties with descriptions containing words like "stunning", "modern", "renovated", or "beautiful" higher.
3.  **Handle Poor Data:** If a property's description is very short or uninformative, DO NOT penalize it. Instead, base its ranking primarily on how well its structured data (price, bedrooms, etc.) matches the user's query.
4.  **Re-rank the Properties:** Re-order the FULL list of property IDs from best to worst match. Your primary job is to order the list, not to filter it.
5.  **Final Output:** Return ONLY a valid JSON array of ALL the original property IDs, in the new, correctly re-ranked order.

Response:`;

      const rerankResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GOOGLE_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: rerankPrompt }] }],
            generationConfig: {
              temperature: 0.2,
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
        const rerankExtracted = rerankJsonResponse.match(/\[[\s\S]*\]/)?.[0] || rerankJsonResponse;
        const rerankedIds = JSON.parse(rerankExtracted);
        if (Array.isArray(rerankedIds)) {
          const propertyMap = new Map(properties.map((p: Property) => [p.id, p]));
          const rerankedProperties = rerankedIds.map((id) =>
            propertyMap.get(id)
          ).filter(Boolean);
          return new Response(
            JSON.stringify({
              properties: rerankedProperties,
              understanding: understandingText,
              filters: filters,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
      } catch (e) {
        console.error(
          "Re-ranking failed. Returning original property list. Error:",
          e,
        );
      }
    }

    return new Response(
      JSON.stringify({
        properties: properties || [],
        understanding: understandingText,
        filters: filters,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
