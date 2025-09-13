import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Wifi, Car, Dumbbell, Bed, Bath, Square, PawPrint, CalendarClock, Bike, Waves, Umbrella } from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';
import { format as formatDate } from 'date-fns';

type Property = Tables<'properties'> & {
  property_images: Tables<'property_images'>[];
  available_from?: string | null; // Added available_from to the type definition
  has_moped_parking?: boolean; // New amenity
  is_beachfront?: boolean; // New amenity
  is_riverfront?: boolean; // New amenity
};

interface PropertyCardProps {
  property: Property;
  source: string; // 'home' or 'ai-results'
}

const PropertyCard = ({ property, source }: PropertyCardProps) => {
  const navigate = useNavigate();
  
  const getAmenities = () => {
    const amenities = [];
    if (property.wifi_speed === 'fast' || property.wifi_speed === 'fiber') {
      amenities.push({ name: 'Strong WiFi', icon: <Wifi className="w-3 h-3" /> });
    }
    if (property.has_parking) {
      amenities.push({ name: 'Car Parking', icon: <Car className="w-3 h-3" /> });
    }
    if (property.has_moped_parking) {
      amenities.push({ name: 'Moped Parking', icon: <Bike className="w-3 h-3" /> });
    }
    if (property.has_gym) {
      amenities.push({ name: 'Gym', icon: <Dumbbell className="w-3 h-3" /> });
    }
    if (property.is_pet_friendly) {
      amenities.push({ name: 'Pet-friendly', icon: <PawPrint className="w-3 h-3" /> });
    }
    if (property.is_beachfront) {
      amenities.push({ name: 'Beachfront', icon: <Umbrella className="w-3 h-3" /> }); // Reverted icon to Umbrella
    }
    if (property.is_riverfront) {
      amenities.push({ name: 'Riverfront', icon: <Waves className="w-3 h-3" /> });
    }
    return amenities.slice(0, 3);
  };

  const primaryImage = property.property_images?.[0]?.image_url || '/placeholder.svg';
  const location = property.area ? `${property.area}, ${property.city}` : property.city;

  const rentVnd = property.monthly_rent_vnd ?? 0;
  const formattedVndShort = `${(rentVnd / 1000000).toFixed(1)}M VND`;
  const formattedVndLong = `${rentVnd.toLocaleString('en-US')} VND`;

  return (
    <Card className="group overflow-hidden hover:shadow-elegant transition-all duration-300 hover:-translate-y-1 cursor-pointer"
          onClick={() => navigate(`/property/${property.id}?from=${source}`)}>
      <div className="relative overflow-hidden">
        <img src={primaryImage} alt={property.title} className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300" />
        {property.is_featured && (<Badge className="absolute top-3 left-3 bg-accent text-white">Featured</Badge>)}
        <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1">
          <span className="text-white text-xs font-medium">{formattedVndShort}/month</span>
        </div>
        {property.status === 'available_from' && property.available_from && (
          <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1 flex items-center space-x-1">
            <CalendarClock className="w-3 h-3 text-white" />
            <span className="text-white text-xs font-medium">From {formatDate(new Date(property.available_from), 'MMM dd')}</span>
          </div>
        )}
      </div>
      
      <CardContent className="p-6">
        <div className="space-y-3">
          <div>
            <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2">{property.title}</h3>
            <div className="flex items-center text-muted-foreground text-sm mt-1"><MapPin className="w-4 h-4 mr-1" />{location}</div>
          </div>
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1"><Bed className="w-4 h-4" /><span>{property.bedrooms}</span></div>
            <div className="flex items-center space-x-1"><Bath className="w-4 h-4" /><span>{property.bathrooms}</span></div>
            {property.size_sqm && <div className="flex items-center space-x-1"><Square className="w-4 h-4" /><span>{property.size_sqm}m²</span></div>}
          </div>
          <div className="flex flex-wrap gap-2">
            {getAmenities().map((amenity, index) => (<div key={index} className="flex items-center space-x-1 text-xs bg-muted rounded-full px-2 py-1">{amenity.icon}<span>{amenity.name}</span></div>))}
            {property.workspace_type !== 'none' && <div className="text-xs bg-blue-100 text-blue-800 rounded-full px-2 py-1">Workspace</div>}
          </div>
          <div className="flex items-center justify-between pt-4">
            <div>
              <span className="text-2xl font-bold text-primary">{formattedVndLong}</span>
              <span className="text-muted-foreground text-sm">/month</span>
            </div>
            <Button variant="outline" className="hover:bg-primary hover:text-white transition-colors">View Details</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PropertyCard;