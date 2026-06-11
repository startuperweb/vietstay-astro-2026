import React, { useState, useEffect } from 'react';
import { AppProvider } from '@/components/SharedProvider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import {
  MapPin, Wifi, Car, Dumbbell, Waves, AirVent, Sun,
  Utensils, Tv, WashingMachine, Snowflake, Building,
  DollarSign, Bed, Bath, Square, CalendarClock, PawPrint, Users, Loader2, ChevronLeft, ChevronRight, Eye, Bike, Umbrella, Edit, Heart, Sofa, Archive
} from 'lucide-react';
import AgencyContact from '@/components/agency/AgencyContact';
import ViewingRequestModal from '@/components/agency/ViewingRequestModal';
import AgencyBookingModal from '@/components/agency/AgencyBookingModal';
import PropertyForm from '@/components/admin/PropertyForm';
import type { Tables } from '@/integrations/supabase/types';
import { format as formatDate } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast as sonnerToast } from 'sonner';
import { useStore } from '@nanostores/react';
import { $favoriteIds, toggleFavorite as toggleFavoriteAction } from '@/store/favoritesStore';

interface PropertyDetailProps {
  id?: string;
  lang?: string;
}


type Property = Tables<'properties'> & {
  property_images: Tables<'property_images'>[];
  available_from?: string | null;
  has_moped_parking?: boolean;
  is_beachfront?: boolean;
  is_riverfront?: boolean;
  is_favorited?: boolean;
  video_url?: string | null;
};

