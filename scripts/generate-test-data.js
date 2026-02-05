import fs from 'fs';
import crypto from 'crypto';

const properties = [
    {
        title: "Luxury Oceanfront Villa with Private Infinity Pool",
        description: "Experience the ultimate beachfront living in this stunning villa. Features a private infinity pool, direct beach access, and a soundproof home theater. The master suite includes a spa-like bathroom with a massive stone soaking tub.",
        address: "123 Vo Nguyen Giap, Da Nang",
        city: "Da Nang",
        area: "Beach Side",
        ward: "An Hai (Phuoc My)",
        monthly_rent_vnd: 85000000,
        bedrooms: 4,
        bathrooms: 4,
        size_sqm: 350,
        is_featured: true,
        is_beachfront: true,
        has_pool: true,
        has_gym: true,
        images: ["https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Charming Hoi An Townhouse with Tropical Garden",
        description: "Beautifully restored townhouse in the heart of Hoi An. Features a hidden tropical garden and a dedicated yoga deck on the rooftop. Perfect for digital nomads looking for peace and inspiration.",
        address: "45 Tran Phu, Hoi An",
        city: "Hoi An",
        area: "City Side",
        ward: "Hoi An (Minh An)",
        monthly_rent_vnd: 15000000,
        bedrooms: 2,
        bathrooms: 2,
        size_sqm: 120,
        is_featured: false,
        is_pet_friendly: true,
        has_balcony: true,
        images: ["https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Modern Studio with High-Speed Fiber Internet",
        description: "Sleek and minimalist studio apartment. Equipped with ultra-fast fiber optic internet and a built-in standing desk, making it the ideal coworking space. Located near the trendy An Thuong area.",
        address: "78 Le Quang Dao, Da Nang",
        city: "Da Nang",
        area: "Beach Side",
        ward: "Ngu Hanh Son (My An)",
        monthly_rent_vnd: 8000000,
        bedrooms: 1,
        bathrooms: 1,
        size_sqm: 45,
        is_featured: false,
        wifi_speed: "fiber",
        workspace_type: "ergonomic_setup",
        images: ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Spacious Family Home with a Secret Wine Cellar",
        description: "Large 5-bedroom house perfect for families. Hidden behind the kitchen is a secret wine cellar with controlled temperature. The backyard features a large trampoline and a custom BBQ pit.",
        address: "22 Hoa Xuan, Cam Le",
        city: "Da Nang",
        area: "Country Side",
        ward: "Hoa Xuan (Hoa Xuan)",
        monthly_rent_vnd: 25000000,
        bedrooms: 5,
        bathrooms: 3,
        size_sqm: 280,
        is_featured: false,
        has_parking: true,
        images: ["https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Penthouse Apartment with 360-degree City Views",
        description: "Luxury living on the 30th floor. Enjoy panoramic views of the Han River and Dragon Bridge. Features a wrap-around balcony and floor-to-ceiling windows. State-of-the-art kitchen with high-end appliances.",
        address: "01 Bach Dang, Da Nang",
        city: "Da Nang",
        area: "City Side",
        ward: "Hai Chau (Thach Thang)",
        monthly_rent_vnd: 55000000,
        bedrooms: 3,
        bathrooms: 3,
        size_sqm: 200,
        is_featured: true,
        has_elevator: true,
        has_pool: true,
        images: ["https://images.unsplash.com/photo-1563911302283-d2bc129e7570?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Eco-Friendly Bamboo Hut near Cua Dai Beach",
        description: "Unique bamboo construction that stays naturally cool. Features solar panels and a composting system. Only 5 minutes walk from Cua Dai beach. Includes a traditional Vietnamese outdoor shower.",
        address: "Beach Rd, Hoi An",
        city: "Hoi An",
        area: "Beach Side",
        ward: "Hoi An Dong (Cua Dai)",
        monthly_rent_vnd: 6000000,
        bedrooms: 1,
        bathrooms: 1,
        size_sqm: 40,
        is_featured: false,
        is_airy: true,
        images: ["https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Industrial Loft with Exposed Brick and High Ceilings",
        description: "Artistic loft space in a converted warehouse. Features exposed brick walls, steel beams, and a massive skylight. Includes a professional photography studio setup and acoustic treatment.",
        address: "12 Hung Vuong, Da Nang",
        city: "Da Nang",
        area: "City Side",
        ward: "Hai Chau (Hai Chau)",
        monthly_rent_vnd: 18000000,
        bedrooms: 1,
        bathrooms: 1,
        size_sqm: 90,
        is_featured: false,
        is_bright: true,
        images: ["https://images.unsplash.com/photo-1505691938895-1758d7eaa511?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Riverfront Retreat with Private Boat Dock",
        description: "Serene villa along the Co Co River. Features a private boat dock and a gazebo for fishing. The living room has an aquarium built into the wall. Very quiet and peaceful neighborhood.",
        address: "Riverside Way, Hoi An",
        city: "Hoi An",
        area: "Beach Side",
        ward: "Hoi An Dong (Cam Thanh)",
        monthly_rent_vnd: 32000000,
        bedrooms: 3,
        bathrooms: 3,
        size_sqm: 220,
        is_featured: false,
        is_riverfront: true,
        images: ["https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Cozy Apartment with a Wood-Fired Pizza Oven",
        description: "Modern apartment with a twist: the kitchen is equipped with a genuine wood-fired pizza oven. Perfect for foodies and entertaining guests. Located in a vibrant part of Son Tra.",
        address: "Son Tra Heights, Da Nang",
        city: "Da Nang",
        area: "Beach Side",
        ward: "Son Tra (Tho Quang)",
        monthly_rent_vnd: 12000000,
        bedrooms: 2,
        bathrooms: 1,
        size_sqm: 75,
        is_featured: false,
        has_balcony: true,
        images: ["https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Minimalist Zen House with Indoor Koi Pond",
        description: "Modern architecture meets traditional Zen principles. An indoor koi pond sits at the center of the house, visible from every room. Features sliding rice-paper doors and tatami mat flooring option.",
        address: "Zen Garden St, Da Nang",
        city: "Da Nang",
        area: "Country Side",
        ward: "Ngu Hanh Son (Khue My)",
        monthly_rent_vnd: 45000000,
        bedrooms: 3,
        bathrooms: 2,
        size_sqm: 180,
        is_featured: true,
        is_airy: true,
        images: ["https://images.unsplash.com/photo-1512915922686-57c11ff9b6b9?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Budget Friendly Room with All Utilities Included",
        description: "Great value for students or backpackers. Rent includes electricity, water, and cleaning services twice a week. Common area features a pool table and laundry room.",
        address: "University Ave, Da Nang",
        city: "Da Nang",
        area: "City Side",
        ward: "An Khe (An Khe)",
        monthly_rent_vnd: 5000000,
        bedrooms: 1,
        bathrooms: 1,
        size_sqm: 25,
        is_featured: false,
        is_serviced: true,
        images: ["https://images.unsplash.com/photo-1536376074432-ad7174afa677?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Luxury Condo with Smart Home Automation",
        description: "Control everything from your phone. Tints, lights, music, and temperature are all automated. Features a gourmet kitchen with a built-in espresso machine. Breathtaking sea views.",
        address: "Ocean View Plaza, Da Nang",
        city: "Da Nang",
        area: "Beach Side",
        ward: "Son Tra (Man Thai)",
        monthly_rent_vnd: 40000000,
        bedrooms: 2,
        bathrooms: 2,
        size_sqm: 110,
        is_featured: false,
        has_elevator: true,
        images: ["https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Botanical Oasis Apartment with 100+ Indoor Plants",
        description: "Live inside a greenhouse. This apartment comes with over 100 thriving indoor plants and an automated irrigation system. Incredible air quality and a unique natural aesthetic.",
        address: "Garden Rd, Hoi An",
        city: "Hoi An",
        area: "Country Side",
        ward: "Hoi An Tay (Tan An)",
        monthly_rent_vnd: 14000000,
        bedrooms: 1,
        bathrooms: 1,
        size_sqm: 65,
        is_featured: false,
        is_bright: true,
        images: ["https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Heritage Mansion with Stained Glass Windows",
        description: "Own a piece of history. This colonial-era mansion features original stained glass windows and hand-painted tile floors. High ceilings and a grand wooden staircase.",
        address: "Colonial Quarter, Hoi An",
        city: "Hoi An",
        area: "City Side",
        ward: "Hoi An (Cam Pho)",
        monthly_rent_vnd: 95000000,
        bedrooms: 6,
        bathrooms: 5,
        size_sqm: 450,
        is_featured: true,
        has_parking: true,
        images: ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Minimalist Loft with a Hanging Hammock Chair",
        description: "Open concept living space with a large hanging hammock chair in the middle. Features a mezzanine bedroom and a skylight for stargazing. Located in a quiet alleyway.",
        address: "Alley 10, Da Nang",
        city: "Da Nang",
        area: "City Side",
        ward: "Thanh Khe(Chinh Gian)",
        monthly_rent_vnd: 9000000,
        bedrooms: 1,
        bathrooms: 1,
        size_sqm: 55,
        is_featured: false,
        is_airy: true,
        images: ["https://images.unsplash.com/photo-1536376074432-ad7174afa677?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Art Deco Apartment with Bold Colors",
        description: "Retro-inspired design with bold geometric patterns and vibrant colors. Features a pink tiled bathroom and a teal kitchen. Perfect for those who love unique interior design.",
        address: "Art Walk, Da Nang",
        city: "Da Nang",
        area: "City Side",
        ward: "Hai Chau (Phuoc Ninh)",
        monthly_rent_vnd: 16500000,
        bedrooms: 2,
        bathrooms: 2,
        size_sqm: 85,
        is_featured: false,
        is_furnished: true,
        images: ["https://images.unsplash.com/photo-1615529182904-14819c35db37?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Penthouse with Private Rooftop Cinema",
        description: "Ultimate entertainment pad. The private rooftop deck features a 200-inch projector screen and a surround sound system. Large fire pit and outdoor kitchen included.",
        address: "Skyline Towers, Da Nang",
        city: "Da Nang",
        area: "Beach Side",
        ward: "Son Tra (Nai Hien Dong)",
        monthly_rent_vnd: 70000000,
        bedrooms: 3,
        bathrooms: 4,
        size_sqm: 240,
        is_featured: true,
        has_elevator: true,
        images: ["https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Bohemian Jungle Bungalow near An Bang Beach",
        description: "Cozy bungalow surrounded by lush tropical plants. Features a macrame wall hanging collection and a semi-outdoor stone bathtub. Very close to the beach and local surf shops.",
        address: "Beach Alley, Hoi An",
        city: "Hoi An",
        area: "Beach Side",
        ward: "Hoi An Tay (Cam An)",
        monthly_rent_vnd: 11000000,
        bedrooms: 1,
        bathrooms: 1,
        size_sqm: 50,
        is_featured: false,
        is_pet_friendly: true,
        images: ["https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Modern Apartment with an Indoor Vertical Herb Garden",
        description: "Cook with fresh ingredients every day. The kitchen features an automated indoor vertical herb garden. Sleek induction stove and high-end dishwasher included.",
        address: "Tech Hub, Da Nang",
        city: "Da Nang",
        area: "City Side",
        ward: "Hoa Cuong (Hoa Cuong Bac)",
        monthly_rent_vnd: 19000000,
        bedrooms: 2,
        bathrooms: 2,
        size_sqm: 95,
        is_featured: false,
        has_kitchen: true,
        images: ["https://images.unsplash.com/photo-1556912177-c5993e57f684?auto=format&fit=crop&w=800&q=80"]
    },
    {
        title: "Traditional Wooden House with Courtyard",
        description: "Experience authentic Vietnamese architecture. This wooden frame house centers around a traditional open courtyard with a small fountain. Very cool and airy even in summer.",
        address: "Old Town Edge, Hoi An",
        city: "Hoi An",
        area: "City Side",
        ward: "Hoi An (Son Phong)",
        monthly_rent_vnd: 28000000,
        bedrooms: 3,
        bathrooms: 2,
        size_sqm: 160,
        is_featured: false,
        is_airy: true,
        images: ["https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?auto=format&fit=crop&w=800&q=80"]
    }
];

let sql = `-- Generated test data for Feb 5th, 2026 and onwards\n`;

properties.forEach((p, index) => {
    const id = crypto.randomUUID();
    const createdAt = new Date(2026, 1, 5, 10 + (index % 12), index * 2).toISOString();
    const availableFrom = new Date(2026, 1, 5 + Math.floor(index / 2)).toISOString().split('T')[0];

    sql += `INSERT INTO public.properties (
        id, created_at, updated_at, title, description, address, city, area, ward,
        monthly_rent_vnd, monthly_rent_usd, bedrooms, bathrooms, size_sqm, 
        is_featured, status, is_serviced, has_balcony, has_pool, has_gym, 
        has_tv, has_kitchen, is_airy, is_bright, has_parking, has_elevator, 
        is_furnished, has_washing_machine, has_air_conditioning, is_pet_friendly,
        is_beachfront, is_riverfront, wifi_speed, workspace_type, available_from
    ) VALUES (
        '${id}', '${createdAt}', '${createdAt}', '${p.title.replace(/'/g, "''")}', '${p.description.replace(/'/g, "''")}', '${p.address.replace(/'/g, "''")}', 
        '${p.city}', '${p.area}', '${p.ward}', ${p.monthly_rent_vnd}, ${Math.round(p.monthly_rent_vnd / 25000)}, 
        ${p.bedrooms}, ${p.bathrooms}, ${p.size_sqm}, ${p.is_featured}, 'available',
        ${!!p.is_serviced}, ${!!p.has_balcony}, ${!!p.has_pool}, ${!!p.has_gym},
        ${!!p.has_tv}, ${p.has_kitchen !== false}, ${!!p.is_airy}, ${!!p.is_bright},
        ${!!p.has_parking}, ${!!p.has_elevator}, ${p.is_furnished !== false},
        ${!!p.has_washing_machine}, ${p.has_air_conditioning !== false}, ${!!p.is_pet_friendly},
        ${!!p.is_beachfront}, ${!!p.is_riverfront}, '${p.wifi_speed || 'normal'}', '${p.workspace_type || 'none'}', '${availableFrom}'
    );\n`;

    p.images.forEach((img, i) => {
        sql += `INSERT INTO public.property_images (id, property_id, image_url, sort_order) VALUES ('${crypto.randomUUID()}', '${id}', '${img}', ${i});\n`;
    });

    sql += `\n`;
});

fs.writeFileSync('supabase/test-data.sql', sql);
console.log('Successfully generated supabase/test-data.sql');
