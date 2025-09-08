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
import { Loader2, X, Upload, ImageIcon } from 'lucide-react';
import PropertyImageManager from '@/components/PropertyImageManager';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

type PropertyInsert = TablesInsert<'properties'>;
type PropertyUpdate = TablesUpdate<'properties'>;

interface PropertyFormProps {
  property?: Tables<'properties'> & { property_images: Tables<'property_images'>[] } | null;
  onClose: () => void;
  onSuccess: () => void;
}

const DA_NANG_AREAS = {
  'Beach Side': ['Sơn Trà', 'Ngũ Hành Sơn'],
  'City Side': ['Hải Châu', 'Thanh Khê'],
  'Others': [
    'An Hải', 'An Khê', 'Cẩm Lệ', 'Hải Vân', 'Hòa Cường', 'Hòa Khánh', 
    'Hòa Minh', 'Hòa Quý', 'Hòa Thuận Đông', 'Hòa Thuận Tây', 'Hòa Xuân', 
    'Khuê Trung', 'Liên Chiểu', 'Nam Dương', 'Nại Hiên Đông', 'Phước Mỹ', 
    'Thạc Gián', 'Thạch Thang', 'Vĩnh Trung'
  ]
};

const HOI_AN_WARDS = [ 'Hội An', 'Thanh Châu', 'Thanh Hà' ];

const USD_TO_VND_RATE = 25000;

const PropertyForm: React.FC<PropertyFormProps> = ({ property, onClose, onSuccess }) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [showImageManager, setShowImageManager] = useState(false);
  const [daNangArea, setDaNangArea] = useState('All');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    address: '',
    city: 'Da Nang' as 'Da Nang' | 'Hoi An',
    area: '',
    monthly_rent_vnd: '',
    deposit_vnd: '',
    size_sqm: '',
    bedrooms: '1',
    bathrooms: '1',
    floor_number: '',
    status: 'available' as 'available' | 'pending' | 'rented' | 'available_from',
    available_from: null as Date | null,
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
    is_pet_friendly: false,
    wifi_speed: 'normal' as 'normal' | 'fast' | 'fiber',
    workspace_type: 'none' as 'none' | 'simple_desk' | 'ergonomic_setup',
    notes_private: '',
    is_featured: false
  });

  useEffect(() => {
    if (property) {
      setFormData({
        title: property.title,
        description: property.description || '',
        address: property.address || '',
        city: property.city as 'Da Nang' | 'Hoi An',
        area: property.area || '',
        monthly_rent_vnd: property.monthly_rent_vnd?.toString() || '',
        deposit_vnd: property.deposit_vnd?.toString() || '',
        size_sqm: property.size_sqm?.toString() || '',
        bedrooms: property.bedrooms.toString(),
        bathrooms: property.bathrooms.toString(),
        floor_number: property.floor_number?.toString() || '',
        status: property.available_from ? 'available_from' : (property.status as any) || 'available',
        available_from: property.available_from ? new Date(property.available_from) : null,
        is_serviced: property.is_serviced || false,
        has_balcony: property.has_balcony || false,
        has_pool: property.has_pool || false,
        has_gym: property.has_gym || false,
        has_tv: property.has_tv || false,
        has_kitchen: property.has_kitchen || true,
        is_airy: property.is_airy || false,
        is_bright: property.is_bright || false,
        has_parking: property.has_parking || false,
        has_elevator: property.has_elevator || false,
        is_furnished: property.is_furnished || true,
        has_washing_machine: property.has_washing_machine || false,
        has_air_conditioning: property.has_air_conditioning || true,
        is_pet_friendly: property.is_pet_friendly || false,
        wifi_speed: (property.wifi_speed as any) || 'normal',
        workspace_type: (property.workspace_type as any) || 'none',
        notes_private: property.notes_private || '',
        is_featured: property.is_featured || false
      });
      setExistingImages(property.property_images || []);
    }
  }, [property]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData(prev => ({ ...prev, [name]: checked }));
  };

  const handleSelectChange = (name: string, value: string) => {
    const newFormData: any = { ...formData, [name]: value };
    if (name === 'city') {
        newFormData.area = '';
        setDaNangArea('All');
    }
    if (name === 'status' && value !== 'available_from') {
        newFormData.available_from = null;
    }
    setFormData(newFormData);
  };
  
  const handleDateChange = (date: Date | undefined) => {
    setFormData(prev => ({ ...prev, available_from: date || null }));
  };
  
  const handleDaNangAreaChange = (area: string) => {
    setDaNangArea(area);
    setFormData(prev => ({ ...prev, area: '' })); // Reset ward selection
  };
  
  // ... (rest of the component logic)

  let availableWards: string[] = [];
  if (formData.city === 'Da Nang') {
    if (daNangArea === 'All') {
      availableWards = Object.values(DA_NANG_AREAS).flat();
    } else {
      availableWards = DA_NANG_AREAS[daNangArea as keyof typeof DA_NANG_AREAS];
    }
  } else if (formData.city === 'Hoi An') {
    availableWards = HOI_AN_WARDS;
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>{property ? 'Edit Property' : 'Add New Property'}</CardTitle>
              <CardDescription>Fill in all the details for the property listing.</CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2"><Label htmlFor="title">Property Title *</Label><Input id="title" name="title" value={formData.title} onChange={handleInputChange} required /></div>
              <div className="md:col-span-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" value={formData.description} onChange={handleInputChange} rows={3} /></div>
              <div className="md:col-span-2"><Label htmlFor="address">Address *</Label><Input id="address" name="address" value={formData.address} onChange={handleInputChange} required /></div>
              <div>
                <Label htmlFor="city">City *</Label>
                <Select name="city" value={formData.city} onValueChange={(value) => handleSelectChange('city', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Da Nang">Da Nang</SelectItem><SelectItem value="Hoi An">Hoi An</SelectItem></SelectContent></Select>
              </div>
              {formData.city === 'Da Nang' && (
                <div>
                  <Label htmlFor="daNangArea"><b>Area</b></Label>
                  <Select name="daNangArea" value={daNangArea} onValueChange={handleDaNangAreaChange}>
                    <SelectTrigger><SelectValue placeholder="All Areas" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Areas</SelectItem>
                      <SelectItem value="Beach Side">Beach Side</SelectItem>
                      <SelectItem value="City Side">City Side</SelectItem>
                      <SelectItem value="Others">Others</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <Label htmlFor="area">Ward</Label>
                <Select name="area" value={formData.area} onValueChange={(value) => handleSelectChange('area', value)}>
                  <SelectTrigger><SelectValue placeholder="Select a ward" /></SelectTrigger>
                  <SelectContent>{availableWards.map(ward => <SelectItem key={ward} value={ward}>{ward}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {/* ... (rest of the form fields) */}
            </div>
            {/* ... (rest of the form) */}
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default PropertyForm;