const PropertyDetailContent = ({ id: propId }: PropertyDetailProps) => {
  const [searchParams] = useState(typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams());
  const id = propId;
  const navigate = (path: string | number) => {
    if (typeof path === 'number') {
      window.history.go(path);
    } else {
      window.location.href = path;
    }
  };
  const { toast } = useToast();
  const { isAdmin, user } = useAuth();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showViewingRequest, setShowViewingRequest] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showEditPropertyModal, setShowEditPropertyModal] = useState(false);
  
  const favoriteIds = useStore($favoriteIds);
  const isFavorited = property ? favoriteIds.has(property.id) : false;

  const fromSource = searchParams.get('from');

  useEffect(() => {
    if (id) {
      fetchProperty();
    }
  }, [id, user]);

  useEffect(() => {
    const deferredAction = localStorage.getItem('deferredAction');
    if (deferredAction && user && property) {
      const { action, propertyId } = JSON.parse(deferredAction);
      if (propertyId === id) {
        if (action === 'viewing') setShowViewingRequest(true);
        if (action === 'booking') setShowBookingModal(true);
        if (action === 'favorite') handleFavoriteToggle();
      }
      localStorage.removeItem('deferredAction');
    }
  }, [user, id, property]);

  const fetchProperty = async () => {
    try {
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id as string);
      let query = supabase.from('properties').select(`*, property_images (*)`);
      
      if (isUUID) {
        query = query.eq('id', id as string);
      } else {
        query = query.eq('url_slug', id as string);
      }

      const { data, error } = await query.single();

      if (error) {
        if (error.code === 'PGRST116') navigate('/404');
        else throw error;
        return;
      }

      setProperty(data as Property);
      // @ts-ignore - increment_view_count is not in the generated types but exists in DB
      await supabase.rpc('increment_view_count', { property_id: data.id });
    } catch (error) {
      console.error('Error fetching property:', error);
      toast({
        title: "Error",
        description: "Failed to load property details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (actionName: 'viewing' | 'booking' | 'favorite') => {
    if (!user) {
      sonnerToast.info('Please log in or create an account to continue.');
      localStorage.setItem('deferredAction', JSON.stringify({ action: actionName, propertyId: id }));
      navigate('/auth');
    } else {
      if (actionName === 'viewing') setShowViewingRequest(true);
      if (actionName === 'booking') setShowBookingModal(true);
      if (actionName === 'favorite') handleFavoriteToggle();
    }
  };

  const handleFavoriteToggle = () => {
    if (!user) {
      handleActionClick('favorite');
      return;
    }
    if (!property) return;
    toggleFavoriteAction(property.id);
  };

  const getAmenityIcon = (amenity: string) => {
    const icons: { [key: string]: React.ReactNode } = {
      'WiFi': <Wifi className="w-4 h-4" />,
      'Car Parking': <Car className="w-4 h-4" />,
      'Moped Parking': <Bike className="w-4 h-4" />,
      'Gym': <Dumbbell className="w-4 h-4" />,
      'Pool': <Waves className="w-4 h-4" />,
      'Airy': <AirVent className="w-4 h-4" />,
      'Bright': <Sun className="w-4 h-4" />,
      'Kitchen': <Utensils className="w-4 h-4" />,
      'TV': <Tv className="w-4 h-4" />,
      'Washing Machine': <WashingMachine className="w-4 h-4" />,
      'Air Conditioning': <Snowflake className="w-4 h-4" />,
      'Elevator': <Archive className="w-4 h-4" />,
      'Pet-friendly': <PawPrint className="w-4 h-4" />,
      'Beachfront': <Umbrella className="w-4 h-4" />,
      'Riverfront': <Waves className="w-4 h-4" />,
      'Furnished': <Sofa className="w-4 h-4" />,
      'Balcony': <Building className="w-4 h-4" />,
    };
    return icons[amenity] || <div className="w-4 h-4 bg-primary rounded-full" />;
  };

  const getAmenities = () => {
    if (!property) return [];
    const amenities = [];
    if (property.is_furnished) amenities.push('Furnished');
    if (property.has_balcony) amenities.push('Balcony');
    if (property.wifi_speed) amenities.push(`WiFi: ${property.wifi_speed}`);
    if (property.has_parking) amenities.push('Car Parking');
    if (property.has_moped_parking) amenities.push('Moped Parking');
    if (property.has_gym) amenities.push('Gym');
    if (property.has_pool) amenities.push('Pool');
    if (property.is_airy) amenities.push('Airy');
    if (property.is_bright) amenities.push('Bright');
    if (property.has_kitchen) amenities.push('Kitchen');
    if (property.has_tv) amenities.push('TV');
    if (property.has_washing_machine) amenities.push('Washing Machine');
    if (property.has_air_conditioning) amenities.push('Air Conditioning');
    if (property.has_elevator) amenities.push('Elevator');
    if (property.is_pet_friendly) amenities.push('Pet-friendly');
    if (property.is_beachfront) amenities.push('Beachfront');
    if (property.is_riverfront) amenities.push('Riverfront');
    return amenities;
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return null;

    // YouTube
    const ytRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const ytMatch = url.match(ytRegex);
    if (ytMatch && ytMatch[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }

    // Vimeo
    const vimeoRegex = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/i;
    const vimeoMatch = url.match(vimeoRegex);
    if (vimeoMatch && vimeoMatch[1]) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }

    return url; // Return as is if it's already an embed link or other
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!property) return <div className="min-h-screen flex items-center justify-center"><h1 className="text-2xl font-bold">Property Not Found</h1></div>;

  const images = property.property_images?.sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)) || [];

  let backButtonText = "Back to Properties";
  if (fromSource === 'ai-results') {
    backButtonText = "Back to Results";
  } else if (fromSource === 'dashboard-favorites') {
    backButtonText = "Back to Dashboard";
  } else if (fromSource === 'admin') {
    backButtonText = "Back to Dashboard";
  } else if (fromSource === 'home') {
    backButtonText = "Back to Home";
  }

  const propertyLocation = [property.area, property.ward, property.city].filter(Boolean).join(', ');

  const displayStatus = () => {
    if (property.status === 'available_from' && property.available_from) {
      return <Badge variant="secondary" className="bg-orange-100 text-orange-800">Available from {formatDate(new Date(property.available_from), 'MMM dd, yyyy')}</Badge>;
    } else if (property.status === 'available') {
      return <Badge variant="secondary" className="bg-green-100 text-green-800">Available Now</Badge>;
    } else if (property.status === 'reserved' || property.status === 'rented') {
      return <Badge className="bg-red-600 text-white border border-red-400 px-4 py-1.5 font-bold uppercase tracking-[0.2em] shadow-lg">Reserved / Under Offer</Badge>;
    } else {
      return <Badge variant="destructive">Status: {property.status}</Badge>;
    }
  };

  const handleEditSuccess = () => {
    setShowEditPropertyModal(false);
    fetchProperty(); // Re-fetch property data to update the view
  };

  const workspaceText = property.workspace_type === 'simple_desk' ? 'Simple desk setup' : property.workspace_type === 'ergonomic_setup' ? 'Ergonomic workspace' : 'None';

  const handleBackClick = () => {
    if (typeof window !== 'undefined') {
      const isInternalReferrer = document.referrer && document.referrer.includes(window.location.host);
      
      if (isInternalReferrer) {
        navigate(-1);
      } else {
        if (fromSource === 'admin') {
          navigate('/admin');
        } else if (fromSource === 'dashboard-favorites') {
          navigate('/dashboard');
        } else {
          navigate('/');
        }
      }
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen bg-background pt-20 md:pt-24">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          {fromSource !== 'dashboard' ? (
            <Button variant="ghost" onClick={handleBackClick} className="border border-[#C5A065]/30 hover:bg-[#C5A065]/10">
              <ChevronLeft className="w-4 h-4 mr-2" />
              {backButtonText}
            </Button>
          ) : <div />}
          {isAdmin && property && (
            <Button onClick={() => setShowEditPropertyModal(true)}>
              <Edit className="w-4 h-4 mr-2" />
              Edit Property
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {images.length > 0 && (
              <Card>
                <CardContent className="p-0">
                  <div className="relative">
                    <img src={images[currentImageIndex]?.image_url} alt={images[currentImageIndex]?.alt_text || property.title} className="w-full h-96 object-cover rounded-t-lg" />
                    {images.length > 1 && (
                      <>
                        <Button variant="secondary" size="sm" className="absolute left-4 top-1/2 -translate-y-1/2" onClick={() => setCurrentImageIndex((currentImageIndex - 1 + images.length) % images.length)}><ChevronLeft className="w-4 h-4" /></Button>
                        <Button variant="secondary" size="sm" className="absolute right-4 top-1/2 -translate-y-1/2" onClick={() => setCurrentImageIndex((currentImageIndex + 1) % images.length)}><ChevronRight className="w-4 h-4" /></Button>
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">{images.map((_: any, index: number) => (<button key={index} className={`w-2 h-2 rounded-full ${index === currentImageIndex ? 'bg-white' : 'bg-white/50'}`} onClick={() => setCurrentImageIndex(index)} />))}</div>
                      </>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-4 right-4 z-10 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full text-white border border-white/10 shadow-lg transition-all duration-300 hover:scale-110"
                      onClick={() => handleActionClick('favorite')}
                    >
                      <Heart className={cn("w-5 h-5 transition-all duration-300", isFavorited ? "fill-red-500 text-red-500 scale-110" : "text-white/90")} />
                    </Button>

                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl">{property.title}</CardTitle>
                    <CardDescription className="flex items-center mt-2"><MapPin className="w-4 h-4 mr-1" />{propertyLocation}</CardDescription>
                    {property.status === 'available_from' && property.available_from && (
                      <div className="flex items-center text-sm text-muted-foreground mt-2">
                        <CalendarClock className="w-4 h-4 mr-1" />
                        Available from {formatDate(new Date(property.available_from), 'MMM dd, yyyy')}
                      </div>
                    )}
                  </div>
                  {displayStatus()}
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex items-center space-x-2"><Bed className="w-5 h-5 text-muted-foreground" /><span>{property.bedrooms} {property.bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}</span></div>
                  <div className="flex items-center space-x-2"><Bath className="w-5 h-5 text-muted-foreground" /><span>{property.bathrooms} {property.bathrooms === 1 ? 'Bathroom' : 'Bathrooms'}</span></div>
                  {!!property.size_sqm && <div className="flex items-center space-x-2"><Square className="w-5 h-5 text-muted-foreground" /><span>{property.size_sqm} m²</span></div>}
                  {!!property.floor_number && <div className="flex items-center space-x-2"><Building className="w-5 h-5 text-muted-foreground" /><span>Floor {property.floor_number}</span></div>}
                  {!!property.max_tenants && <div className="flex items-center space-x-2"><Users className="w-5 h-5 text-muted-foreground" /><span>Max {property.max_tenants} Tenants</span></div>}
                </div>
                {property.video_url && (
                  <div className="mb-6">
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                      <Tv className="w-4 h-4" /> Video Walkthrough
                    </h3>
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
                      <iframe
                        src={getEmbedUrl(property.video_url) || ''}
                        className="absolute inset-0 h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}
                {property.description && <div><h3 className="font-semibold mb-2">Description</h3><p className="text-muted-foreground leading-relaxed">{property.description}</p></div>}
                <div>
                  <h3 className="font-semibold mb-3">Features & Amenities</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {getAmenities().map((amenity, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        {getAmenityIcon(amenity.split(':')[0])}
                        <span className="text-sm">{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Workspace</h3>
                  <p className="text-muted-foreground">{workspaceText}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <div className="text-3xl font-bold text-primary">{property.monthly_rent_vnd.toLocaleString('vi-VN')} VND</div>
                  {!!property.deposit_vnd && <div className="text-sm text-muted-foreground mt-2">Deposit: {property.deposit_vnd.toLocaleString('vi-VN')} VND</div>}
                </div>
                <div className="space-y-3">
                  {(property.status === 'reserved' || property.status === 'rented') ? (
                    <div className="space-y-4">
                      <div className="p-4 bg-red-50 border border-red-100 rounded-lg text-center">
                        <p className="text-sm font-bold text-red-600 uppercase tracking-wider mb-1">Under Offer</p>
                        <p className="text-xs text-red-500">A deposit has been placed or the property is already rented. New inquiries are currently closed.</p>
                      </div>
                      <Button className="w-full opacity-50 grayscale cursor-not-allowed" size="lg" disabled>
                        <DollarSign className="w-4 h-4 mr-2" />Inquire & Secure
                      </Button>
                      <Button className="w-full opacity-50 grayscale cursor-not-allowed" size="lg" variant="outline" disabled>
                        <Eye className="w-4 h-4 mr-2" />Request Viewing
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Button className="w-full border border-[#C5A065]/50 hover:bg-[#C5A065]/20" size="lg" onClick={() => handleActionClick('booking')}>
                        <DollarSign className="w-4 h-4 mr-2" />Inquire & Secure
                      </Button>
                      <Button className="w-full border border-[#C5A065]/50 hover:bg-[#C5A065]/10" size="lg" variant="outline" onClick={() => handleActionClick('viewing')}>
                        <Eye className="w-4 h-4 mr-2" />Request Viewing
                      </Button>
                    </>
                  )}
                  <div className="text-xs text-center text-muted-foreground">VietStay handles all bookings • No hidden fees</div>
                </div>
              </CardContent>
            </Card>
            <AgencyContact />
          </div>
        </div>

        <ViewingRequestModal isOpen={showViewingRequest} onClose={() => setShowViewingRequest(false)} property={{ id: property.id, title: property.title, address: property.address }} />
        <AgencyBookingModal isOpen={showBookingModal} onClose={() => setShowBookingModal(false)} property={{ id: property.id, title: property.title, address: property.address, monthly_rent_vnd: property.monthly_rent_vnd, deposit_vnd: property.deposit_vnd ?? undefined, min_rental_period: property.min_rental_period ?? undefined, available_from: property.available_from ?? undefined }} />

        {/* Property Edit Modal */}
        {showEditPropertyModal && property && (
          <PropertyForm
            property={property}
            onClose={() => setShowEditPropertyModal(false)}
            onSuccess={handleEditSuccess}
          />
        )}
      </div>
    </div>
  );
};

export default function PropertyDetail(props: PropertyDetailProps) {
  return (
    <AppProvider>
      <PropertyDetailContent {...props} />
    </AppProvider>
  );
}