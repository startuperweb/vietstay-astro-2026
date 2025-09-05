import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, X, Upload, Trash2, Image as ImageIcon } from 'lucide-react';
import PropertyImageManager from '@/components/PropertyImageManager';

interface AdminProperty {
  id: string;
  title: string;
  description?: string | null;
  address?: string;
  latitude?: number | null;
  longitude?: number | null;
  city: string;
  area?: string | null;
  monthly_rent_usd: number;
  monthly_rent_vnd?: number;
  deposit_usd?: number | null;
  deposit_vnd?: number | null;
  size_sqm?: number | null;
  bedrooms: number;
  bathrooms: number;
  floor_number?: number | null;
  status: 'available' | 'pending' | 'rented';
  is_serviced?: boolean;
  has_balcony?: boolean;
  has_pool?: boolean;
  has_gym?: boolean;
  has_tv?: boolean;
  has_kitchen?: boolean;
  is_airy?: boolean;
  is_bright?: boolean;
  has_parking?: boolean;
  has_elevator?: boolean;
  is_furnished?: boolean;
  has_washing_machine?: boolean;
  has_air_conditioning?: boolean;
  wifi_speed?: string;
  workspace_type?: string;
  notes_private?: string | null;
  is_featured: boolean;
  view_count?: number;
  created_at: string;
}

interface PropertyFormProps {
  property?: AdminProperty | null;
  onClose: () => void;
  onSuccess: () => void;
}

const DA_NANG_WARDS = [
  'An Hải', 'An Khê', 'Cẩm Lệ', 'Hải Châu', 'Hải Vân', 'Hòa Cường', 
  'Hòa Khánh', 'Hòa Minh', 'Hòa Quý', 'Hòa Thuận Đông', 'Hòa Thuận Tây', 
  'Hòa Xuân', 'Khuê Trung', 'Liên Chiểu', 'Nam Dương', 'Ngũ Hành Sơn', 
  'Nại Hiên Đông', 'Phước Mỹ', 'Sơn Trà', 'Thạc Gián', 'Thạch Thang', 
  'Thanh Khê', 'Vĩnh Trung',
];

const HOI_AN_WARDS = [
  'Hội An',
  'Thanh Châu',
  'Thanh Hà',
];

