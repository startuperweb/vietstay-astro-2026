import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkDb() {
  console.log('--- Checking Properties STATUS ---');
  const { data: props, error: e1 } = await supabase.from('properties').select('id, title, status');
  if (e1) console.error(e1);
  const reserved = props.filter(p => p.status === 'reserved');
  console.log('Total Reserved Properties:', reserved.length);
  reserved.forEach(r => console.log('  ', r.title, r.status));
  
  console.log('\n--- Checking Inquiries STATUS ---');
  const { data: inqs, error: e2 } = await supabase.from('inquiries').select('id, status, property_id');
  if (e2) console.error(e2);
  const interested = inqs.filter(i => i.status === 'interested' || i.status === 'verified');
  console.log('Total Interested/Verified Inquiries:', interested.length);
  interested.forEach(i => console.log('  ', i.id, i.status));
  
  console.log('\n--- Checking ALL Inquiries ---');
  const allInqs = inqs.map(i => i.status);
  console.log(autoCounter(allInqs));

  console.log('\n--- Checking Payment Requests STATUS ---');
  const { data: pays, error: e3 } = await supabase.from('payment_requests').select('id, description, status, inquiry_id');
  if (e3) console.error(e3);
  if (pays) {
    const paidOrVerified = pays.filter(p => p.status === 'paid' || p.status === 'verified');
    console.log('Total Paid/Verified Payment Requests:', paidOrVerified.length);
    paidOrVerified.forEach(p => console.log('  ', p.description, p.status));
  }
}

function autoCounter(arr) {
  return arr.reduce((acc, curr) => {
    acc[curr] = (acc[curr] || 0) + 1;
    return acc;
  }, {});
}

checkDb().catch(console.error);
