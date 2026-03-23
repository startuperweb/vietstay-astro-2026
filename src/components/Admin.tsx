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
import { Checkbox } from "@/components/ui/checkbox";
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
  const [activeTab, setActiveTab] = useState('properties');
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

      const availableProperties = propertiesData?.filter(p => p.status === 'available').length || 0;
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

  if (loading || dataLoading || isProfilePending) {
    return <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
      <p className="text-muted-foreground">Verifying access...</p>
    </div>;
  }

  // If user is null, they just logged out or are unauthenticated.
  // The useEffect will navigate them away, but we should show a clean state instead of 'Access Denied'
  if (user === null) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
        <p className="text-muted-foreground">Logging out...</p>
      </div>
    );
  }

  // Double check rendered access - show a message instead of just null to avoid a blank screen while redirecting
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
        <p className="text-muted-foreground mb-4">Redirecting to login...</p>
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background pt-20 md:pt-24">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your properties and inquiries</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card><CardContent className="flex items-center p-6"><Building className="h-8 w-8 text-primary mr-4" /><div><p className="text-sm font-medium text-muted-foreground">Total Properties</p><p className="text-2xl font-bold">{stats.totalProperties}</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center p-6"><Eye className="h-8 w-8 text-green-600 mr-4" /><div><p className="text-sm font-medium text-muted-foreground">Available</p><p className="text-2xl font-bold">{stats.availableProperties}</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center p-6"><MessageSquare className="h-8 w-8 text-blue-600 mr-4" /><div><p className="text-sm font-medium text-muted-foreground">Total Inquiries</p><p className="text-2xl font-bold">{stats.totalInquiries}</p></div></CardContent></Card>
          <Card><CardContent className="flex items-center p-6"><Users className="h-8 w-8 text-orange-600 mr-4" /><div><p className="text-sm font-medium text-muted-foreground">New Inquiries</p><p className="text-2xl font-bold">{stats.newInquiries}</p></div></CardContent></Card>
        </div>

        <Tabs defaultValue="properties" onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="properties">Properties</TabsTrigger>
            <TabsTrigger value="inquiries">Inquiries</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="seo-settings">SEO Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="properties" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">Property Management</h2>
              <div>
                {selectedProperties.length > 0 && (
                  <Button variant="destructive" onClick={handleDeleteSelectedProperties} className="mr-2">
                    <Trash2 className="mr-2 h-4 w-4" />Delete ({selectedProperties.length})
                  </Button>
                )}
                <Button onClick={() => { setEditingProperty(null); setShowPropertyForm(true); }}><Plus className="mr-2 h-4 w-4" />Add Property</Button>
              </div>
            </div>
            <div className="grid gap-4">
              {properties.map((property) => (
                <Card key={property.id}>
                  <CardContent className="p-6">
                    <div className="flex items-center">
                      <Checkbox
                        id={`select-${property.id}`}
                        checked={selectedProperties.includes(property.id)}
                        onCheckedChange={() => togglePropertySelection(property.id)}
                        className="mr-4"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold">{property.title}</h3>
                          {property.is_featured && <Badge variant="secondary">Featured</Badge>}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">{property.area ? `${property.area}, ` : ''}{property.city}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="font-medium text-primary">{(property.monthly_rent_vnd ?? 0).toLocaleString('vi-VN')} VND/month</span>
                          <span>{property.bedrooms} bed, {property.bathrooms} bath</span>
                          <Badge className={getStatusColor(property.status ?? '')}>{property.status}</Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => window.open(`/property/${property.url_slug || property.id}?from=admin`, '_blank')}><Eye className="h-4 w-4" /></Button>
                        <Button variant="outline" size="sm" onClick={() => { setEditingProperty(property); setShowPropertyForm(true); }}><Edit className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="inquiries">
            <InquiryManagement inquiries={inquiries} onUpdate={handleInquiryUpdate} />
          </TabsContent>

          <TabsContent value="users">
            <UserManagement />
          </TabsContent>

          <TabsContent value="seo-settings">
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
      </div>
    </main>
  );
};

export default function Admin() {
  return (
    <AppProvider>
      <AdminContent />
    </AppProvider>
  );
}