const PropertyForm: React.FC<PropertyFormProps> = ({ property, onClose, onSuccess }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [imageFiles, setImageFiles] = useState<FileList | null>(null);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [showImageManager, setShowImageManager] = useState(false);
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    address: '',
    latitude: '',
    longitude: '',
    city: 'Da Nang',
    area: '',
    monthly_rent_usd: '',
    deposit_usd: '',
    size_sqm: '',
    bedrooms: '1',
    bathrooms: '1',
    floor_number: '',
    status: 'available',
    is_serviced: false,
    has_balcony: false,
    has_pool: false,
    has_gym: false,
    has_tv: false,
    has_kitchen: true,
    is_airy: false,
    is_bright: false,
    has_parking: false,
    has_elevator: false,
    is_furnished: true,
    has_washing_machine: false,
    has_air_conditioning: true,
    wifi_speed: 'normal',
    workspace_type: 'none',
    notes_private: '',
    is_featured: false
  });

  useEffect(() => {
    if (property) {
      setFormData({
        title: property.title,
        description: property.description || '',
        address: property.address || '',
        latitude: property.latitude?.toString() || '',
        longitude: property.longitude?.toString() || '',
        city: property.city,
        area: property.area || '',
        monthly_rent_usd: property.monthly_rent_usd.toString(),
        deposit_usd: property.deposit_usd?.toString() || '',
        size_sqm: property.size_sqm?.toString() || '',
        bedrooms: property.bedrooms.toString(),
        bathrooms: property.bathrooms.toString(),
        floor_number: property.floor_number?.toString() || '',
        status: property.status,
        is_serviced: !!property.is_serviced,
        has_balcony: !!property.has_balcony,
        has_pool: !!property.has_pool,
        has_gym: !!property.has_gym,
        has_tv: !!property.has_tv,
        has_kitchen: !!property.has_kitchen,
        is_airy: !!property.is_airy,
        is_bright: !!property.is_bright,
        has_parking: !!property.has_parking,
        has_elevator: !!property.has_elevator,
        is_furnished: !!property.is_furnished,
        has_washing_machine: !!property.has_washing_machine,
        has_air_conditioning: !!property.has_air_conditioning,
        wifi_speed: property.wifi_speed || 'normal',
        workspace_type: property.workspace_type || 'none',
        notes_private: property.notes_private || '',
        is_featured: !!property.is_featured
      });
      fetchExistingImages(property.id);
    }
  }, [property]);

  const fetchExistingImages = async (propertyId: string) => {
    try {
      const { data, error } = await supabase
        .from('property_images')
        .select('*')
        .eq('property_id', propertyId)
        .order('sort_order');

      if (error) throw error;
      setExistingImages(data || []);
    } catch (error) {
      console.error('Error fetching existing images:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev, 
      [name]: value,
      ...(name === 'city' && { area: '' })
    }));
  };

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData(prev => ({ ...prev, [name]: checked }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const usdToVnd = 24000;
      const rentVnd = parseInt(formData.monthly_rent_usd) * usdToVnd;
      const depositVnd = formData.deposit_usd ? parseInt(formData.deposit_usd) * usdToVnd : null;

      const propertyData = {
        title: formData.title,
        description: formData.description || null,
        address: formData.address,
        latitude: formData.latitude ? parseFloat(formData.latitude) : null,
        longitude: formData.longitude ? parseFloat(formData.longitude) : null,
        city: formData.city as any,
        area: (formData.area || null) as any,
        monthly_rent_usd: parseInt(formData.monthly_rent_usd),
        monthly_rent_vnd: rentVnd,
        deposit_usd: formData.deposit_usd ? parseInt(formData.deposit_usd) : null,
        deposit_vnd: depositVnd,
        size_sqm: formData.size_sqm ? parseInt(formData.size_sqm) : null,
        bedrooms: parseInt(formData.bedrooms),
        bathrooms: parseInt(formData.bathrooms),
        floor_number: formData.floor_number ? parseInt(formData.floor_number) : null,
        status: formData.status as any,
        is_serviced: formData.is_serviced,
        has_balcony: formData.has_balcony,
        has_pool: formData.has_pool,
        has_gym: formData.has_gym,
        has_tv: formData.has_tv,
        has_kitchen: formData.has_kitchen,
        is_airy: formData.is_airy,
        is_bright: formData.is_bright,
        has_parking: formData.has_parking,
        has_elevator: formData.has_elevator,
        is_furnished: formData.is_furnished,
        has_washing_machine: formData.has_washing_machine,
        has_air_conditioning: formData.has_air_conditioning,
        wifi_speed: formData.wifi_speed as any,
        workspace_type: formData.workspace_type as any,
        notes_private: formData.notes_private || null,
        is_featured: formData.is_featured
      };

      let propertyId: string;

      if (property) {
        const { error } = await supabase.from('properties').update(propertyData).eq('id', property.id);
        if (error) throw error;
        propertyId = property.id;
      } else {
        const { data, error } = await supabase.from('properties').insert([propertyData]).select().single();
        if (error) throw error;
        propertyId = data.id;
      }

      if (imageFiles && imageFiles.length > 0) {
        // await uploadImages(propertyId, imageFiles);
      }

      toast({
        title: "Success",
        description: property ? "Property updated successfully" : "Property created successfully",
      });
      onSuccess();
    } catch (error) {
      console.error('Error saving property:', error);
      toast({
        title: "Error saving property:",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>{property ? 'Edit Property' : 'Add New Property'}</CardTitle>
              <CardDescription>
                {property ? 'Update property details' : 'Fill in the property information'}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}><X className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2"><Label htmlFor="title">Property Title *</Label><Input id="title" name="title" value={formData.title} onChange={handleInputChange} required /></div>
              <div className="md:col-span-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" value={formData.description} onChange={handleInputChange} rows={3} /></div>
              <div className="md:col-span-2"><Label htmlFor="address">Address *</Label><Input id="address" name="address" value={formData.address} onChange={handleInputChange} required /></div>
              <div>
                <Label htmlFor="city">City *</Label>
                <Select value={formData.city} onValueChange={(value) => handleSelectChange('city', value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Da Nang">Da Nang</SelectItem>
                    <SelectItem value="Hanoi">Hanoi</SelectItem>
                    <SelectItem value="Ho Chi Minh City">Ho Chi Minh City</SelectItem>
                    <SelectItem value="Hoi An">Hoi An</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="area">Ward</Label>
                {formData.city === 'Da Nang' ? (
                  <Select value={formData.area || ''} onValueChange={(value) => handleSelectChange('area', value)}>
                    <SelectTrigger><SelectValue placeholder="Select Ward" /></SelectTrigger>
                    <SelectContent>
                      {DA_NANG_WARDS.map((ward) => (<SelectItem key={ward} value={ward}>{ward}</SelectItem>))}
                    </SelectContent>
                  </Select>
                ) : formData.city === 'Hoi An' ? (
                  <Select value={formData.area || ''} onValueChange={(value) => handleSelectChange('area', value)}>
                    <SelectTrigger><SelectValue placeholder="Select Ward" /></SelectTrigger>
                    <SelectContent>
                      {HOI_AN_WARDS.map((ward) => (<SelectItem key={ward} value={ward}>{ward}</SelectItem>))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input id="area" name="area" value={formData.area} onChange={handleInputChange} placeholder="e.g., District, Ward" />
                )}
              </div>
              {/* ... other form fields */}
            </div>
            {/* Amenities */}
            <div>
              <Label className="text-base font-semibold">Amenities & Features</Label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                {[
                  { key: 'is_furnished', label: 'Furnished' },
                  { key: 'has_kitchen', label: 'Kitchen' },
                  { key: 'has_air_conditioning', label: 'Air Conditioning' },
                  { key: 'has_balcony', label: 'Balcony' },
                  { key: 'has_pool', label: 'Pool' },
                  { key: 'has_gym', label: 'Gym' },
                  { key: 'has_tv', label: 'TV' },
                  { key: 'is_airy', label: 'Airy' },
                  { key: 'is_bright', label: 'Bright' },
                  { key: 'has_parking', label: 'Parking' },
                  { key: 'has_elevator', label: 'Elevator' },
                  { key: 'has_washing_machine', label: 'Washing Machine' },
                  { key: 'is_serviced', label: 'Serviced' },
                  { key: 'is_featured', label: 'Featured Property' }
                ].map((item) => (
                  <div key={item.key} className="flex items-center space-x-2">
                    <Checkbox
                      id={item.key}
                      checked={formData[item.key as keyof typeof formData] as boolean}
                      onCheckedChange={(checked) => handleCheckboxChange(item.key, checked as boolean)}
                    />
                    <Label htmlFor={item.key} className="text-sm">{item.label}</Label>
                  </div>
                ))}
              </div>
            </div>
            {/* ... rest of the form */}
            <div className="flex justify-end space-x-4">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{property ? 'Updating...' : 'Creating...'}</> : (property ? 'Update Property' : 'Create Property')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default PropertyForm;
