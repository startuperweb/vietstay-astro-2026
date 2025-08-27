import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Building, MessageSquare, Users, Eye, Edit, Trash2, Loader2 } from 'lucide-react';
import PropertyForm from '@/components/admin/PropertyForm';
import AgencyInquiryManagement from '@/components/admin/AgencyInquiryManagement';

interface AdminProperty {
  id: string;
  title: string;
  city: string;
  area: string | null;
  monthly_rent_usd: number;
  bedrooms: number;
  bathrooms: number;
  status: 'available' | 'pending' | 'rented';
  is_featured: boolean;
  view_count: number;
  created_at: string;
}

interface AdminInquiry {
  id: string;
  full_name: string;
  email: string;
  status: string;
  created_at: string;
  property: {
    title: string;
    address: string;
  };
}

const Admin = () => {
  const { isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('properties');
  const [showPropertyForm, setShowPropertyForm] = useState(false);
  const [editingProperty, setEditingProperty] = useState<AdminProperty | null>(null);
  const [properties, setProperties] = useState<AdminProperty[]>([]);
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalProperties: 0,
    availableProperties: 0,
    totalInquiries: 0,
    newInquiries: 0
  });

  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate('/auth');
    }
  }, [isAdmin, loading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchProperties();
      fetchInquiries();
      fetchStats();
    }
  }, [isAdmin]);

  const fetchProperties = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProperties(data || []);
    } catch (error) {
      console.error('Error fetching properties:', error);
      toast({
        title: "Error",
        description: "Failed to fetch properties",
        variant: "destructive",
      });
    }
  };

  const fetchInquiries = async () => {
    try {
      const { data, error } = await supabase
        .from('inquiries')
        .select(`
          *,
          property:properties(title, address)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInquiries(data || []);
    } catch (error) {
      console.error('Error fetching inquiries:', error);
      toast({
        title: "Error",
        description: "Failed to fetch inquiries",
        variant: "destructive",
      });
    }
  };

  const fetchStats = async () => {
    try {
      const [propertiesData, inquiriesData] = await Promise.all([
        supabase.from('properties').select('status'),
        supabase.from('inquiries').select('status')
      ]);

      const totalProperties = propertiesData.data?.length || 0;
      const availableProperties = propertiesData.data?.filter(p => p.status === 'available').length || 0;
      const totalInquiries = inquiriesData.data?.length || 0;
      const newInquiries = inquiriesData.data?.filter(i => i.status === 'new').length || 0;

      setStats({
        totalProperties,
        availableProperties,
        totalInquiries,
        newInquiries
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleDeleteProperty = async (id: string) => {
    if (!confirm('Are you sure you want to delete this property?')) return;

    try {
      const { error } = await supabase
        .from('properties')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Property deleted successfully",
      });
      fetchProperties();
      fetchStats();
    } catch (error) {
      console.error('Error deleting property:', error);
      toast({
        title: "Error",
        description: "Failed to delete property",
        variant: "destructive",
      });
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your properties and inquiries</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="flex items-center p-6">
              <Building className="h-8 w-8 text-primary mr-4" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Properties</p>
                <p className="text-2xl font-bold">{statsLoading ? '-' : stats.totalProperties}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center p-6">
              <Eye className="h-8 w-8 text-green-600 mr-4" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Available</p>
                <p className="text-2xl font-bold">{statsLoading ? '-' : stats.availableProperties}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center p-6">
              <MessageSquare className="h-8 w-8 text-blue-600 mr-4" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Inquiries</p>
                <p className="text-2xl font-bold">{statsLoading ? '-' : stats.totalInquiries}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center p-6">
              <Users className="h-8 w-8 text-orange-600 mr-4" />
              <div>
                <p className="text-sm font-medium text-muted-foreground">New Inquiries</p>
                <p className="text-2xl font-bold">{statsLoading ? '-' : stats.newInquiries}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="properties">Properties</TabsTrigger>
            <TabsTrigger value="inquiries">Inquiries</TabsTrigger>
          </TabsList>

          <TabsContent value="properties" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">Property Management</h2>
              <Button onClick={() => setShowPropertyForm(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Property
              </Button>
            </div>

            <div className="grid gap-4">
              {properties.map((property) => (
                <Card key={property.id}>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold">{property.title}</h3>
                          {property.is_featured && (
                            <Badge variant="secondary">Featured</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {property.area ? `${property.area}, ` : ''}{property.city}
                        </p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>${property.monthly_rent_usd}/month</span>
                          <span>{property.bedrooms} bed, {property.bathrooms} bath</span>
                          <Badge className={getStatusColor(property.status)}>
                            {property.status}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingProperty(property);
                            setShowPropertyForm(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteProperty(property.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="inquiries">
            <AgencyInquiryManagement inquiries={inquiries} onUpdate={fetchInquiries} />
          </TabsContent>
        </Tabs>

        {/* Property Form Modal */}
        {showPropertyForm && (
          <PropertyForm
            property={editingProperty}
            onClose={() => {
              setShowPropertyForm(false);
              setEditingProperty(null);
            }}
            onSuccess={() => {
              setShowPropertyForm(false);
              setEditingProperty(null);
              fetchProperties();
              fetchStats();
            }}
          />
        )}
      </div>
    </div>
  );
};

export default Admin;