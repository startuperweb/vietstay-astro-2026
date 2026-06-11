import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
const ADMIN_EMAIL = Deno.env.get("ADMIN_EMAIL");
const SITE_URL = Deno.env.get("SITE_URL") || "https://vietstay.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InquiryRecord {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string;
  message: string;
  property_id: string;
  created_at: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const payload = await req.json();
    console.log("Notification payload received:", JSON.stringify(payload, null, 2));

    // Case 1: Database Trigger from 'inquiries' table (INSERT)
    if (payload.table === "inquiries" && payload.type === "INSERT") {
      const inquiry: InquiryRecord = payload.record;
      const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!);
      const { data: property } = await supabase.from("properties").select("title").eq("id", inquiry.property_id).single();
      const propertyTitle = property?.title || "a property";
      const isBooking = inquiry.message?.includes("BOOKING");
      const inquiryType = isBooking ? "Booking Request" : "Viewing Request";

      if (!RESEND_API_KEY) return new Response(JSON.stringify({ message: "Emails skipped (No RESEND_API_KEY)" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

      const adminEmailHtml = `
        <h2>New ${inquiryType} Received</h2>
        <p><strong>Client Name:</strong> ${inquiry.full_name}</p>
        <p><strong>Email:</strong> ${inquiry.email}</p>
        <p><strong>Phone:</strong> ${inquiry.phone_number || "N/A"}</p>
        <p><strong>Property:</strong> ${propertyTitle}</p>
        <hr />
        <h3>Client Message:</h3>
        <p style="white-space: pre-wrap;">${inquiry.message}</p>
        <br/>
        <a href="${SITE_URL}/admin?tab=inquiries&inquiryId=${inquiry.id}">View Inquiry in Admin Dashboard</a>
      `;

      const userEmailHtml = `
        <h2>Thank you for your interest, ${inquiry.full_name}!</h2>
        <p>We have successfully received your ${inquiryType.toLowerCase()} for <strong>${propertyTitle}</strong>.</p>
        <p>Our concierge team is currently reviewing your request and will contact you shortly to confirm details.</p>
        <br/>
        <p>Best regards,</p>
        <p><strong>The VietStay Concierge Team</strong></p>
      `;

      if (ADMIN_EMAIL) {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_API_KEY}` },
          body: JSON.stringify({
            from: "VietStay Notifications <contact@vietstay.app>",
            to: [ADMIN_EMAIL],
            subject: `[New Lead] ${inquiryType} - ${inquiry.full_name}`,
            html: adminEmailHtml,
          }),
        });
      }

      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_API_KEY}` },
        body: JSON.stringify({
          from: "VietStay Concierge <contact@vietstay.app>",
          to: [inquiry.email],
          subject: `We've received your request for ${propertyTitle}`,
          html: userEmailHtml,
        }),
      });

      return new Response(JSON.stringify({ message: "Inquiry emails processed." }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Case 2: Manual invocation for Receipt Upload
    if (payload.action === "receipt_uploaded") {
      const { inquiry_id, full_name, amount_vnd, receipt_url } = payload;
      
      if (!ADMIN_EMAIL || !RESEND_API_KEY) return new Response(JSON.stringify({ message: "Notification skipped: missing config" }), { status: 200, headers: corsHeaders });

      const adminEmailHtml = `
        <h2 style="color: #2563eb;">Payment Receipt Uploaded</h2>
        <p>A customer has uploaded a payment receipt for verification.</p>
        <p><strong>Client Name:</strong> ${full_name}</p>
        <p><strong>Amount:</strong> ${Number(amount_vnd).toLocaleString()} VND</p>
        <p><strong>Receipt:</strong> <a href="${receipt_url}">View Image</a></p>
        <hr />
        <a href="${SITE_URL}/admin?tab=payments&inquiryId=${inquiry_id}" style="display: inline-block; padding: 10px 20px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px;">Verify in Admin Dashboard</a>
      `;

      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${RESEND_API_KEY}` },
        body: JSON.stringify({
          from: "VietStay Billing <contact@vietstay.app>",
          to: [ADMIN_EMAIL],
          subject: `[Payment Action] Receipt Uploaded - ${full_name}`,
          html: adminEmailHtml,
        }),
      });

      return new Response(JSON.stringify({ message: "Receipt notification sent." }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ message: "Event ignored." }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (error: any) {
    console.error("Error processing request:", error.message);
    return new Response(JSON.stringify({ error: error.message }), { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 });
  }
});
