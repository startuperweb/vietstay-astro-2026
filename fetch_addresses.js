
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

// Load env vars
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials in .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function fetchAllAddresses() {
    const { data, error } = await supabase
        .from('properties')
        .select('id, title, address, city, area, ward');

    if (error) {
        console.error('Error fetching properties:', error);
        return;
    }

    console.log('--- PROPERTY ADDRESS DATA ---');
    data.forEach(p => {
        console.log(`ID: ${p.id}`);
        console.log(`Title: ${p.title}`);
        console.log(`Address: ${p.address}`);
        console.log(`City: ${p.city}`);
        console.log(`Area: ${p.area}`);
        console.log(`Ward: ${p.ward}`);
        console.log('---');
    });

    fs.writeFileSync('property_addresses.json', JSON.stringify(data, null, 2));
    console.log(`Saved ${data.length} properties to property_addresses.json`);
}

fetchAllAddresses();
