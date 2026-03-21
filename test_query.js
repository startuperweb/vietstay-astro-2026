import fs from 'fs';

async function runTests() {
  const url = 'https://mkphrcqocxspjkmfpsen.supabase.co/functions/v1/natural-language-search';
  const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg';
  
  const queries = [
    'pet-friendly places',
    'places that does not allow pet-friendly places'
  ];

  const results = {};

  for (const query of queries) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${anonKey}`,
        },
        body: JSON.stringify({ query })
      });
      
      const data = await res.json();
      results[query] = {
        filters: data.filters,
        understanding: data.understanding,
        original_db_count: data.properties?.length || 0,
        final_returned_count: data.properties?.length || 0,
        perfect_matches: data.reasoning?.perfect_match_count || 0
      };
    } catch (e) {
      console.error(e);
    }
  }
  
  fs.writeFileSync('test_discrepancy.json', JSON.stringify(results, null, 2));
  console.log("Wrote to test_discrepancy.json");
}

runTests();
