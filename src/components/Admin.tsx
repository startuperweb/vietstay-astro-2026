import React, { useState, useEffect } from 'react';
import { AppProvider } from '@/components/SharedProvider';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Building, MessageSquare, Users, Eye, Edit, Trash2, Loader2 } from 'lucide-react';
import PropertyForm from '@/components/admin/PropertyForm';
import InquiryManagement from '@/components/admin/InquiryManagement';
import UserManagement from '@/components/admin/UserManagement';
import AdminSEOSettings from '@/components/admin/AdminSEOSettings';
import AdminPaymentManagement from '@/components/admin/AdminPaymentManagement';
import { Checkbox } from "@/components/ui/checkbox";
import DashboardLayout from '@/components/layout/DashboardLayout';
import { cn } from '@/lib/utils';
import type { Tables } from '@/integrations/supabase/types';

type AdminProperty = Tables<'properties'> & {
  property_images: Tables<'property_images'>[];
};

interface Inquiry {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  message?: string | null;
  status: string;
  created_at: string;
  property: {
    id: string;
    title: string;
  };
}

const AdminContent = () => {
  const { isAdmin, loading, user, profile } = useAuth();
  const navigate = React.useCallback((path: string) => {
    window.location.href = path;
  }, []);
  const { toast } = useToast();
  
  // Read initial tab from URL
  const searchParams = new URLSearchParams(window.location.search);
  const initialTab = searchParams.get('tab') || 'properties';
  const inquiryIdParam = searchParams.get('inquiryId');
  const requestIdParam = searchParams.get('requestId');
  
  const [activeTab, setActiveTab] = useState(initialTab);
  const [showPropertyForm, setShowPropertyForm] = useState(false);
  const [editingProperty, setEditingProperty] = useState<AdminProperty | null>(null);
  const [properties, setProperties] = useState<AdminProperty[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[] | undefined>(undefined);
  const [dataLoading, setDataLoading] = useState(true);
  const [selectedProperties, setSelectedProperties] = useState<string[]>([]);
  const [stats, setStats] = useState({
    totalProperties: 0,
    availableProperties: 0,
    totalInquiries: 0,
    newInquiries: 0
  });

  useEffect(() => {
    // Only redirect if auth is finished loading, AND we definitively know the profile role is not admin
    // If user is null, they aren't logged in. If profile is loaded but role isn't admin, kick them out.
    if (!loading && !dataLoading) {
      if (user === null) {
        navigate('/');
      } else if (profile !== null && profile.role !== 'admin') {
        console.log('Admin check failed definitively, redirecting to /');
        toast({
          title: "Access Denied",
          description: "You do not have permission to view this page.",
          variant: "destructive"
        });
        navigate('/');
      }
    }
  }, [loading, dataLoading, user, profile, navigate, toast]);

  const fetchAllData = async () => {
    if (!isAdmin) {
      setDataLoading(false);
      return;
    }
    setDataLoading(true);
    try {
      await Promise.all([fetchProperties(), fetchInquiries(), fetchStats()]);
    } catch (error) {
      console.error('Error fetching initial data:', error);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [isAdmin]);

  const fetchProperties = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*, property_images(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setProperties(data as AdminProperty[] || []);
    } catch (error) {
      console.error('Error fetching properties:', error);
      toast({ title: "Error fetching properties", variant: "destructive" });
    }
  };

  const fetchInquiries = async () => {
    try {
      const { data, error } = await supabase
        .from('inquiries')
        .select('*, property:properties(id, title, url_slug)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setInquiries(data as Inquiry[] || []);
    } catch (error) {
      console.error('Error fetching inquiries:', error);
      toast({ title: "Error fetching inquiries", variant: "destructive" });
    }
  };

  const fetchStats = async () => {
    try {
      const { data: propertiesData, count: totalProperties } = await supabase.from('properties').select('status', { count: 'exact' });
      const { count: totalInquiries } = await supabase.from('inquiries').select('id', { count: 'exact' });
      const { count: newInquiries } = await supabase.from('inquiries').select('id', { count: 'exact' }).eq('status', 'new');

      const availableProperties = propertiesData?.filter(p => p.status === 'available' || p.status === 'available_from' || p.status === 'reserved').length || 0;
      setStats({ totalProperties: totalProperties ?? 0, availableProperties, totalInquiries: totalInquiries ?? 0, newInquiries: newInquiries ?? 0 });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleInquiryUpdate = async () => {
    // This is a non-disruptive refresh
    try {
      await Promise.all([fetchInquiries(), fetchProperties(), fetchStats()]);
    } catch (error) {
      console.error('Error refreshing data after inquiry update:', error);
    }
  };

  const handleDeleteSelectedProperties = async () => {
    if (selectedProperties.length === 0) return;
    if (!confirm(`Are you sure you want to delete ${selectedProperties.length} properties? This action cannot be undone.`)) return;
    try {
      const { error } = await supabase.functions.invoke('bulk-delete-properties', {
        body: { propertyIds: selectedProperties }
      });
      if (error) throw error;
      toast({ title: "Properties deleted successfully" });
      setSelectedProperties([]);
      fetchAllData();
    } catch (error) {
      toast({ title: "Failed to delete properties", variant: "destructive" });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800';
      case 'available_from': return 'bg-blue-100 text-blue-800';
      case 'reserved': return 'bg-orange-100 text-orange-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'rented': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const togglePropertySelection = (id: string) => {
    setSelectedProperties(prev =>
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
  };

  // Consider it still loading if we have a user but haven't fetched their profile yet
  const isProfilePending = user !== null && profile === null;

  if (loading || dataLoading || isProfilePending) return null; // Handled by DashboardLayout
  if (!isAdmin) return null;

  const AdminStatCard = ({ title, value, icon: IconName, colorClass }: any) => (
    <Card className="border-none bg-card editorial-shadow overflow-hidden group">
      <CardContent className="flex items-center p-6">
        <div className={cn("p-3 rounded-md bg-secondary transition-colors group-hover:bg-primary/10", colorClass)}>
          <span className="material-symbols-outlined text-primary text-2xl">{IconName}</span>
        </div>
        <div className="ml-4">
          <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">{title}</p>
          <p className="text-2xl font-headline mt-1">{value}</p>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <DashboardLayout activeTab="admin" title="Admin Console">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        <AdminStatCard title="Total Properties" value={stats.totalProperties} icon="domain" />
        <AdminStatCard title="Available" value={stats.availableProperties} icon="event_available" />
        <AdminStatCard title="Total Inquiries" value={stats.totalInquiries} icon="chat_bubble_outline" />
        <AdminStatCard title="New Inquiries" value={stats.newInquiries} icon="notifications_active" />
      </div>

      <Tabs defaultValue="properties" onValueChange={setActiveTab} className="space-y-8">
        <TabsList className="flex gap-8 bg-transparent border-b border-border/10 w-full justify-start h-auto p-0 rounded-none">
          <TabsTrigger 
            value="properties" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
          >
            Properties
          </TabsTrigger>
          <TabsTrigger 
            value="inquiries" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
          >
            Inquiries
          </TabsTrigger>
          <TabsTrigger 
            value="users" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
          >
            Users
          </TabsTrigger>
          <TabsTrigger 
            value="payments" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
          >
            Payments
          </TabsTrigger>
          <TabsTrigger 
            value="seo-settings" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
          >
            SEO Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="properties" className="space-y-8 mt-0 border-none outline-none">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-headline text-2xl">Property Management</h2>
            <div className="flex gap-4">
              {selectedProperties.length > 0 && (
                <button 
                  onClick={handleDeleteSelectedProperties}
                  className="text-[10px] font-label uppercase tracking-widest bg-destructive text-destructive-foreground px-6 py-2.5 hover:opacity-90 transition-opacity flex items-center gap-2"
                >
                  <Trash2 className="h-3 w-3" /> Delete ({selectedProperties.length})
                </button>
              )}
              <button 
                onClick={() => { setEditingProperty(null); setShowPropertyForm(true); }}
                className="text-[10px] font-label uppercase tracking-widest bg-primary text-primary-foreground px-6 py-2.5 hover:opacity-90 transition-opacity flex items-center gap-2"
              >
                <Plus className="h-3 w-3" /> Add Property
              </button>
            </div>
          </div>

          <div className="grid gap-6">
            {properties.map((property) => (
              <div 
                key={property.id}
                className="group relative overflow-hidden bg-card p-6 editorial-shadow transition-all duration-300 hover:bg-secondary/40 border-l-2 border-primary/20 hover:border-primary"
              >
                <div className="flex items-center">
                  <Checkbox
                    id={`select-${property.id}`}
                    checked={selectedProperties.includes(property.id)}
                    onCheckedChange={() => togglePropertySelection(property.id)}
                    className="mr-6 border-border/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-headline text-lg">{property.title}</h3>
                      {property.is_featured && (
                        <span className="text-[10px] font-label uppercase tracking-widest px-2 py-0.5 border border-primary/50 text-primary">Featured</span>
                      )}
                    </div>
                    <p className="text-[10px] font-label uppercase tracking-[0.1em] text-muted-foreground/60 mb-3">
                      {property.area ? `${property.area}, ` : ''}{property.city}
                    </p>
                    <div className="flex items-center gap-6 text-[10px] font-label uppercase tracking-widest">
                      <span className="font-bold text-primary">
                        {(property.monthly_rent_vnd ?? 0).toLocaleString('vi-VN')} VND/month
                      </span>
                      <span className="text-muted-foreground/60">
                        {property.bedrooms} Bed, {property.bathrooms} Bath
                      </span>
                      <Badge className={cn("rounded-none border-none text-[8px] tracking-widest px-3", getStatusColor(property.status ?? ''))}>
                        {property.status}
                        {property.status === 'rented' && (property as any).rented_until && ` (Until ${new Date((property as any).rented_until).toLocaleDateString()})`}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => window.open(`/property/${property.url_slug || property.id}?from=admin`, '_blank')}
                      className="p-2 text-muted-foreground/40 hover:text-primary transition-colors"
                    >
                      <span className="material-symbols-outlined">visibility</span>
                    </button>
                    <button 
                      onClick={() => { setEditingProperty(property); setShowPropertyForm(true); }}
                      className="p-2 text-muted-foreground/40 hover:text-primary transition-colors"
                    >
                      <span className="material-symbols-outlined">edit</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="inquiries" className="mt-0 border-none outline-none">
          <InquiryManagement inquiries={inquiries} onUpdate={handleInquiryUpdate} inquiryId={inquiryIdParam} />
        </TabsContent>

        <TabsContent value="users" className="mt-0 border-none outline-none">
          <UserManagement />
        </TabsContent>

        <TabsContent value="payments" className="mt-0 border-none outline-none">
          <AdminPaymentManagement requestId={requestIdParam} />
        </TabsContent>

        <TabsContent value="seo-settings" className="mt-0 border-none outline-none">
          <AdminSEOSettings />
        </TabsContent>
      </Tabs>

      {showPropertyForm && (
        <PropertyForm
          property={editingProperty}
          onClose={() => { setShowPropertyForm(false); setEditingProperty(null); }}
          onSuccess={() => { setShowPropertyForm(false); setEditingProperty(null); fetchAllData(); }}
        />
      )}
    </DashboardLayout>
  );
};

export default function Admin() {
  return (
    <AppProvider>
      <AdminContent />
    </AppProvider>
  );
}