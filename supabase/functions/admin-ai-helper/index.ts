import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        console.log("--- Edge Function: admin-ai-helper START ---");
        const body = await req.json();
        const { action, content, title } = body;
        const GOOGLE_API_KEY = Deno.env.get("GOOGLE_API_KEY");

        console.log(`Action: ${action}`);
        console.log(`Content length: ${content?.length || 0}`);
        console.log(`Google API Key configured: ${!!GOOGLE_API_KEY}`);

        // DIAGNOSTIC ACTION: Returns immediately to prove connectivity
        if (action === "ping") {
            console.log("Ping received, returning OK");
            return new Response(JSON.stringify({ status: "ok", message: "Edge Function is reachable", timestamp: new Date().toISOString() }), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
        }

        if (!GOOGLE_API_KEY) {
            console.error("CRITICAL: GOOGLE_API_KEY is not set.");
            throw new Error("GOOGLE_API_KEY is not set. Please set it using 'supabase secrets set GOOGLE_API_KEY=...'");
        }

        // Create an AbortController for a 30-second timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            console.log("TIMEOUT: Aborting Gemini API call after 30s");
            controller.abort();
        }, 30000);

        let prompt = "";
        const model = "gemini-flash-lite-latest"; // Reverting to lite-latest as per user

        if (action === "extract-features") {
            prompt = `You are a specialized Real Estate Data Assistant. Analyze the property description below and extract a structured JSON object representing its features.
            
            RULES:
            1. Respond ONLY with valid JSON.
            2. For booleans: true if mentioned/implied, false otherwise.
            3. wifi_speed: 'normal' (default), 'fast' (50-100), 'fiber' (100+).
            4. workspace_type: 'none', 'simple_desk', 'ergonomic_setup'.
            5. Map Vietnamese terms carefully (e.g., "full nội thất" -> is_furnished: true, "có thang máy" -> has_elevator: true).

            DB COLUMNS TO EXTRACT:
            - is_serviced, is_furnished, is_pet_friendly, is_beachfront, is_riverfront
            - has_pool, has_gym, has_balcony, has_kitchen, has_tv, has_parking
            - has_moped_parking, has_elevator, has_washing_machine, has_air_conditioning
            - is_airy, is_bright, wifi_speed, workspace_type, bedrooms, bathrooms, floor_number

            Description to analyze:
            "${content}"`;
        } else if (action === "translate-content") {
            const languages = ["vi", "en", "ru", "ko", "zh", "ja", "fr", "de", "es"];
            prompt = `You are a luxury real estate copywriter and translator.
            First, take the source Title and Description below and REDRAFT them into highly professional, luxurious, engaging, and polished English real estate copy. 
            Do NOT simply copy the source. Improve its flow, tone, and appeal for high-end clients.
            Then, translate this newly polished English version into the other languages requested.
            Languages required: ${languages.join(", ")}.
            Respond ONLY with a JSON object.

            FORMAT:
            {
              "title_i18n": { "vi": "...", "en": "(polished english title)", "ru": "...", "ko": "...", "zh": "...", "ja": "...", "fr": "...", "de": "...", "es": "..." },
              "description_i18n": { "vi": "...", "en": "(polished english description)", ... }
            }

            Source Title: "${title}"
            Source Description: "${content}"`;
        } else if (action === "generate-seo") {
            const { seo_context } = body;
            prompt = `You are an expert real estate SEO specialist. Generate optimized metadata for the following property.
            
            Property Context:
            Title: "${title}"
            Description: "${content}"
            
            Global SEO Strategy (from database):
            Keywords: ${seo_context?.keywords?.join(', ')}
            Target Audience: ${seo_context?.target_audience}
            Brand Voice: ${seo_context?.brand_voice}
            Additional Facts: ${seo_context?.additional_facts}
            
            RULES:
            1. Respond ONLY with valid JSON.
            2. url_slug: Lowercase, hyphen-separated, SEO-friendly (e.g., "luxury-villa-my-khe"). Do NOT include the domain.
            3. meta_title: 50-60 characters maximum. Compelling.
            4. meta_description: 150-160 characters maximum. Include key selling points and a call to action.

            FORMAT:
            {
              "url_slug": "...",
              "meta_title": "...",
              "meta_description": "..."
            }`;
        } else {
            throw new Error("Invalid action: " + action);
        }

        try {
            console.log(`Calling Gemini API (${model})...`);
            const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GOOGLE_API_KEY}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { 
                            temperature: 0.0,
                            response_mime_type: "application/json" 
                        },
                    }),
                    signal: controller.signal
                }
            );

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorBody = await response.text();
                console.error(`Gemini API error (${response.status}):`, errorBody);
                throw new Error(`Gemini API error: ${response.status}`);
            }

            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
            
            console.log("Raw Response received.");
            const extracted = text.match(/\{[\s\S]*\}/)?.[0] || text;
            const result = JSON.parse(extracted);

            return new Response(JSON.stringify(result), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
            });

        } catch (fetchError: any) {
            if (fetchError.name === 'AbortError') {
                console.error("Gemini API request timed out after 30 seconds.");
                throw new Error("Gemini API request timed out (30s)");
            }
            throw fetchError;
        }

    } catch (error: any) {
        console.error("Edge Function Error:", error.message);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
});
