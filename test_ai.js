async function runTest() {
  const url = 'https://mkphrcqocxspjkmfpsen.supabase.co/functions/v1/natural-language-search';
  const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1rcGhyY3FvY3hzcGprbWZwc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTYyODEyMzAsImV4cCI6MjA3MTg1NzIzMH0.lGw-vZTcwQgjfUYXH4eTjiL3e-ifS-sWn4ewX3U9ecg';
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${anonKey}`,
      },
      body: JSON.stringify({ query: 'Beachfront villas' })
    });
    
    if (!res.ok) {
      console.error('Error status:', res.status);
      console.error(await res.text());
      return;
    }
    
    const data = await res.json();
    console.log("--- AI INTERPRETED FILTERS ---");
    console.log(JSON.stringify(data.filters, null, 2));

    console.log("\n--- RETURNED PROPERTIES ---");
    console.log(`Total count: ${data.properties?.length || 0}`);
    data.properties?.forEach((p, i) => {
      console.log(`${i+1}. [${p.id}] ${p.title} (Area: ${p.area}, Beachfront: ${p.is_beachfront})`);
    });
    
    console.log("\n--- REASONING ---");
    console.log(data.reasoning);
  } catch (e) {
    console.error(e);
  }
}

runTest();
