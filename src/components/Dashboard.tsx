import React, { useState, useEffect } from 'react';
import { AppProvider } from '@/components/SharedProvider';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Home, MessageSquare, Calendar, Upload, Heart, FileText, User, Mail, Phone, MapPin, Loader2, CheckCircle, Clock, AlertCircle, CreditCard, LayoutGrid, List } from 'lucide-react';
import PropertyCard, { type Property } from '@/components/PropertyCard';
import { useStore } from '@nanostores/react';
import { $favoriteIds, toggleFavorite as toggleFavoriteAction } from '@/store/favoritesStore';
import { cn } from '@/lib/utils';
import DashboardLayout from '@/components/layout/DashboardLayout';
import type { Tables } from '@/integrations/supabase/types';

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

type FavoriteProperty = Property;

const DashboardContent = () => {
  const { user, profile, loading, refreshProfile } = useAuth();
  const navigate = React.useCallback((path: string) => {
    window.location.href = path;
  }, []);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(true);
  const [favoriteProperties, setFavoriteProperties] = useState<FavoriteProperty[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [profileData, setProfileData] = useState({
    fullName: profile?.full_name || '',
    phoneNumber: profile?.phone_number || '',
    avatarUrl: profile?.avatar_url || '',
    preferredLanguage: profile?.preferred_language || 'English'
  });

  const [showAllInquiries, setShowAllInquiries] = useState(false);
  const [expandedInquiries, setExpandedInquiries] = useState<Record<string, boolean>>({});
  const [showAllFavorites, setShowAllFavorites] = useState(false);

  const toggleInquiryExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedInquiries(prev => ({ ...prev, [id]: !prev[id] }));
  };
  const [favoritesView, setFavoritesView] = useState<'card' | 'list'>('card');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  
  const favoriteIdsStore = useStore($favoriteIds);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFavoriteToggle = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoriteAction(id);
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      setProfileData(prev => ({ ...prev, avatarUrl: publicUrl }));
      
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', user.id);

      if (updateError) throw updateError;
      
      // Refresh the global auth state to sync the new avatar
      await refreshProfile();

      toast.success("Success", {
        description: "Profile picture updated successfully",
      });
    } catch (error: any) {
      toast.error("Upload Error", {
        description: error.message || "Failed to upload image",
      });
    }
  };

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    } else if (user) {
      fetchInquiries();
      fetchFavoriteProperties();
    }
  }, [user, loading, favoriteIdsStore.size, navigate]);

  useEffect(() => {
    if (profile) {
      setProfileData({
        fullName: profile.full_name || '',
        phoneNumber: profile.phone_number || '',
        avatarUrl: profile.avatar_url || '',
        preferredLanguage: profile.preferred_language || 'English'
      });
    }
  }, [profile]);

  const fetchInquiries = async () => {
    if (!user) {
      setInquiriesLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('inquiries')
        .select(`
          id,
          status,
          created_at,
          message,
          property:properties(
            id,
            title,
            monthly_rent_vnd,
            city,
            area,
            ward
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInquiries(data || []);
    } catch (error: any) {
      console.error('Error fetching inquiries:', error.message);
      toast.error("Error", {
        description: `Failed to load your inquiries: ${error.message}`,
      });
    } finally {
      setInquiriesLoading(false);
    }
  };

  const fetchFavoriteProperties = async () => {
    if (!user) {
      setFavoritesLoading(false);
      return;
    }
    setFavoritesLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_favorites')
        .select(`
          property:properties(*, property_images(*))
        `)
        .eq('user_id', user.id);

      if (error) throw error;

      // Flatten the structure and add is_favorited flag, filtering out null properties
      const favoritedProps: FavoriteProperty[] = (data || [])
        .filter(item => item.property != null)
        .map(item => ({
          ...(item.property as Tables<'properties'> & { property_images: Tables<'property_images'>[] }),
          is_favorited: true,
        }));
      setFavoriteProperties(favoritedProps);

    } catch (error: any) {
      console.error('Error fetching favorite properties:', error.message);
      toast.error("Error", {
        description: `Failed to load your favorite properties: ${error.message}`,
      });
    } finally {
      setFavoritesLoading(false);
    }
  };

  const updateProfile = async () => {
    setIsUpdatingProfile(true);
    try {
      const { error } = await (supabase.from('profiles') as any)
        .update({
          full_name: profileData.fullName,
          phone_number: profileData.phoneNumber,
          avatar_url: profileData.avatarUrl,
          preferred_language: profileData.preferredLanguage
        })
        .eq('user_id', user?.id);

      if (error) throw error;
      
      await refreshProfile();

      toast.success("Success", {
        description: "Profile updated successfully",
      });
    } catch (error: any) {
      console.error('Error updating profile:', error.message);
      toast.error("Error", {
        description: `Failed to update profile: ${error.message}`,
      });
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const getStatusIcon = (status: string | null) => {
    if (!status) return <Clock className="w-4 h-4 text-gray-600" />;
    switch (status) {
      case 'new':
        return <Clock className="w-4 h-4 text-blue-600" />;
      case 'contacted':
        return <Mail className="w-4 h-4 text-yellow-600" />;
      case 'viewed':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'interested':
        return <CheckCircle className="w-4 h-4 text-emerald-600" />;
      case 'declined':
        return <AlertCircle className="w-4 h-4 text-red-600" />;
      case 'rented':
        return <Home className="w-4 h-4 text-purple-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string | null) => {
    if (!status) return 'bg-gray-100 text-gray-800';
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800';
      case 'contacted': return 'bg-yellow-100 text-yellow-800';
      case 'viewed': return 'bg-green-100 text-green-800';
      case 'interested': return 'bg-emerald-100 text-emerald-800 font-bold';
      case 'declined': return 'bg-red-100 text-red-800';
      case 'rented': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getInquiryDetails = (inquiry: any) => {
    const message = inquiry.message;
    const status = inquiry.status || 'new';
    
    if (!message) return { type: 'General Inquiry', date: null, time: null, duration: null, displayStatus: 'Pending', isConfirmed: false };
    
    const isViewing = message.includes('VIEWING REQUEST');
    const isBooking = message.includes('BOOKING REQUEST');
    
    let date = null;
    let time = null;
    let duration = null;
    let displayStatus = 'Not Confirmed';
    let isConfirmed = false;
    
    if (isViewing) {
      const dateMatch = message.match(/Preferred Date:\s*([^,.\n]+)/i);
      const timeMatch = message.match(/Preferred Time:\s*([^,.\n]+)/i);
      date = dateMatch ? dateMatch[1].trim() : null;
      time = timeMatch ? timeMatch[1].trim() : null;
      
      if (status === 'rented' || status === 'viewed') {
        displayStatus = 'Confirmed';
        isConfirmed = true;
      } else if (status === 'declined') {
        displayStatus = 'Declined';
      } else {
        displayStatus = 'Not Confirmed';
      }

      return { type: 'Viewing', date, time, duration: null, isViewing: true, displayStatus, isConfirmed };
    }
    
    if (isBooking) {
      const dateMatch = message.match(/Start Date:\s*([^,.\n]+)/i);
      const durationMatch = message.match(/Duration:\s*([^,.\n]+)/i);
      date = dateMatch ? dateMatch[1].trim() : null;
      duration = durationMatch ? durationMatch[1].trim() : null;
      
      if (status === 'rented') {
        displayStatus = 'Confirmed';
        isConfirmed = true;
      } else if (status === 'declined') {
        displayStatus = 'Declined';
      } else {
        displayStatus = 'Needs Payment';
      }

      return { type: 'Booking', date, time: 'Check-in', duration, isBooking: true, displayStatus, isConfirmed };
    }
    
    return { type: 'General Inquiry', date: null, time: null, duration: null, displayStatus: 'Received', isConfirmed: false };
  };

  const formatAddress = (prop: any) => {
    if (!prop) return 'Address Unknown';
    const parts = [];
    if (prop.ward) parts.push(prop.ward);
    if (prop.area) parts.push(prop.area);
    if (prop.city) parts.push(prop.city);
    return parts.join(', ');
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

  if (loading) return null; // Handled by DashboardLayout
  if (!user) return null;

  const ActivityCard = ({ type, title, description, icon: IconName, buttonText, onButtonClick, hasBorder = false }: any) => (
    <div className={cn(
      "group relative overflow-hidden bg-card p-8 editorial-shadow transition-all duration-500 hover:bg-secondary/40",
      hasBorder && "border-l-4 border-primary"
    )}>
      <div className="flex justify-between items-start mb-12">
        <div>
          <span className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">{type}</span>
          <h4 className="font-headline text-xl mt-2">{title}</h4>
        </div>
        <span className="material-symbols-outlined text-primary text-3xl opacity-40 group-hover:opacity-100 transition-opacity">
          {IconName}
        </span>
      </div>
      <p className="text-muted-foreground text-sm leading-relaxed mb-8 max-w-xs">{description}</p>
      <button 
        onClick={onButtonClick}
        className="text-[10px] font-label uppercase tracking-widest border border-border/30 px-6 py-2.5 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300"
      >
        {buttonText}
      </button>
    </div>
  );

  return (
    <DashboardLayout activeTab="dashboard" title="Account Settings">
      <div className="grid grid-cols-12 gap-10">
        {/* Left Column: Profile, Payments, Stats */}
        <div className="col-span-12 lg:col-span-4 space-y-12">
          {/* Profile Section */}
          <section id="profile">
            <h3 className="font-headline text-2xl text-concierge-heading mb-8">My Profile</h3>
            <div className="bg-card p-8 editorial-shadow rounded-sm border border-border/15 relative overflow-hidden">
              <div className="flex flex-col items-center text-center mb-10">
              <div 
                className="w-24 h-24 rounded-full overflow-hidden mb-6 border-2 border-primary/30 p-1 bg-background relative group cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <img 
                  src={profile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id}`} 
                  className="w-full h-full object-cover rounded-full group-hover:opacity-40 transition-opacity"
                  alt="Avatar"
                />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-primary text-2xl font-bold">photo_camera</span>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                />
              </div>
              <h2 className="font-headline text-2xl text-concierge-heading font-bold">{profile?.full_name || user?.email?.split('@')[0]}</h2>
              <p className="text-[10px] font-label text-concierge-nav uppercase tracking-[0.2rem] mt-2 font-bold">Vietnam Portfolio</p>
            </div>
            
            <div className="space-y-8">
              <div>
                <label className="block text-[9px] font-label uppercase tracking-[0.2rem] text-concierge-label font-extrabold mb-1.5">E-mail</label>
                <p className="text-concierge-heading text-sm font-label border-b border-border/20 pb-3 px-3 truncate font-medium bg-secondary/5">{user?.email}</p>
              </div>
              <div>
                <label className="block text-[9px] font-label uppercase tracking-[0.2rem] text-concierge-label font-extrabold mb-1.5">Phone number</label>
                <Input 
                  value={profileData.phoneNumber}
                  onChange={(e) => setProfileData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                  className="bg-transparent border-0 border-b border-border/30 rounded-none px-3 h-12 text-sm font-label focus-visible:ring-0 focus-visible:border-primary transition-colors text-concierge-heading font-bold"
                  placeholder="+84 XX XXX XXX"
                />
              </div>
              <div>
                <label className="block text-[9px] font-label uppercase tracking-[0.2rem] text-concierge-label font-extrabold mb-1.5">Preferred Language</label>
                <div className="border-b border-border/30">
                  <Select 
                    value={profileData.preferredLanguage}
                    onValueChange={(value) => setProfileData(prev => ({ ...prev, preferredLanguage: value }))}
                  >
                    <SelectTrigger className="bg-transparent border-0 px-3 h-12 text-sm font-label shadow-none focus:ring-0 focus:border-primary text-concierge-heading font-bold">
                      <SelectValue placeholder="Language" />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-primary/20 max-h-60 overflow-y-auto">
                      <SelectItem value="Vietnamese">Vietnamese</SelectItem>
                      <SelectItem value="English">English</SelectItem>
                      <SelectItem value="Japanese">Japanese</SelectItem>
                      <SelectItem value="Chinese">Chinese</SelectItem>
                      <SelectItem value="Russian">Russian</SelectItem>
                      <SelectItem value="Korean">Korean</SelectItem>
                      <SelectItem value="French">French</SelectItem>
                      <SelectItem value="German">German</SelectItem>
                      <SelectItem value="Spanish">Spanish</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            
            <button 
              onClick={updateProfile}
              disabled={isUpdatingProfile}
              className="w-full mt-8 text-[10px] font-label uppercase tracking-[0.2rem] bg-primary text-primary-foreground py-4 hover:bg-primary/90 transition-all font-bold shadow-lg flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isUpdatingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Updating Profile...
                </>
              ) : (
                "Update Profile"
              )}
            </button>
          </div>

          </section>

          {/* Payments Section */}
          <section id="payments-info">
            <h3 className="font-headline text-2xl text-concierge-heading mb-8">Payments</h3>
            <div className="bg-card p-8 editorial-shadow rounded-sm border border-border/15 relative overflow-hidden group hover:border-primary/30 transition-all">
              <div className="absolute top-0 right-0 p-6 opacity-30 group-hover:opacity-50 transition-opacity">
                <span className="material-symbols-outlined text-4xl text-primary">account_balance_wallet</span>
              </div>
              <p className="font-body text-concierge-nav text-sm mb-8 leading-relaxed font-medium">
                Securely manage your booking transactions, track residence deposits, and view monthly rental statements via our encrypted portal.
              </p>
              <button 
                onClick={() => navigate('/payments')}
                className="w-full bg-primary text-primary-foreground py-4 font-label text-[10px] uppercase tracking-[0.2rem] hover:scale-[1.02] transition-transform font-extrabold"
              >
                My Payments
              </button>
            </div>
          </section>

          {/* Quick Stats Section */}
          <section id="overview">
            <h3 className="font-headline text-2xl text-concierge-heading mb-8">Account Overview</h3>
            <div className="grid grid-cols-3 gap-6">
            {[
              { label: 'Total', value: favoriteProperties.length, icon: 'analytics' },
              { label: 'Active', value: inquiries.length, icon: 'pending_actions' },
              { label: 'Settled', value: '0', icon: 'verified' }
            ].map((stat, i) => (
              <div key={i} className="bg-card border border-border/20 p-6 rounded-sm text-center editorial-shadow group hover:border-primary/40 transition-all shadow-md">
                <span className="material-symbols-outlined text-primary text-xl mb-3 block group-hover:scale-110 transition-transform font-bold">{stat.icon}</span>
                <p className="text-3xl font-headline text-concierge-heading font-extrabold mb-1">{stat.value}</p>
                <p className="text-[9px] font-label uppercase tracking-[0.2rem] text-concierge-metadata font-extrabold">{stat.label}</p>
              </div>
            ))}
            </div>
          </section>
        </div>

        {/* Right Column: Favorites, Inquiries */}
        <div className="col-span-12 lg:col-span-8 space-y-16">
          {/* My Favorites Section */}
          <section id="favorites">
            <div className="flex justify-between items-end mb-8">
              <h3 className="font-headline text-2xl text-concierge-heading">My Favorites</h3>
              <button 
                onClick={() => setShowAllFavorites(!showAllFavorites)}
                className="text-primary font-label text-[10px] uppercase tracking-widest flex items-center gap-2 hover:translate-x-1 transition-transform font-bold"
              >
                {showAllFavorites ? 'Show Less' : `View All (${favoriteProperties.length})`} <span className="material-symbols-outlined text-sm font-bold">{showAllFavorites ? 'expand_less' : 'arrow_forward'}</span>
              </button>
            </div>
            
            {favoritesLoading ? (
              <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary" /></div>
            ) : favoriteProperties.length === 0 ? (
              <div className="text-center py-20 bg-secondary/10 editorial-shadow p-8 italic text-foreground/60 text-sm">
                Curate your collection of preferred estates.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                {(showAllFavorites ? favoriteProperties : favoriteProperties.slice(0, 2)).map((property) => (
                  <div 
                    key={property.id} 
                    className="bg-card border border-border/15 rounded-sm p-4 editorial-shadow group cursor-pointer hover:border-primary/40 transition-all shadow-lg"
                    onClick={() => window.open(`/property/${property.id}?from=dashboard`, '_blank')}
                  >
                    <div className="relative h-60 overflow-hidden rounded-sm mb-6 shadow-2xl">
                      <img 
                        src={property.property_images?.[0]?.image_url || 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80'} 
                        className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 grayscale group-hover:grayscale-0"
                        alt={property.title}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-4 right-4 z-10 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full text-white border border-white/10 shadow-lg transition-all duration-300 hover:scale-110"
                        onClick={(e) => handleFavoriteToggle(property.id, e)}
                      >
                        <Heart className={cn("w-5 h-5 transition-all duration-300", favoriteIdsStore.has(property.id) ? "fill-red-500 text-red-500 scale-110" : "text-white/90")} />
                      </Button>
                    </div>
                    <div className="px-2">
                      <h4 className="font-headline text-xl mb-1 group-hover:text-primary transition-colors truncate text-concierge-heading leading-tight">{property.title}</h4>
                      <div className="flex items-center gap-1.5 opacity-80 mb-4">
                        <span className="material-symbols-outlined text-[12px] text-primary">location_on</span>
                        <p className="text-[10px] font-label uppercase tracking-widest text-concierge-nav font-bold truncate">{formatAddress(property)}</p>
                      </div>
                      <div className="flex justify-between items-center py-4 border-t border-border/10">
                        <div>
                          <p className="text-[8px] font-label uppercase tracking-widest text-concierge-metadata font-black mb-1">Monthly Rent</p>
                          <p className="text-primary font-bold text-lg">₫{property.monthly_rent_vnd.toLocaleString()}</p>
                        </div>
                        <span className="material-symbols-outlined text-primary group-hover:translate-x-1 transition-transform font-bold">open_in_new</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* My Inquiries Section */}
          <section id="inquiries">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h3 className="font-headline text-2xl text-concierge-heading">My Trips & Requests</h3>
                <p className="text-muted-foreground text-sm mt-1">Manage your bookings, viewings, and payments.</p>
              </div>
            </div>
            
            {inquiriesLoading ? (
              <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary" /></div>
            ) : inquiries.length === 0 ? (
              <div className="text-center py-20 bg-secondary/10 editorial-shadow p-8 italic text-foreground/60 text-sm">
                Professional requests for residency will appear here.
              </div>
            ) : (
              <Tabs defaultValue="action_required" className="w-full">
                <TabsList className="bg-transparent border-b border-border/10 w-full justify-start rounded-none p-0 h-auto mb-8 gap-10 overflow-x-auto pt-4 overflow-y-visible">
                  <TabsTrigger 
                    value="action_required" 
                    className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
                  >
                    Action Required
                    {inquiries.filter(i => i.status === 'contacted').length > 0 && (
                      <span className="absolute -top-1 -right-2 bg-red-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full z-10 shadow-sm border border-background">
                        {inquiries.filter(i => i.status === 'contacted').length}
                      </span>
                    )}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="pending" 
                    className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
                  >
                    Pending Review
                    {inquiries.filter(i => i.status === 'new').length > 0 && (
                      <span className="absolute -top-1 -right-2 bg-blue-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full z-10 shadow-sm border border-background">
                        {inquiries.filter(i => i.status === 'new').length}
                      </span>
                    )}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="confirmed" 
                    className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
                  >
                    Confirmed & Active
                  </TabsTrigger>
                  <TabsTrigger 
                    value="history" 
                    className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
                  >
                    History
                  </TabsTrigger>
                </TabsList>

                {['action_required', 'pending', 'confirmed', 'history'].map((tabValue) => {
                  const filteredInquiries = inquiries.filter(i => {
                    if (tabValue === 'action_required') return i.status === 'contacted';
                    if (tabValue === 'pending') return i.status === 'new';
                    if (tabValue === 'confirmed') return i.status === 'rented' || i.status === 'interested';
                    return i.status === 'declined' || i.status === 'viewed'; // history
                  });

                  return (
                    <TabsContent key={tabValue} value={tabValue} className="mt-0 border-none outline-none">
                      <div className="space-y-8">
                        {filteredInquiries.length === 0 ? (
                          <div className="text-center py-20 bg-card editorial-shadow border border-dashed border-border/20 rounded-md">
                            <span className="material-symbols-outlined text-muted-foreground/20 text-6xl mb-4">inventory_2</span>
                            <h3 className="font-headline text-xl mb-2">No items here</h3>
                            <p className="text-muted-foreground text-sm">
                              {tabValue === 'action_required' && "You're all caught up! No actions needed."}
                              {tabValue === 'pending' && "You have no requests awaiting agency review."}
                              {tabValue === 'confirmed' && "Your confirmed properties will appear here."}
                              {tabValue === 'history' && "Your past viewings and trips will be saved here."}
                            </p>
                          </div>
                        ) : (
                          filteredInquiries.map((inquiry) => {
                            const details = getInquiryDetails(inquiry);
                            const isExpanded = expandedInquiries[inquiry.id];
                            return (
                              <div 
                                key={inquiry.id} 
                                className={cn(
                                  "bg-card border border-border/15 rounded-sm flex flex-col hover:bg-secondary/5 transition-all editorial-shadow group cursor-pointer shadow-md overflow-hidden"
                                )}
                                onClick={() => inquiry.property && window.open(`/property/${(inquiry.property as any).id || (inquiry as any).property_id}?from=dashboard`, '_blank')}
                              >
                                {/* Section Header Bar */}
                                <div className={cn(
                                  "w-full py-2 px-8 text-[10px] font-label uppercase tracking-[0.3rem] font-black flex items-center justify-between border-b border-border/10",
                                  details.isViewing ? "bg-blue-600/10 text-blue-500" : "bg-primary/10 text-primary"
                                )}>
                                  <div className="flex items-center gap-3">
                                    <span className="material-symbols-outlined text-sm">
                                      {details.isViewing ? 'visibility' : 'calendar_today'}
                                    </span>
                                    {details.type}
                                  </div>
                                  <div className="flex items-center gap-2 opacity-60">
                                    <span className="material-symbols-outlined text-[10px]">fingerprint</span>
                                    REF: {inquiry.id.split('-')[0].toUpperCase()}
                                  </div>
                                </div>

                                <div className="p-8 flex flex-col md:flex-row gap-8">
                                  <div className="w-full md:w-56 shrink-0 space-y-4">
                                    <div className="h-40 rounded-sm overflow-hidden shadow-lg relative bg-secondary">
                                      <img 
                                        src={`https://source.unsplash.com/400x300/?interior,apartment&sig=${inquiry.id}`}
                                        className="w-full h-full object-cover grayscale transition-all duration-700 group-hover:grayscale-0"
                                        alt="Property" 
                                        onError={(e) => {
                                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80';
                                        }}
                                      />
                                    </div>
                                    {(details.date || details.time) && (
                                      <div className="bg-secondary/20 p-4 border-l-2 border-primary/40">
                                        <p className="text-[9px] font-label uppercase tracking-widest text-concierge-metadata font-bold mb-1">Schedule Info</p>
                                        <p className="text-sm font-label text-concierge-heading font-black leading-tight">
                                          {details.date}
                                          {details.time && <span className="block text-[11px] text-primary/80 mt-1 uppercase tracking-wider">{details.time}</span>}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex-1 space-y-6">
                                    <div className="flex justify-between items-start">
                                      <div className="max-w-[70%]">
                                        <h4 className="font-headline text-xl mb-2 group-hover:text-primary transition-colors text-concierge-heading leading-tight">{inquiry.property?.title || 'Property Unavailable'}</h4>
                                        <div className="flex items-center gap-2 opacity-80 mb-3">
                                          <span className="material-symbols-outlined text-sm text-primary">location_on</span>
                                          <p className="text-[10px] font-label uppercase tracking-widest text-concierge-nav font-bold">{formatAddress(inquiry.property)}</p>
                                        </div>
                                      </div>
                                      <Badge className={cn("rounded-none border-none text-[8px] tracking-widest px-4 py-1.5 uppercase font-bold", getStatusColor(inquiry.status))}>
                                        {inquiry.status === 'interested' ? 'Booked' : (inquiry.status || 'Received')}
                                      </Badge>
                                    </div>
                                    
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-6 border-y border-border/10">
                                      <div className="col-span-1">
                                        <p className="text-[8px] font-label uppercase tracking-widest text-concierge-metadata font-black mb-1">Monthly Rent</p>
                                        <p className="text-sm font-label font-bold text-primary">
                                          {inquiry.property ? `₫${inquiry.property.monthly_rent_vnd.toLocaleString()}` : 'N/A'}
                                        </p>
                                      </div>
                                      <div className="col-span-1 border-l border-border/10 pl-4">
                                        <p className="text-[8px] font-label uppercase tracking-widest text-concierge-metadata font-black mb-1">Available From</p>
                                        <p className="text-sm font-label text-concierge-heading font-bold">
                                          {details.date || 'TBD'}
                                        </p>
                                      </div>
                                      <div className="col-span-1 border-l border-border/10 pl-4">
                                        <p className="text-[8px] font-label uppercase tracking-widest text-concierge-metadata font-black mb-1">Admin Status</p>
                                        <p className={cn(
                                          "text-[10px] font-label font-black uppercase tracking-widest",
                                          tabValue === 'pending' ? "text-blue-500" :
                                          tabValue === 'action_required' ? "text-red-600" :
                                          tabValue === 'confirmed' ? "text-green-600" :
                                          "text-gray-500"
                                        )}>
                                          {tabValue === 'pending' ? 'Awaiting Review' : 
                                           tabValue === 'action_required' ? 'Payment Required' : 
                                           tabValue === 'confirmed' ? 'Verified' : 'Closed'}
                                        </p>
                                      </div>
                                      <div className="col-span-1 border-l border-border/10 pl-4">
                                        <p className="text-[8px] font-label uppercase tracking-widest text-concierge-metadata font-black mb-1">Submitted</p>
                                        <p className="text-[11px] font-label text-concierge-nav opacity-70">
                                          {new Date(inquiry.created_at).toLocaleDateString()}
                                        </p>
                                      </div>
                                    </div>

                                    {/* Action Buttons if Action Required */}
                                    {tabValue === 'action_required' && (
                                      <div className="pt-4 flex gap-4">
                                        <Button 
                                          onClick={(e) => { e.stopPropagation(); navigate('/payments'); }}
                                          className="flex-1 bg-red-600 hover:bg-red-700 text-white font-label font-black uppercase text-[10px] tracking-widest h-12 shadow-xl"
                                        >
                                          Upload Payment Receipt
                                        </Button>
                                        <Button 
                                          variant="outline"
                                          onClick={(e) => { e.stopPropagation(); window.open('https://wa.me/1234567890', '_blank'); }}
                                          className="flex-none font-label font-black uppercase text-[10px] tracking-widest h-12"
                                        >
                                          Contact Support
                                        </Button>
                                      </div>
                                    )}

                                    {/* Contact Agency Button for Confirmed */}
                                    {tabValue === 'confirmed' && (
                                       <div className="pt-4 flex gap-4">
                                          <Button 
                                            variant="outline"
                                            onClick={(e) => { e.stopPropagation(); window.open('https://wa.me/1234567890', '_blank'); }}
                                            className="w-full bg-green-50/50 hover:bg-green-100 border-green-200 text-green-800 font-label font-black uppercase text-[10px] tracking-widest h-12"
                                          >
                                            <span className="material-symbols-outlined text-[14px] mr-2">chat</span> Need Help? Contact Support
                                          </Button>
                                       </div>
                                    )}

                                    {inquiry.message && (
                                      <div className="space-y-3 pt-6">
                                        <button 
                                          onClick={(e) => toggleInquiryExpand(inquiry.id, e)}
                                          className="flex items-center gap-2 text-primary font-label text-[8px] uppercase tracking-widest font-black hover:opacity-70 transition-opacity"
                                        >
                                          {isExpanded ? 'Hide Request Message' : 'View Request Message'} 
                                          <span className={cn("material-symbols-outlined text-[14px] transition-transform", isExpanded && "rotate-180")}>expand_more</span>
                                        </button>
                                        
                                        {isExpanded && (
                                          <div className="bg-background/50 p-6 border-l-2 border-primary/20 italic text-xs text-foreground/70 leading-relaxed animate-in fade-in slide-in-from-top-2 duration-300">
                                            "{inquiry.message.replace('[BOOKING REQUEST]', '').replace('[VIEWING REQUEST]', '').trim()}"
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </TabsContent>
                  );
                })}
              </Tabs>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default function Dashboard() {
  return (
    <AppProvider>
      <DashboardContent />
    </AppProvider>
  );
}