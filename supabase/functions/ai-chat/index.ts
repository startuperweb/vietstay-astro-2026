import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message } = await req.json();

    if (!message || !message.trim()) {
      return new Response(
        JSON.stringify({ error: 'Message is required' }), 
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const googleApiKey = Deno.env.get('GOOGLE_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    if (!googleApiKey) {
      throw new Error('GOOGLE_API_KEY is not set');
    }

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials are not set');
    }

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // First, determine if the user is looking for specific properties
    const analysisPrompt = `Analyze this user message and determine if they are looking for apartments/properties to rent. If yes, extract the search criteria in JSON format. If no, respond with just "CHAT".

User message: "${message}"

IMPORTANT: These are ALL property search queries:
- "show me apartments in [city]"
- "find properties in [location]"
- "I need accommodation in [place]"
- "apartments for rent"
- "looking for a place in [city]"
- Any mention of apartments, properties, accommodation, housing, rental, place to stay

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
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: analysisPrompt }
            ]
          }
        ],
        generationConfig: {
          maxOutputTokens: 300,
          temperature: 0.1
        }
      }),
    });

    const analysisData = await analysisResponse.json();
    const analysisResult = analysisData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    console.log('Analysis result:', analysisResult);

    // Check if user is looking for properties - make this more robust
    let isPropertySearch = false;
    let searchCriteria = null;
    
    // First check if the AI analysis detected a property search
    if (analysisResult && analysisResult !== 'CHAT') {
      // Try to detect if this contains property search JSON
      if (analysisResult.includes('searchProperties') || 
          analysisResult.includes('apartments') || 
          analysisResult.includes('properties') ||
          analysisResult.includes('"city"') ||
          analysisResult.includes('Da Nang') ||
          analysisResult.includes('Hoi An')) {
        
        try {
          // Strip markdown code blocks if present
          let cleanedResult = analysisResult.trim();
          if (cleanedResult.startsWith('```json')) {
            cleanedResult = cleanedResult.replace(/```json\n?/, '').replace(/\n?```$/, '');
          }
          if (cleanedResult.startsWith('```')) {
            cleanedResult = cleanedResult.replace(/```\n?/, '').replace(/\n?```$/, '');
          }
          
          console.log('Cleaned result:', cleanedResult);
          searchCriteria = JSON.parse(cleanedResult);
          isPropertySearch = true;
          console.log('Parsed search criteria:', searchCriteria);
        } catch (parseError) {
          console.error('JSON parse error:', parseError);
          // If JSON parsing fails but we detected keywords, create default search criteria
          isPropertySearch = true;
          searchCriteria = {
            searchProperties: true,
            city: message.toLowerCase().includes('da nang') ? 'Da Nang' : 'all',
            area: null,
            maxPrice: 2000,
            minPrice: 200,
            bedrooms: 'any',
            amenities: [],
            keywords: message
          };
          console.log('Using fallback search criteria:', searchCriteria);
        }
      }
    }
    
    // Fallback: If AI didn't detect property search, check message directly for property keywords
    if (!isPropertySearch) {
      const propertyKeywords = ['apartment', 'apartments', 'property', 'properties', 'accommodation', 'rental', 'rent', 'place to stay', 'housing'];
      const locationKeywords = ['da nang', 'danang', 'hoi an', 'hanoi', 'ho chi minh', 'vietnam'];
      
      const messageText = message.toLowerCase();
      const hasPropertyKeyword = propertyKeywords.some(keyword => messageText.includes(keyword));
      const hasLocationKeyword = locationKeywords.some(keyword => messageText.includes(keyword));
      
      if (hasPropertyKeyword || hasLocationKeyword) {
        console.log('Fallback property search detection triggered');
        isPropertySearch = true;
        searchCriteria = {
          searchProperties: true,
          city: messageText.includes('da nang') || messageText.includes('danang') ? 'Da Nang' : 
                messageText.includes('hoi an') ? 'Hoi An' : 'all',
          area: null,
          maxPrice: 2000,
          minPrice: 200,
          bedrooms: 'any',
          amenities: [],
          keywords: message
        };
        console.log('Using direct keyword fallback search criteria:', searchCriteria);
      }
    }

    if (isPropertySearch && searchCriteria) {
      try {
        // Build Supabase query
        let query = supabase
          .from('properties')
          .select(`
            *,
            property_images(
              image_url,
              alt_text,
              sort_order
            )
          `)
          .eq('status', 'available');

        // Apply filters - more flexible city matching
        if (searchCriteria.city && searchCriteria.city !== 'all') {
          // Use case-insensitive partial matching for city
          query = query.ilike('city', `%${searchCriteria.city}%`);
        }

        // Apply area filter if specified
        if (searchCriteria.area && searchCriteria.area.trim() && searchCriteria.area !== 'any') {
          query = query.eq('area', searchCriteria.area);
        }

        if (searchCriteria.minPrice) {
          query = query.gte('monthly_rent_usd', searchCriteria.minPrice);
        }

        if (searchCriteria.maxPrice) {
          query = query.lte('monthly_rent_usd', searchCriteria.maxPrice);
        }

        if (searchCriteria.bedrooms && searchCriteria.bedrooms !== 'any') {
          if (searchCriteria.bedrooms === '4+') {
            query = query.gte('bedrooms', 4);
          } else {
            query = query.eq('bedrooms', parseInt(searchCriteria.bedrooms));
          }
        }

        // Apply amenity filters
        if (searchCriteria.amenities && searchCriteria.amenities.length > 0) {
          searchCriteria.amenities.forEach((amenity: string) => {
            switch (amenity) {
              case 'pool':
                query = query.eq('has_pool', true);
                break;
              case 'gym':
                query = query.eq('has_gym', true);
                break;
              case 'parking':
                query = query.eq('has_parking', true);
                break;
              case 'kitchen':
                query = query.eq('has_kitchen', true);
                break;
              case 'tv':
                query = query.eq('has_tv', true);
                break;
              case 'aircon':
                query = query.eq('has_air_conditioning', true);
                break;
              case 'balcony':
                query = query.eq('has_balcony', true);
                break;
              case 'elevator':
                query = query.eq('has_elevator', true);
                break;
            }
          });
        }

        // Add comprehensive keyword search across all property fields
        if (searchCriteria.keywords && searchCriteria.keywords.trim()) {
          const keywords = searchCriteria.keywords.trim();
          query = query.or(`
            title.ilike.%${keywords}%,
            description.ilike.%${keywords}%,
            address.ilike.%${keywords}%,
            notes_private.ilike.%${keywords}%
          `.replace(/\s+/g, ''));
        }

        // Order and limit results
        query = query
          .order('is_featured', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(6);

        const { data: properties, error: dbError } = await query;

        if (dbError) {
          console.error('Database error:', dbError);
          throw dbError;
        }

        console.log('Found properties:', properties?.length || 0);

        // Generate response with properties
        const responsePrompt = `Based on the user's request: "${message}"

I found ${properties?.length || 0} properties that match their criteria. Generate a friendly, helpful response about these properties. Always respond in English.

Property details:
${properties?.map(p => `- ${p.title} in ${p.city}, ${p.area || ''} - $${p.monthly_rent_usd}/month, ${p.bedrooms} bed, ${p.bathrooms} bath`).join('\n') || 'No properties found'}

Keep the response conversational and helpful. Mention the number of properties found and highlight key features.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${googleApiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: responsePrompt }
                ]
              }
            ],
            generationConfig: {
              maxOutputTokens: 300,
              temperature: 0.7
            }
          }),
        });

        const responseData = await response.json();
        const aiResponse = responseData.candidates?.[0]?.content?.parts?.[0]?.text || 'I found some properties for you!';

        return new Response(JSON.stringify({ 
          response: aiResponse,
          properties: properties || [],
          searchCriteria: searchCriteria,
          understanding: aiResponse
        }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

      } catch (parseError) {
        console.error('Error parsing search criteria:', parseError);
        // Fall through to regular chat
      }
    }

    // Regular chat response
    const systemPrompt = `You are a helpful rental assistant for a property platform in Vietnam. Help users find the perfect apartment in Vietnam (Da Nang, Hoi An, Hanoi, Ho Chi Minh City). Always respond in English.

Key services you provide:
- Property recommendations based on preferences  
- Information about Vietnamese cities and areas
- Rental advice and tips
- Local insights about neighborhoods
- Assistance with amenities like WiFi, workspace, pools, gyms

Be friendly, knowledgeable about Vietnamese rental market, and always try to understand what the user truly needs. Suggest specific features they should look for and offer to help them search for properties.

Keep responses conversational but concise (2-3 sentences usually). Always respond in English only.`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${googleApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${systemPrompt}\n\nUser: ${message}` }
            ]
          }
        ],
        generationConfig: {
          maxOutputTokens: 500,
          temperature: 0.7
        }
      }),
    });

    if (!response.ok) {
      console.error('Gemini API error:', response.status, response.statusText);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || 'I apologize, but I could not generate a response.';

    return new Response(JSON.stringify({ response: aiResponse }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in ai-chat function:', error);
    return new Response(JSON.stringify({ 
      error: 'Failed to get AI response',
      details: error.message 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});