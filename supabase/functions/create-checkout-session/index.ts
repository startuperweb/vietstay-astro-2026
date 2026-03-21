import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@12.0.0?target=deno'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Verify user is authenticated
    const { data: { user } } = await supabaseClient.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { paymentRequestId, originUrl } = await req.json()
    if (!paymentRequestId) throw new Error('Payment Request ID is required')
    if (!originUrl) throw new Error('Origin URL is required')

    // Fetch the payment request
    const { data: paymentRequest, error: prError } = await supabaseClient
      .from('payment_requests')
      .select('*, inquiry:inquiries(property:properties(title))')
      .eq('id', paymentRequestId)
      .eq('user_id', user.id)
      .single()

    if (prError || !paymentRequest) throw new Error('Payment request not found')
    if (paymentRequest.status !== 'pending') throw new Error('Payment request is already paid or verified')

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')
    if (!stripeKey) {
       console.error("Missing STRIPE_SECRET_KEY environment variable")
       throw new Error("Payment gateway is not fully configured.")
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: '2022-11-15',
      httpClient: Stripe.createFetchHttpClient(),
    })

    const propertyName = Array.isArray(paymentRequest.inquiry) 
        ? paymentRequest.inquiry[0]?.property?.title 
        : paymentRequest.inquiry?.property?.title

    // Create Stripe Checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: paymentRequest.description,
              description: `For property: ${propertyName || 'VietStay Selection'}`,
            },
            unit_amount: Math.round(paymentRequest.amount_usd * 100), // Stripe expects cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${originUrl}/payments?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${originUrl}/payments?canceled=true`,
      client_reference_id: paymentRequestId,
      metadata: {
        paymentRequestId: paymentRequestId,
        userId: user.id
      }
    })

    // Store the session ID
    await supabaseClient
      .from('payment_requests')
      .update({ stripe_session_id: session.id, payment_method: 'stripe' })
      .eq('id', paymentRequestId)

    return new Response(JSON.stringify({ sessionId: session.id, url: session.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error: any) {
    console.error('Error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
