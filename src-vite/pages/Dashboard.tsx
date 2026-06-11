import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { useToast } from '../components/ui/use-toast';
import { supabase } from '../integrations/supabase/client';
import {
  Home, MessageSquare, Calendar, Upload, Heart,
  FileText, User, Mail, Phone, MapPin, Loader2,
  CheckCircle, Clock, AlertCircle
} from 'lucide-react';
import PropertyCard from '../components/PropertyCard'; // Import PropertyCard
import { Tables } from '../integrations/supabase/types';
import { cn } from '../lib/utils';

interface Inquiry {
  id: string;
  status: string | null;
  created_at: string;
  message: string | null;
  property: {
    title: string;
    monthly_rent_vnd: number;
    city: string;
    area: string | null;
  };
}

type FavoriteProperty = Tables<'properties'> & {
  property_images: Tables<'property_images'>[];
  is_favorited?: boolean; // Ensure this type is consistent with PropertyCard
};

const Dashboard = () => {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(true);
  const searchParams = new URLSearchParams(window.location.search);
  const inquiryIdParam = searchParams.get('inquiryId');
  const [favoriteProperties, setFavoriteProperties] = useState<FavoriteProperty[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [profileData, setProfileData] = useState({
    fullName: profile?.full_name || '',
    phoneNumber: profile?.phone_number || '',
    avatarUrl: profile?.avatar_url || ''
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    } else if (user) {
      fetchInquiries();
      fetchFavoriteProperties();
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (profile) {
      setProfileData({
        fullName: profile.full_name || '',
        phoneNumber: profile.phone_number || '',
        avatarUrl: profile.avatar_url || ''
      });
    }
  }, [profile]);

  const fetchInquiries = async () => {
    try {
      const { data, error } = await supabase
        .from('inquiries')
        .select(`
          id,
          status,
          created_at,
          message,
          property:properties(
            title,
            monthly_rent_vnd,
            city,
            area
          )
        `)
        .eq('user_id', user?.id || '')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInquiries((data as any[]) || []);
    } catch (error: any) {
      console.error('Error fetching inquiries:', error.message);
      toast({
        title: "Error",
        description: `Failed to load your inquiries: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setInquiriesLoading(false);
    }
  };

  useEffect(() => {
    if (inquiryIdParam && inquiries.length > 0) {
      setTimeout(() => {
        const element = document.getElementById(`inquiry-${inquiryIdParam}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('ring-2', 'ring-primary', 'ring-offset-2');
        }
      }, 500);
    }
  }, [inquiryIdParam, inquiries]);

  const fetchFavoriteProperties = async () => {
    setFavoritesLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_favorites')
        .select(`
          property:properties(*, property_images(*))
        `)
        .eq('user_id', user?.id || '');

      if (error) throw error;

      // Flatten the structure and add is_favorited flag
      const favoritedProps: FavoriteProperty[] = (data || []).map((item: any) => ({
        ...(item.property as Tables<'properties'> & { property_images: Tables<'property_images'>[] }),
        is_favorited: true,
      }));
      setFavoriteProperties(favoritedProps);

    } catch (error: any) {
      console.error('Error fetching favorite properties:', error.message);
      toast({
        title: "Error",
        description: `Failed to load your favorite properties: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setFavoritesLoading(false);
    }
  };

  const updateProfile = async () => {
    try {
      const { error } = await (supabase.from('profiles') as any)
        .update({
          full_name: profileData.fullName,
          phone_number: profileData.phoneNumber,
          avatar_url: profileData.avatarUrl
        })
        .eq('id', user?.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    } catch (error: any) {
      console.error('Error updating profile:', error.message);
      toast({
        title: "Error",
        description: `Failed to update profile: ${error.message}`,
        variant: "destructive",
      });
    }
  };

  const getStatusIcon = (status: string | null) => {
    switch (status) {
      case 'new':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'contacted':
        return <Mail className="w-4 h-4 text-yellow-600" />;
      case 'viewed':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'interested':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'declined':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      case 'rented':
        return <Home className="w-4 h-4 text-purple-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800';
      case 'contacted': return 'bg-yellow-100 text-yellow-800';
      case 'viewed': return 'bg-green-100 text-green-800';
      case 'interested': return 'bg-green-100 text-green-800';
      case 'declined': return 'bg-red-100 text-red-800';
      case 'rented': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">My Dashboard</h1>
          <p className="text-muted-foreground">Manage your profile and track your property inquiries</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Section */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Profile
                </CardTitle>
                <CardDescription>
                  Update your personal information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={profileData.fullName}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProfileData(prev => ({ ...prev, fullName: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={user.email || ''}
                    disabled
                    className="bg-muted"
                  />
                </div>
                <div>
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    value={profileData.phoneNumber}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setProfileData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                  />
                </div>
                <Button onClick={updateProfile} className="w-full border border-[#C5A065]/50 hover:bg-[#C5A065]/20">
                  Update Profile
                </Button>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm">Total Inquiries</span>
                  </div>
                  <span className="font-semibold">{inquiries.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm">Responded</span>
                  </div>
                  <span className="font-semibold">
                    {inquiries.filter(i => ['contacted', 'viewed', 'interested'].includes(i.status)).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Home className="w-4 h-4 text-purple-600" />
                    <span className="text-sm">Rented</span>
                  </div>
                  <span className="font-semibold">
                    {inquiries.filter(i => i.status === 'rented').length}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-6">

            {/* My Favorites Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5" />
                  My Favorites
                </CardTitle>
                <CardDescription>
                  Properties you've saved for later
                </CardDescription>
              </CardHeader>
              <CardContent>
                {favoritesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : favoriteProperties.length === 0 ? (
                  <div className="text-center py-8">
                    <Heart className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No favorite properties yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Find your perfect home and add it to your favorites!
                    </p>
                    <Button onClick={() => navigate('/')} className="border border-[#C5A065]/50 hover:bg-[#C5A065]/20">
                      Browse Properties
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {favoriteProperties.map((property) => (
                      <PropertyCard key={property.id} property={property} source="dashboard-favorites" />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Inquiries Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  My Inquiries
                </CardTitle>
                <CardDescription>
                  Track the status of your property inquiries
                </CardDescription>
              </CardHeader>
              <CardContent>
                {inquiriesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : inquiries.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No inquiries yet</h3>
                    <p className="text-muted-foreground mb-4">
                      Start exploring properties to find your perfect home
                    </p>
                    <Button onClick={() => navigate('/')}>
                      Browse Properties
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {inquiries.map((inquiry) => (
                      <Card 
                        key={inquiry.id} 
                        id={`inquiry-${inquiry.id}`}
                        className={cn(
                          "border-l-4 border-l-primary transition-all",
                          inquiry.id === inquiryIdParam && "ring-2 ring-primary ring-offset-2 bg-primary/5"
                        )}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex-1">
                              <h4 className="font-semibold text-lg mb-1">
                                {inquiry.property.title}
                              </h4>
                              <div className="flex items-center text-sm text-muted-foreground mb-2">
                                <MapPin className="w-4 h-4 mr-1" />
                                {inquiry.property.area ? `${inquiry.property.area}, ` : ''}{inquiry.property.city}
                              </div>
                              <div className="flex items-center text-sm text-muted-foreground">
                                {inquiry.property.monthly_rent_vnd.toLocaleString('en-US')} VND/month
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {getStatusIcon(inquiry.status)}
                              <Badge className={getStatusColor(inquiry.status)}>
                                {inquiry.status}
                              </Badge>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Submitted:</span>
                              <p className="text-muted-foreground">
                                {new Date(inquiry.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>

                          {inquiry.message && (
                            <div className="mt-3 p-3 bg-muted rounded-lg">
                              <span className="font-medium text-sm">Your message:</span>
                              <p className="text-sm text-muted-foreground mt-1">{inquiry.message}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;