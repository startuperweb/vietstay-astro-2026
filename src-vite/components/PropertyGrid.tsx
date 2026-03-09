import React from 'react';
import PropertyCard from './PropertyCard';
import { Loader2 } from 'lucide-react';
import { Tables } from '../integrations/supabase/types';

type Property = Tables<'properties'> & {
  property_images: Tables<'property_images'>[];
};

interface PropertyGridProps {
  properties: Property[] | null;
  loading: boolean;
  source: string; // To ensure correct back navigation
}

const PropertyGrid: React.FC<PropertyGridProps> = ({ properties, loading, source }) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!properties || properties.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-semibold">No properties found</h3>
        <p className="text-muted-foreground">Try adjusting your search filters.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {properties.map((property) => (
        <PropertyCard key={property.id} property={property} source={source} />
      ))}
    </div>
  );
};

export default PropertyGrid;