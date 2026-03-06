async function testSearch(query) {
    try {
        const response = await fetch('http://localhost:54321/functions/v1/natural-language-search', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query })
        });

        const data = await response.json();
        console.log(`Query: "${query}"`);
        console.log("Filters:", JSON.stringify(data.filters, null, 2));
        console.log("Understanding:", data.understanding);
        console.log("Properties returned:", data.properties ? data.properties.length : 0);
        console.log("---");
    } catch (err) {
        console.error(err);
    }
}

testSearch("City center locations");
testSearch("Pet-friendly places");
testSearch("Rooftop terraces");
