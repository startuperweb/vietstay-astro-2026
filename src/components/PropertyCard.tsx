import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Wifi, Car, Dumbbell, Bed, Bath, Square, PawPrint, CalendarClock, Bike, Waves, Umbrella, Heart, Sofa } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';
import { format as formatDate } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useStore } from '@nanostores/react';
import { $favoriteIds, toggleFavorite as toggleFavoriteAction } from '@/store/favoritesStore';

export type Property = Tables<'properties'> & {
  property_images: Tables<'property_images'>[];
  available_from?: string | null;
  has_moped_parking?: boolean | null;
  is_beachfront?: boolean | null;
  is_riverfront?: boolean | null;
  is_favorited?: boolean;
};

interface PropertyCardProps {
  property: Property;
  source: string; // 'home' or 'ai-results'
  isPerfectMatch?: boolean;
}

const PropertyCard = ({ property, source, isPerfectMatch }: PropertyCardProps) => {
  const navigate = (path: string) => {
    window.location.href = path;
  };
  const { user } = useAuth();
  const favoriteIds = useStore($favoriteIds);
  const isFavorited = favoriteIds.has(property.id);

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoriteAction(property.id);
  };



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
      amenities.push({ name: 'Beachfront', icon: <Umbrella className="w-3 h-3" /> });
    }
    if (property.is_riverfront) {
      amenities.push({ name: 'Riverfront', icon: <Waves className="w-3 h-3" /> });
    }
    if (property.is_furnished) {
      amenities.push({ name: 'Furnished', icon: <Sofa className="w-3 h-3" /> });
    }
    if (property.has_pool) {
      amenities.push({ name: 'Pool', icon: <Waves className="w-3 h-3" /> });
    }
    return amenities.slice(0, 3);
  };

  const primaryImage = property.property_images?.[0]?.image_url || '/placeholder.svg';
  const location = [property.area, property.ward, property.city].filter(Boolean).join(', ');

  const rentVnd = property.monthly_rent_vnd ?? 0;
  const formattedVndShort = `${(rentVnd / 1000000).toFixed(1)}M VND`;
  const formattedVndLong = `${rentVnd.toLocaleString('vi-VN')} VND`;

  return (
    <Card className={cn(
      "group overflow-hidden hover:shadow-elegant transition-all duration-300 hover:-translate-y-1 cursor-pointer h-full flex flex-col", 
      isPerfectMatch ? "border-2 border-green-500/50 shadow-[0_0_15px_rgba(34,197,94,0.15)] bg-green-50/5" : "",
      (property.status === 'reserved' || property.status === 'rented') ? "border-2 border-red-500/50 shadow-[0_0_15px_rgba(239,68,68,0.15)]" : ""
    )}
      onClick={() => navigate(`/property/${property.url_slug || property.id}?from=${source}`)}>
      <div className="relative overflow-hidden shrink-0">
        <img src={primaryImage} alt={property.title} className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300" />
        {isPerfectMatch && (
          <Badge className="absolute top-3 left-3 bg-green-600 text-white border-none shadow-sm z-20">Perfect Match</Badge>
        )}
        {property.is_featured && !isPerfectMatch && (<Badge className="absolute top-3 left-3 bg-accent text-white border border-[#C5A065]/50">Featured</Badge>)}
        {user && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full text-white border border-white/10 shadow-lg transition-all duration-300 hover:scale-110"
            onClick={handleFavoriteToggle}
          >
            <Heart className={cn("w-5 h-5 transition-all duration-300", isFavorited ? "fill-red-500 text-red-500 scale-110" : "text-white/90")} />
          </Button>
        )}
        {!user && (
          <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1">
            <span className="text-white text-xs font-medium">{formattedVndShort}/month</span>
          </div>
        )}
        {property.status === 'available_from' && property.available_from && (
          <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-sm rounded-full px-2 py-1 flex items-center space-x-1">
            <CalendarClock className="w-3 h-3 text-white" />
            <span className="text-white text-xs font-medium">From {formatDate(new Date(property.available_from), 'MMM dd')}</span>
          </div>
        )}
        {(property.status === 'reserved' || property.status === 'rented') && (
          <div className="absolute top-3 right-3 bg-red-600 border border-red-400 shadow-xl rounded-sm px-3 py-1.5 flex items-center justify-center z-30">
            <span className="text-white text-[10px] font-bold uppercase tracking-[0.2em] drop-shadow-sm">Reserved / Under Offer</span>
          </div>
        )}
        {/* Debug: {console.log(`Property ${property.title} status:`, property.status)} */}
      </div>

      <CardContent className="p-6 flex flex-col flex-grow">
        <div className="space-y-3 flex flex-col h-full">
          <div className="space-y-3">
            <div>
              <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-2">{property.title}</h3>
              <div className="flex items-center text-muted-foreground text-sm mt-1"><MapPin className="w-4 h-4 mr-1" />{location}</div>
            </div>
            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
              <div className="flex items-center space-x-1"><Bed className="w-4 h-4" /><span>{property.bedrooms === 0 ? 'Studio' : property.bedrooms}</span></div>
              <div className="flex items-center space-x-1"><Bath className="w-4 h-4" /><span>{property.bathrooms}</span></div>
              {!!property.size_sqm && <div className="flex items-center space-x-1"><Square className="w-4 h-4" /><span>{property.size_sqm}m²</span></div>}
            </div>
            <div className="flex flex-wrap gap-2">
              {getAmenities().map((amenity, index) => (
                <div key={index} className="flex items-center space-x-1 text-xs bg-muted border border-[#C5A065]/30 rounded-full px-2 py-1">
                  {amenity.icon}<span>{amenity.name}</span>
                </div>
              ))}
              {property.workspace_type !== 'none' && (
                <div className="text-xs bg-blue-100/10 text-blue-400 border border-[#C5A065]/30 rounded-full px-2 py-1">
                  Workspace
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between pt-4 mt-auto">
            <div>
              <span className="text-2xl font-bold text-primary">{formattedVndLong}</span>
              <span className="text-muted-foreground text-sm">/month</span>
            </div>
            <Button variant="outline" className="border-[#C5A065]/50 hover:bg-primary hover:text-white transition-colors">
              View Details
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default PropertyCard;