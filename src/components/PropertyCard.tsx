import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Heart, Star, MapPin, Wifi, Car, Waves } from 'lucide-react';
import { useState } from 'react';

interface Property {
  id: string;
  title: string;
  location: string;
  price: number;
  rating: number;
  reviews: number;
  image: string;
  amenities: string[];
  type: string;
  isNew?: boolean;
}

interface PropertyCardProps {
  property: Property;
}

const PropertyCard = ({ property }: PropertyCardProps) => {
  const [isLiked, setIsLiked] = useState(false);

  const amenityIcons: { [key: string]: any } = {
    'Strong WiFi': Wifi,
    'Beach Access': Waves, 
    'Parking': Car,
  };

  return (
    <div className="group bg-card rounded-2xl overflow-hidden shadow-card hover:shadow-elegant transition-all duration-300 transform hover:-translate-y-2">
      {/* Image Container */}
      <div className="relative overflow-hidden">
        <img 
          src={property.image} 
          alt={property.title}
          className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-500"
        />
        
        {/* Overlay Elements */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
          {property.isNew && (
            <Badge className="bg-primary text-primary-foreground">New</Badge>
          )}
          <Button 
            variant="ghost" 
            size="icon"
            className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white ml-auto"
            onClick={() => setIsLiked(!isLiked)}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
          </Button>
        </div>

        {/* Quick Book Button - Shows on Hover */}
        <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <Button variant="glass" className="w-full">
            Quick Book
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h3 className="font-semibold text-lg text-card-foreground mb-1 line-clamp-1">
              {property.title}
            </h3>
            <div className="flex items-center text-muted-foreground text-sm mb-3">
              <MapPin className="w-4 h-4 mr-1" />
              {property.location}
            </div>
          </div>
          
          <div className="flex items-center space-x-1 text-sm">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span className="font-medium">{property.rating}</span>
            <span className="text-muted-foreground">({property.reviews})</span>
          </div>
        </div>

        {/* Amenities */}
        <div className="flex flex-wrap gap-2 mb-4">
          {property.amenities.slice(0, 3).map((amenity) => {
            const Icon = amenityIcons[amenity];
            return (
              <div key={amenity} className="flex items-center space-x-1 text-xs bg-muted rounded-full px-2 py-1">
                {Icon && <Icon className="w-3 h-3" />}
                <span>{amenity}</span>
              </div>
            );
          })}
        </div>

        {/* Price and Type */}
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm text-muted-foreground">{property.type}</span>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold text-primary">${property.price}</span>
            <span className="text-sm text-muted-foreground">/night</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;