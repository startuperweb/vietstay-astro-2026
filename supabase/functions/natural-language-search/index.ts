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

    const systemPrompt = `You are an API that converts natural language real estate queries into a structured JSON object. Today's date is ${currentDate}. Respond ONLY with a valid JSON object.

  Filter Parameters (from search_properties function):
  - p_query: string (for general keywords like 'quiet', 'spacious').
  - p_city: string ('Da Nang' or 'Hoi An').
  - p_area: string ('Beach Side', 'City Side', 'Country Side').
  - p_ward: string (e.g., 'My An', 'Cam Pho').
  - p_min_price: number (in VND).
  - p_max_price: number (in VND).
  - p_min_bedrooms: number.
  - p_min_bathrooms: number.
  - p_amenities: array of strings (valid amenities are boolean column names like "is_pet_friendly", "has_pool").
  - p_has_moped_parking: boolean.
  - p_is_beachfront: boolean.
  - p_is_riverfront: boolean.
  - p_wifi_speed: string ('normal', 'fast', 'fiber').
  - p_workspace_type: string ('none', 'simple_desk', 'ergonomic_setup').
  - p_check_in: string (format: YYYY-MM-DD).
  - p_guests: number.
  - p_max_tenants: number.
  - p_min_rental_period: number (in months).

  Instructions:
  - CRITICAL: Distinguish 'area' (e.g., "Beach Side") from specific attributes (e.g., 'is_beachfront').
  - Price (VND is default): Your primary goal is to extract p_min_price and p_max_price in VND.
    - "triệu" or "trieu" means million. "10 triệu" = 10000000.
    - "under 15 million", "less than 15tr" -> "p_max_price": 15000000.
    - "over 10 million", "from 10t" -> "p_min_price": 10000000.
    - "10 to 15 million" -> "p_min_price": 10000000, "p_max_price": 15000000.
    - If no currency is mentioned, assume it is million VND. "under 10" -> "p_max_price": 10000000.
    - Only if "USD" or "$" is explicitly used, convert to VND by multiplying by 25,000.
  - Dates: "available now" or no date means DO NOT include 'p_check_in'. Otherwise, format to YYYY-MM-DD.

  Amenity Mapping (map keywords to p_amenities array):
  - "furnished" -> "is_furnished"
  - "kitchen" -> "has_kitchen"
  - "air conditioning", "ac" -> "has_air_conditioning"
  - "balcony" -> "has_balcony"
  - "pool" -> "has_pool"
  - "gym" -> "has_gym"
  - "car parking" -> "has_parking"
  - "moped parking" -> "has_moped_parking"
  - "elevator" -> "has_elevator"
  - "washing machine" -> "has_washing_machine"
  - "tv" -> "has_tv"
  - "serviced" -> "is_serviced"
  - "pet-friendly", "pets allowed" -> "is_pet_friendly"
  - "beachfront", "oceanfront" -> "is_beachfront"
  - "riverfront", "riverside" -> "is_riverfront"
  - "airy" -> "is_airy"
  - "bright" -> "is_bright"

  Specific Field Mapping:
  - "fast wifi", "strong wifi" -> p_wifi_speed: "fast"
  - "fiber internet" -> p_wifi_speed: "fiber"
  - "desk", "workspace" -> p_workspace_type: "simple_desk"
  - "ergonomic chair", "office setup" -> p_workspace_type: "ergonomic_setup"
  - "long-term", "1 year" -> p_min_rental_period: 12
  - "6 months" -> p_min_rental_period: 6
  - "for 2 people", "2 tenants" -> p_max_tenants: 2
  - "for a family of 4" -> p_max_tenants: 4, p_guests: 4

  Keyword Mapping (for p_query):
  - "quiet", "peaceful" -> "quiet"
  - "spacious", "large" -> "spacious"

  Critical Rules:
  1. NEVER include generic housing types like 'apartment', 'house', in 'p_query'.
  2. Use ONLY the parameters listed above.
  3. Respond with a single, valid JSON object and nothing else.

  Response format: {"filters": {...}, "understanding": "A single sentence in English summarizing the user's request."}`;

    const fullPrompt = `${systemPrompt}\n\nUser: "${message}"`;

    const aiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GOOGLE_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 1000,
            responseMimeType: "application/json",
          },
        }),
      },
    );

    if (!aiResponse.ok) {
      throw new Error(
        `Google AI API error: ${aiResponse.status} ${await aiResponse.text()}`,
      );
    }

    const aiData = await aiResponse.json();
    const jsonResponse = aiData.candidates?.[0]?.content?.parts?.[0]?.text
      ?.trim();
    if (!jsonResponse) throw new Error("Received an empty response from the AI.");

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(jsonResponse.replace(/```json|```/g, "").trim());
    } catch (_e) {
      throw new Error("The AI failed to return valid search criteria.");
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
        `You are an intelligent property re-ranking AI. Your goal is to re-order a list of properties to best match a user's query, not to filter them out.

User Query: "${message}"

Properties:
${
          JSON.stringify(
            properties.map((p: Property) => ({
              id: p.id,
              title: p.title,
              description: p.description?.substring(0, 1000),
            })).slice(0, 15),
          )
        }

Instructions:
1.  **Analyze the User's Intent:** Read the user's query to understand their key requirements (e.g., price, amenities, subjective qualities like "quiet").
2.  **Scan for Positive Matches:** For each property, scan its description for phrases that positively match the user's intent. A property that explicitly mentions a keyword (e.g., its price, "pet-friendly") should be ranked higher.
3.  **Scan for Contradictions:** Identify properties that directly contradict a core requirement (e.g., description says "no pets" when the user wants "pet-friendly"). These should be ranked lower.
4.  **Re-rank the Properties:** Re-order the FULL list of property IDs from best to worst match based on your analysis. Your primary job is to order the list, not to filter it. CRITICAL: Do NOT exclude properties from the list, even if they don't seem to have a strong match. Return all original IDs.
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
        const rerankedIds = JSON.parse(
          rerankJsonResponse.replace(/\`\`\`json|\`\`\`/g, "").trim(),
        );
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
