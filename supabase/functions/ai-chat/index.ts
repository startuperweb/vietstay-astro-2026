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
    // Added history to the request body
    const { message, history } = await req.json();

    if (!message || !message.trim()) {
      return new Response(JSON.stringify({ error: 'Message is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Format the conversation history for the AI
    const formattedHistory = (history || [])
      .map(msg => `${msg.type === 'user' ? 'User' : 'AI'}: ${msg.content}`)
      .join('\n');

    const googleApiKey = Deno.env.get('GOOGLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!googleApiKey) throw new Error('GOOGLE_API_KEY is not set');
    if (!supabaseUrl || !supabaseServiceKey) throw new Error('Supabase credentials are not set');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Updated analysis prompt to include conversation history
    const analysisPrompt = `Analyze the latest user message in the context of the following conversation history. Determine if the user is looking for apartments/properties to rent. If yes, extract or update search criteria in JSON format based on the new information. If no, respond with just "CHAT".

Conversation History:
${formattedHistory}

Latest User Message: "${message}"

IMPORTANT: If the user is refining a previous search (e.g., "that's too expensive", "what about in Son Tra?"), update the criteria. For example, if the previous search was for Da Nang and the new message is "only show me places under $500", the new JSON should include both the city and the new price.

If the user is looking for properties, respond with ONLY a JSON object containing relevant search criteria:
{
  "searchProperties": true,
  "city": "Da Nang|Hoi An|Hanoi|Ho Chi Minh City|all",
  "area": "specific area/district name if mentioned (e.g. Son Tra, Hoi An Ancient Town, District 1, etc.) or null if not specified",
  "maxPrice": number (in USD, default 2000),
  "minPrice": number (in USD, default 200),
  "bedrooms": "1|2|3|4+|any",
  "amenities": ["pool", "gym", "parking", "wifi", "kitchen", "tv", "aircon", "balcony", "elevator"],
  "keywords": "extract ANY keywords that could match property features, descriptions, locations, or characteristics"
}

If the user is just chatting or asking general questions, respond with just: CHAT`;

    const analysisResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${googleApiKey}`, {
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
      if (analysisResult.includes('searchProperties')) {
        try {
          let cleanedResult = analysisResult.replace(/```json|```/g, '').trim();
          searchCriteria = JSON.parse(cleanedResult);
          isPropertySearch = true;
        } catch (parseError) {
          console.error('JSON parse error, falling back to keyword search:', parseError);
          isPropertySearch = true; // Still attempt a search
          searchCriteria = { keywords: message }; 
        }
      }
    }
    
    if (isPropertySearch && searchCriteria) {
      try {
        let query = supabase.from('properties').select(`*, property_images(image_url, alt_text, sort_order)`).eq('status', 'available');

        if (searchCriteria.city && searchCriteria.city !== 'all') query = query.ilike('city', `%${searchCriteria.city}%`);
        if (searchCriteria.area && searchCriteria.area.trim() && searchCriteria.area !== 'any') query = query.eq('area', searchCriteria.area);
        if (searchCriteria.minPrice) query = query.gte('monthly_rent_usd', searchCriteria.minPrice);
        if (searchCriteria.maxPrice) query = query.lte('monthly_rent_usd', searchCriteria.maxPrice);
        if (searchCriteria.bedrooms && searchCriteria.bedrooms !== 'any') {
          if (searchCriteria.bedrooms === '4+') query = query.gte('bedrooms', 4);
          else query = query.eq('bedrooms', parseInt(searchCriteria.bedrooms));
        }
        if (searchCriteria.amenities && searchCriteria.amenities.length > 0) {
          searchCriteria.amenities.forEach((amenity: string) => {
            const amenityMap = { pool: 'has_pool', gym: 'has_gym', parking: 'has_parking', kitchen: 'has_kitchen', tv: 'has_tv', aircon: 'has_air_conditioning', balcony: 'has_balcony', elevator: 'has_elevator' };
            if (amenityMap[amenity]) query = query.eq(amenityMap[amenity], true);
          });
        }
        if (searchCriteria.keywords && searchCriteria.keywords.trim()) {
          query = query.or(`title.ilike.%${searchCriteria.keywords}%,description.ilike.%${searchCriteria.keywords}%`);
        }

        const { data: properties, error: dbError } = await query.order('is_featured', { ascending: false }).limit(6);
        if (dbError) throw dbError;

        // Updated response prompt to include context
        const responsePrompt = `Based on our conversation so far and my latest findings, generate a friendly, helpful response. Always respond in English.

Conversation History:
${formattedHistory}

User's Latest Message: "${message}"

I found ${properties?.length || 0} properties. Here are the details:
${properties?.map(p => `- ${p.title} in ${p.city} - $${p.monthly_rent_usd}/month`).join('\n') || 'No properties found'}

Summarize what you found and ask if they'd like to refine the search.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${googleApiKey}`, {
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
          searchCriteria: searchCriteria,
          understanding: aiResponse
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

      } catch (e) {
        // Fall through to regular chat on error
      }
    }

    // Regular chat response with history
    const systemPrompt = `You are a helpful rental assistant for a property platform in Vietnam. Help users find the perfect apartment. Always respond in English.

Be friendly, knowledgeable, and always try to understand what the user truly needs. Keep responses conversational but concise (2-3 sentences).`;
    
    const fullPrompt = `${systemPrompt}

Here is the conversation history:
${formattedHistory}

Continue the conversation based on the latest user message.
User: ${message}`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${googleApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
        generationConfig: { maxOutputTokens: 500, temperature: 0.7 }
      }),
    });

    if (!response.ok) throw new Error(`Gemini API error: ${response.status}`);

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'I apologize, but I could not generate a response.';

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in ai-chat function:', error);
    return new Response(JSON.stringify({ error: 'Failed to get AI response', details: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});