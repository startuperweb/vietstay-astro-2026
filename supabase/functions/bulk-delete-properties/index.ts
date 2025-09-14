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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("User not authenticated");

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (profileError || !profile) throw new Error("Profile not found");
    if (profile.role !== 'admin') throw new Error("User is not an admin");

    const { propertyIds } = await req.json();
    if (!propertyIds || !Array.isArray(propertyIds)) {
      throw new Error("Missing or invalid 'propertyIds' in request body");
    }

    // Delete associated images from storage first
    for (const propertyId of propertyIds) {
      const { data: files, error: listError } = await supabase.storage
        .from('property-images')
        .list(propertyId);
      
      if (listError) {
        console.error(`Error listing images for property ${propertyId}:`, listError);
        continue; // Continue to next property
      }
      
      if (files && files.length > 0) {
        const filePaths = files.map(file => `${propertyId}/${file.name}`);
        await supabase.storage.from('property-images').remove(filePaths);
      }
    }

    // Then delete the properties from the database
    const { error: deleteError } = await supabase
      .from('properties')
      .delete()
      .in('id', propertyIds);

    if (deleteError) throw deleteError;

    return new Response(JSON.stringify({ message: "Properties deleted successfully" }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
