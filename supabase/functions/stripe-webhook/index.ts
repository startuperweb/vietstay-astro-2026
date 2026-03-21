import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@12.0.0?target=deno'

console.log("Stripe Webhook handler starting...")

serve(async (req: Request) => {
  try {
    const signature = req.headers.get('Stripe-Signature')
    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY')
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')

    if (!stripeSecret || !webhookSecret || !signature) {
      throw new Error("Missing Stripe keys or signature")
    }

    const stripe = new Stripe(stripeSecret, {
      apiVersion: '2022-11-15',
      httpClient: Stripe.createFetchHttpClient(),
    })

    const body = await req.text()
    
    // Verify the webhook signature
    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err: any) {
      console.error(`Webhook signature verification failed: ${err.message}`)
      return new Response(`Webhook Error: ${err.message}`, { status: 400 })
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object
      const paymentRequestId = session.client_reference_id

      if (paymentRequestId) {
        // We must use the service role key to bypass RLS since webhooks are unauthenticated
        const supabaseAdmin = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        console.log(`Marking payment request ${paymentRequestId} as paid.`)
        
        const { error } = await supabaseAdmin
          .from('payment_requests')
          .update({ status: 'paid' })
          .eq('id', paymentRequestId)

        if (error) throw error
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err: any) {
    console.error(`Error processing webhook: ${err.message}`)
    return new Response(`Error: ${err.message}`, { status: 400 })
  }
})
