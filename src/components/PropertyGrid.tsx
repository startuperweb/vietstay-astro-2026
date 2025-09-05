import React from 'react';
import PropertyCard from './PropertyCard';
import { Loader2 } from 'lucide-react';

// Simplified Property interface for the grid
interface Property {
  id: string;
  title: string;
  city: string;
  area: string | null;
  monthly_rent_usd: number;
  bedrooms: number;
  bathrooms: number;
  size_sqm: number | null;
  is_featured: boolean;
  property_images: Array<{
    image_url: string;
    alt_text: string | null;
  }>;
}

interface PropertyGridProps {
  properties: Property[] | null;
  loading: boolean;
  source: string; // To ensure correct back navigation
}

const PropertyGrid: React.FC<PropertyGridProps> = ({ properties, loading, source }) => {
  return (
    <section className="py-16 bg-gradient-subtle">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Featured Properties
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover handpicked apartments in Vietnam's most beautiful cities
          </p>
        </div>

        {loading ? (
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto" />
          </div>
        ) : (!properties || properties.length === 0) ? (
          <div className="text-center py-12">
            <h3 className="text-lg font-semibold mb-2">No properties found</h3>
            <p className="text-muted-foreground">Please try a different search or check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} source={source} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PropertyGrid;
