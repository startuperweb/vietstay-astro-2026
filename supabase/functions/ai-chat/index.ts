import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// --- AI CHAT FUNCTION DISABLED FOR MVP ---
// This function is temporarily disabled by pointing to a non-existent AI model.
// To re-enable, change 'gemini-2.6-flash-lite' back to a valid model name.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// --- DISABLED MODEL NAME ---
const DISABLED_MODEL = 'gemini-2.6-flash-lite'; // This model does not exist
const ENABLED_MODEL = 'gemini-2.5-flash-lite';  // The actual model to use when enabled

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, history } = await req.json();

    // Immediately return an error as the feature is disabled.
    return new Response(JSON.stringify({ error: 'The AI chat feature is temporarily disabled.' }), {
      status: 403, // Forbidden
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

    /*
    // Original function logic is preserved below for easy re-activation.
    if (!message || !message.trim()) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const formattedHistory = (history || [])
      .map(msg => `${msg.type === 'user' ? 'User' : 'AI'}: ${msg.content}`)
      .join('\n');

    const googleApiKey = Deno.env.get('GOOGLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!googleApiKey) throw new Error('GOOGLE_API_KEY is not set');
    if (!supabaseUrl || !supabaseServiceKey) throw new Error('Supabase credentials are not set');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const analysisPrompt = `Analyze the latest user message in the context of the following conversation history. Determine if the user is looking for apartments/properties to rent. If yes, extract or update search criteria in JSON format based on the new information. If no, respond with just "CHAT".

Conversation History:
${formattedHistory}

Latest User Message: "${message}"

If the user is looking for properties, respond with ONLY a JSON object containing relevant search criteria.
{
  "searchProperties": true,
  "city": "Da Nang|Hoi An|Hanoi|Ho Chi Minh City|all",
  "area": "specific area/district name if mentioned or null",
  "maxPrice": number (in USD),
  "minPrice": number (in USD),
  "bedrooms": "1|2|3|4+|any",
  "amenities": ["pool", "gym", "parking", "wifi", "kitchen", "tv", "aircon", "balcony", "elevator"],
  "keywords": "extract relevant keywords"
}

If the user is just chatting, respond with: CHAT`;

    const analysisResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${DISABLED_MODEL}:generateContent?key=${googleApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: analysisPrompt }] }],
        generationConfig: { maxOutputTokens: 300, temperature: 0.1 }
      }),
    });

    const analysisData = await analysisResponse.json();
    const analysisResult = analysisData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    let isPropertySearch = false;
    let searchCriteria = null;

    if (analysisResult && analysisResult !== 'CHAT') {
      try {
        let cleanedResult = analysisResult.replace(/```json|```/g, '').trim();
        searchCriteria = JSON.parse(cleanedResult);
        isPropertySearch = true;
      } catch (e) { isPropertySearch = false; }
    }
    
    if (isPropertySearch && searchCriteria) {
      let query = supabase.from('properties').select(`*, property_images(image_url, alt_text, sort_order)`).eq('status', 'available');

      // Apply filters based on criteria
      // ... (rest of the query logic)

      const { data: properties, error: dbError } = await query.limit(6);
      if (dbError) throw dbError;

      const responsePrompt = `Based on our conversation, I found ${properties?.length || 0} properties. Here they are:
${properties?.map(p => `- ${p.title}`).join('\n') || 'No properties found'}

What do you think?`;

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${DISABLED_MODEL}:generateContent?key=${googleApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: responsePrompt }] }],
          generationConfig: { maxOutputTokens: 300, temperature: 0.7 }
        }),
      });

      const responseData = await response.json();
      const aiResponse = responseData.candidates?.[0]?.content?.parts?.[0]?.text || 'I found some properties for you!';

      return new Response(JSON.stringify({ 
        response: aiResponse,
        properties: properties || [],
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Regular chat response
    const systemPrompt = `You are a helpful rental assistant.`;
    const fullPrompt = `${systemPrompt}\n\nHistory:\n${formattedHistory}\n\nUser: ${message}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${DISABLED_MODEL}:generateContent?key=${googleApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: { maxOutputTokens: 500, temperature: 0.7 }
      }),
    });

    if (!response.ok) throw new Error(`Gemini API error: ${response.status}`);

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Could not respond.';

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
    */

  } catch (error) {
    console.error('Error in ai-chat function:', error);
    return new Response(JSON.stringify({ error: 'Failed to process request', details: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});