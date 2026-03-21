import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function testAISearch() {
  console.log("Invoking AI search for 'Beachfront villas'...");
  const { data, error } = await supabase.functions.invoke('natural-language-search', {
    method: 'POST',
    body: { query: 'Beachfront villas' }
  });

  if (error) {
    console.error("Function error:", error);
    return;
  }

  console.log("\n--- AI INTERPRETED FILTERS ---");
  console.log(JSON.stringify(data.filters, null, 2));

  console.log("\n--- RETURNED PROPERTIES ---");
  console.log(`Total count: ${data.properties?.length || 0}`);
  data.properties?.forEach((p, i) => {
    console.log(`${i+1}. [${p.id}] ${p.title} (Area: ${p.area}, Beachfront: ${p.is_beachfront})`);
  });
  
  console.log("\n--- REASONING ---");
  console.log(data.reasoning);
}

testAISearch();
