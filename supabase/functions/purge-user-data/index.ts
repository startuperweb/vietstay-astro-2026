import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
    
    // 1. Verify Requestor is an Admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) throw new Error("Invalid token");

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .single();

    if (profile?.role !== "admin") {
      throw new Error("Unauthorized: Admin access required");
    }

    // 2. Parse Target User ID
    const { targetUserId } = await req.json();
    if (!targetUserId) throw new Error("No target user ID provided");

    console.log(`Starting purge for user: ${targetUserId}`);

    // 3. Find connected RENTED properties to reset them
    const { data: inquiries } = await supabaseAdmin
      .from("inquiries")
      .select("property_id")
      .eq("user_id", targetUserId)
      .eq("status", "rented");

    if (inquiries && inquiries.length > 0) {
      const propertyIds = [...new Set(inquiries.map(i => i.property_id))];
      console.log(`Resetting ${propertyIds.length} properties to available...`);
      
      await supabaseAdmin
        .from("properties")
        .update({ status: "available" })
        .in("id", propertyIds);
    }

    // 4. Delete user data across all tables
    // (Cascading deletes often work but we do it manually to be safe)
    await supabaseAdmin.from("inquiry_events").delete().in("inquiry_id", 
      (await supabaseAdmin.from("inquiries").select("id").eq("user_id", targetUserId)).data?.map(i => i.id) || []
    );
    
    await supabaseAdmin.from("payment_requests").delete().eq("user_id", targetUserId);
    await supabaseAdmin.from("inquiries").delete().eq("user_id", targetUserId);
    await supabaseAdmin.from("user_favorites").delete().eq("user_id", targetUserId);
    await supabaseAdmin.from("profiles").delete().eq("user_id", targetUserId);

    // 5. Delete the Auth User
    const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(targetUserId);
    if (deleteUserError) throw deleteUserError;

    return new Response(JSON.stringify({ success: true, message: "User and all associated data purged successfully." }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error: any) {
    console.error("Purge Error:", error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
