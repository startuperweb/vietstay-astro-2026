import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  MapPin, Wifi, Car, Dumbbell, Waves, AirVent, Sun, 
  Utensils, Tv, WashingMachine, Snowflake, Building, 
  Calendar, Clock, DollarSign, Bed, Bath, Square,
  ChevronLeft, ChevronRight, Loader2, Send
} from 'lucide-react';

interface Property {
  id: string;
  title: string;
  description: string | null;
  address: string;
  city: string;
  area: string | null;
  monthly_rent_usd: number;
  monthly_rent_vnd: number;
  deposit_usd: number | null;
  deposit_vnd: number | null;
  size_sqm: number | null;
  bedrooms: number;
  bathrooms: number;
  floor_number: number | null;
  status: string;
  is_serviced: boolean;
  has_balcony: boolean;
  has_pool: boolean;
  has_gym: boolean;
  has_tv: boolean;
  has_kitchen: boolean;
  is_airy: boolean;
  is_bright: boolean;
  has_parking: boolean;
  has_elevator: boolean;
  is_furnished: boolean;
  has_washing_machine: boolean;
  has_air_conditioning: boolean;
  wifi_speed: string;
  workspace_type: string;
  view_count: number;
  property_images: Array<{
    id: string;
    image_url: string;
    alt_text: string | null;
    sort_order: number;
  }>;
}

const PropertyDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    message: '',
    moveInDate: '',
    lengthOfStay: ''
  });

  useEffect(() => {
    if (id) {
      fetchProperty();
    }
  }, [id]);

  const fetchProperty = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select(`
          *,
          property_images (
            id,
            image_url,
            alt_text,
            sort_order
          )
        `)
        .eq('id', id)
        .eq('status', 'available')
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          navigate('/404');
          return;
        }
        throw error;
      }

      setProperty(data);
      
      // Increment view count
      await supabase
        .from('properties')
        .update({ view_count: (data.view_count || 0) + 1 })
        .eq('id', id);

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

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingInquiry(true);

    try {
      const { error } = await supabase
        .from('inquiries')
        .insert([{
          property_id: id,
          user_id: user?.id || null,
          full_name: inquiryForm.fullName,
          email: inquiryForm.email,
          phone_number: inquiryForm.phoneNumber || null,
          message: inquiryForm.message || null,
          move_in_date: inquiryForm.moveInDate || null,
          length_of_stay: inquiryForm.lengthOfStay || null,
        }]);

      if (error) throw error;

      toast({
        title: "Inquiry Sent!",
        description: "Your inquiry has been sent to the property owner. They will contact you soon.",
      });

      setShowInquiryForm(false);
      setInquiryForm({
        fullName: '',
        email: '',
        phoneNumber: '',
        message: '',
        moveInDate: '',
        lengthOfStay: ''
      });
    } catch (error) {
      console.error('Error submitting inquiry:', error);
      toast({
        title: "Error",
        description: "Failed to send inquiry. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingInquiry(false);
    }
  };

  const getAmenityIcon = (amenity: string) => {
    const icons: { [key: string]: React.ReactNode } = {
      'Strong WiFi': <Wifi className="w-4 h-4" />,
      'Parking': <Car className="w-4 h-4" />,
      'Gym': <Dumbbell className="w-4 h-4" />,
      'Pool': <Waves className="w-4 h-4" />,
      'Airy': <AirVent className="w-4 h-4" />,
      'Bright': <Sun className="w-4 h-4" />,
      'Kitchen': <Utensils className="w-4 h-4" />,
      'TV': <Tv className="w-4 h-4" />,
      'Washing Machine': <WashingMachine className="w-4 h-4" />,
      'Air Conditioning': <Snowflake className="w-4 h-4" />,
      'Elevator': <Building className="w-4 h-4" />,
    };
    return icons[amenity] || <div className="w-4 h-4 bg-primary rounded-full" />;
  };

  const getAmenities = () => {
    if (!property) return [];
    
    const amenities = [];
    if (property.wifi_speed === 'fast' || property.wifi_speed === 'fiber') amenities.push('Strong WiFi');
    if (property.has_parking) amenities.push('Parking');
    if (property.has_gym) amenities.push('Gym');
    if (property.has_pool) amenities.push('Pool');
    if (property.is_airy) amenities.push('Airy');
    if (property.is_bright) amenities.push('Bright');
    if (property.has_kitchen) amenities.push('Kitchen');
    if (property.has_tv) amenities.push('TV');
    if (property.has_washing_machine) amenities.push('Washing Machine');
    if (property.has_air_conditioning) amenities.push('Air Conditioning');
    if (property.has_elevator) amenities.push('Elevator');
    
    return amenities;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Property Not Found</h1>
          <Button onClick={() => navigate('/')}>Back to Properties</Button>
        </div>
      </div>
    );
  }

  const images = property.property_images?.sort((a, b) => a.sort_order - b.sort_order) || [];

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto px-4 py-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Properties
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image Gallery */}
            {images.length > 0 && (
              <Card>
                <CardContent className="p-0">
                  <div className="relative">
                    <img
                      src={images[currentImageIndex]?.image_url}
                      alt={images[currentImageIndex]?.alt_text || property.title}
                      className="w-full h-96 object-cover rounded-t-lg"
                    />
                    {images.length > 1 && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="absolute left-4 top-1/2 -translate-y-1/2"
                          onClick={() => setCurrentImageIndex(
                            currentImageIndex === 0 ? images.length - 1 : currentImageIndex - 1
                          )}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="absolute right-4 top-1/2 -translate-y-1/2"
                          onClick={() => setCurrentImageIndex(
                            currentImageIndex === images.length - 1 ? 0 : currentImageIndex + 1
                          )}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
                          {images.map((_, index) => (
                            <button
                              key={index}
                              className={`w-2 h-2 rounded-full ${
                                index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                              }`}
                              onClick={() => setCurrentImageIndex(index)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Property Details */}
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-2xl">{property.title}</CardTitle>
                    <CardDescription className="flex items-center mt-2">
                      <MapPin className="w-4 h-4 mr-1" />
                      {property.area ? `${property.area}, ` : ''}{property.city}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-800">
                    Available
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Property Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex items-center space-x-2">
                    <Bed className="w-5 h-5 text-muted-foreground" />
                    <span>{property.bedrooms} {property.bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Bath className="w-5 h-5 text-muted-foreground" />
                    <span>{property.bathrooms} {property.bathrooms === 1 ? 'Bathroom' : 'Bathrooms'}</span>
                  </div>
                  {property.size_sqm && (
                    <div className="flex items-center space-x-2">
                      <Square className="w-5 h-5 text-muted-foreground" />
                      <span>{property.size_sqm} m²</span>
                    </div>
                  )}
                  {property.floor_number && (
                    <div className="flex items-center space-x-2">
                      <Building className="w-5 h-5 text-muted-foreground" />
                      <span>Floor {property.floor_number}</span>
                    </div>
                  )}
                </div>

                {/* Description */}
                {property.description && (
                  <div>
                    <h3 className="font-semibold mb-2">Description</h3>
                    <p className="text-muted-foreground leading-relaxed">{property.description}</p>
                  </div>
                )}

                {/* Amenities */}
                <div>
                  <h3 className="font-semibold mb-3">Amenities</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {getAmenities().map((amenity, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        {getAmenityIcon(amenity)}
                        <span className="text-sm">{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Workspace Info */}
                {property.workspace_type !== 'none' && (
                  <div>
                    <h3 className="font-semibold mb-2">Workspace</h3>
                    <p className="text-muted-foreground">
                      {property.workspace_type === 'simple_desk' ? 'Simple desk setup' : 'Ergonomic workspace with proper desk and chair'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Booking Sidebar */}
          <div className="space-y-6">
            {/* Price Card */}
            <Card>
              <CardContent className="p-6">
                <div className="text-center mb-6">
                  <div className="text-3xl font-bold text-primary">
                    ${property.monthly_rent_usd}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    ≈ {property.monthly_rent_vnd.toLocaleString()} VND / month
                  </div>
                  {property.deposit_usd && (
                    <div className="text-sm text-muted-foreground mt-2">
                      Deposit: ${property.deposit_usd}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <Button 
                    className="w-full" 
                    size="lg"
                    onClick={() => setShowInquiryForm(true)}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send Inquiry
                  </Button>
                  
                  <div className="text-xs text-center text-muted-foreground">
                    No booking fees • Free cancellation
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Property Features */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Property Features</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Property Type</span>
                  <span className="text-sm font-medium">
                    {property.is_serviced ? 'Serviced Apartment' : 'Regular Apartment'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">WiFi Speed</span>
                  <span className="text-sm font-medium capitalize">{property.wifi_speed}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Furnished</span>
                  <span className="text-sm font-medium">
                    {property.is_furnished ? 'Yes' : 'No'}
                  </span>
                </div>
                {property.view_count > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Views</span>
                    <span className="text-sm font-medium">{property.view_count}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Inquiry Form Modal */}
        {showInquiryForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Send Inquiry</CardTitle>
                <CardDescription>
                  Get in touch about {property.title}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      value={inquiryForm.fullName}
                      onChange={(e) => setInquiryForm(prev => ({ ...prev, fullName: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={inquiryForm.email}
                      onChange={(e) => setInquiryForm(prev => ({ ...prev, email: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="phoneNumber">Phone Number</Label>
                    <Input
                      id="phoneNumber"
                      value={inquiryForm.phoneNumber}
                      onChange={(e) => setInquiryForm(prev => ({ ...prev, phoneNumber: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="moveInDate">Preferred Move-in Date</Label>
                    <Input
                      id="moveInDate"
                      type="date"
                      value={inquiryForm.moveInDate}
                      onChange={(e) => setInquiryForm(prev => ({ ...prev, moveInDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="lengthOfStay">Length of Stay</Label>
                    <Input
                      id="lengthOfStay"
                      placeholder="e.g., 6 months, 1 year"
                      value={inquiryForm.lengthOfStay}
                      onChange={(e) => setInquiryForm(prev => ({ ...prev, lengthOfStay: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      rows={3}
                      placeholder="Tell us about your requirements..."
                      value={inquiryForm.message}
                      onChange={(e) => setInquiryForm(prev => ({ ...prev, message: e.target.value }))}
                    />
                  </div>
                  <div className="flex justify-end space-x-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowInquiryForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submittingInquiry}>
                      {submittingInquiry ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        'Send Inquiry'
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyDetail;