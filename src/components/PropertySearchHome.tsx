import React from 'react';
import PropertySearch, { type SearchFilters } from './PropertySearch';
import { format } from 'date-fns';

const PropertySearchHome = () => {
    const handleSearch = (filters: SearchFilters) => {
        const params = new URLSearchParams();
        if (filters.query) params.set('query', filters.query);
        if (filters.city && filters.city !== 'All Cities') params.set('city', filters.city);
        if (filters.area && filters.area !== 'All Areas') params.set('area', filters.area);
        if (filters.ward && filters.ward !== 'All Wards') params.set('ward', filters.ward);
        if (filters.bedrooms && filters.bedrooms !== 'Any') params.set('bedrooms', filters.bedrooms);
        if (filters.bathrooms && filters.bathrooms !== 'Any') params.set('bathrooms', filters.bathrooms);
        if (filters.guests > 1) params.set('guests', String(filters.guests));
        if (filters.priceRange[0] !== 1000000 || filters.priceRange[1] !== 50000000) {
            params.set('priceRange', `${filters.priceRange[0]}-${filters.priceRange[1]}`);
        }

        // Convert amenities list to boolean flags in search URL if they are special ones
        filters.amenities.forEach(a => {
            params.set(a, 'true');
        });

        if (filters.has_moped_parking) params.set('has_moped_parking', 'true');
        if (filters.is_beachfront) params.set('is_beachfront', 'true');
        if (filters.is_riverfront) params.set('is_riverfront', 'true');

        if (filters.checkIn) params.set('checkIn', format(filters.checkIn, 'yyyy-MM-dd'));
        if (filters.checkOut) params.set('checkOut', format(filters.checkOut, 'yyyy-MM-dd'));

        params.set('type', 'manual');
        window.location.href = `/ai-results?${params.toString()}`;
    };

    return <PropertySearch onSearch={handleSearch} />;
};

export default PropertySearchHome;
