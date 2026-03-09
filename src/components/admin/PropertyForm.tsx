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
import type { Database } from '@/integrations/supabase/types';

type Properties = Database['public']['Tables']['properties']['Row'];
type PropertyImages = Database['public']['Tables']['property_images']['Row'];
type PropertyInsert = Database['public']['Tables']['properties']['Insert'];
type PropertyUpdate = Database['public']['Tables']['properties']['Update'];

interface PropertyFormProps {
  property?: Properties & { property_images: PropertyImages[] } | null;
  onClose: () => void;
  onSuccess: () => void;
}
// These ward lists are now correctly used only for populating the UI dropdown.
const DA_NANG_WARDS = [
  'An Hai (An Hai Bac)', 'An Hai (An Hai Nam)', 'An Hai (Phuoc My)', 'An Khe (An Khe)', 'An Khe (Hoa An)', 'An Khe (Hoa Phat)',
  'Cam Le (Hoa Tho Tay)', 'Cam Le (Hoa Tho Dong)', 'Cam Le (Khue Trung)',
  'Hai Chau (Hai Chau)', 'Hai Chau (Phuoc Ninh)', 'Hai Chau (Thach Thang)', 'Hai Chau (Thanh Binh)', 'Hai Chau (Thuan Phuoc)',
  'Hai Van (Hoa Bac)', 'Hai Van (Hoa Hiep Bac)', 'Hai Van (Hoa Hiep Nam)',
  'Hoa Cuong (Binh Thuan)', 'Hoa Cuong (Hoa Cuong Bac)', 'Hoa Cuong (Hoa Cuong Nam)', 'Hoa Cuong (Hoa Thuan Tay)',
  'Hoa Xuan (Hoa Xuan)', 'Hoa Xuan (Hoa Chau)', 'Hoa Xuan (Hoa Phuoc)',
  'Lien Chieu (Hoa Khanh Bac)', 'Lien Chieu (Hoa Lien)',
  'Ngu Hanh Son (Hoa Hai)', 'Ngu Hanh Son (Hoa Quy)', 'Ngu Hanh Son (Khue My)', 'Ngu Hanh Son (My An)',
  'Son Tra (Man Thai)', 'Son Tra (Nai Hien Dong)', 'Son Tra (Tho Quang)',
  'Thanh Khe(Chinh Gian)', 'Thanh Khe(Thac Gian)', 'Thanh Khe(Thanh Khe Dong)', 'Thanh Khe(Thanh Khe Tay)', 'Thanh Khe(Xuan Ha)'
];

const HOI_AN_WARDS = [
  'Hoi An Dong (Cam Chau)', 'Hoi An Dong (Cua Dai)', 'Hoi An Dong (Cam Thanh)',
  'Hoi An Tay (Thanh Ha)', 'Hoi An Tay (Tan An)', 'Hoi An Tay (Cam An)', 'Hoi An Tay (Cam Ha)',
  'Hoi An (Minh An)', 'Hoi An (Cam Pho)', 'Hoi An (Son Phong)', 'Hoi An (Cam Nam)', 'Hoi An (Cam Kim)',
  'Tan Hiep (Cu Lao Cham island)'
];

const PropertyForm: React.FC<PropertyFormProps> = ({ property, onClose, onSuccess }) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [showImageManager, setShowImageManager] = useState(false);
  const [coordinatePaste, setCoordinatePaste] = useState('');

  const [formData, setFormData] = useState<Omit<PropertyInsert, 'id' | 'created_at'>>(() => {
    if (property) {
      return {
        title: property.title,
        description: property.description || '',
        address: property.address || '',
        city: (property.city as 'Da Nang' | 'Hoi An') || 'Da Nang',
        area: (property.area as any) || '',
        ward: (property.ward as string) || '',
        monthly_rent_vnd: property.monthly_rent_vnd || 0,
        deposit_vnd: property.deposit_vnd || 0,
        size_sqm: property.size_sqm || 0,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        floor_number: property.floor_number || 0,
        max_tenants: property.max_tenants || 0,
        min_rental_period: (property as any).min_rental_period || 1,
        status: property.available_from ? 'available_from' : (property.status as any) || 'available',
        available_from: property.available_from ? new Date(property.available_from).toISOString() : null,
        is_serviced: property.is_serviced || false,
        has_balcony: property.has_balcony || false,
        has_pool: property.has_pool || false,
        has_gym: property.has_gym || false,
        has_tv: property.has_tv || false,
        has_kitchen: property.has_kitchen || true,
        is_airy: property.is_airy || false,
        is_bright: property.is_bright || false,
        has_parking: property.has_parking || false,
        has_moped_parking: (property as any).has_moped_parking || false,
        has_elevator: property.has_elevator || false,
        is_furnished: property.is_furnished || true,
        has_washing_machine: property.has_washing_machine || false,
        has_air_conditioning: property.has_air_conditioning || true,
        is_pet_friendly: property.is_pet_friendly || false,
        is_beachfront: (property as any).is_beachfront || false,
        is_riverfront: (property as any).is_riverfront || false,
        wifi_speed: (property.wifi_speed as any) || 'normal',
        workspace_type: (property.workspace_type as any) || 'none',
        notes_private: property.notes_private || '',
        is_featured: property.is_featured || false,
        latitude: property.latitude || null,
        longitude: property.longitude || null,
        video_url: (property as any).video_url || '',
      };
    }
    return {
      title: '',
      description: '',
      address: '',
      city: 'Da Nang',
      area: '',
      ward: '',
      monthly_rent_vnd: 0,
      deposit_vnd: 0,
      size_sqm: 0,
      bedrooms: 1,
      bathrooms: 1,
      floor_number: 0,
      max_tenants: 0,
      min_rental_period: 1,
      status: 'available',
      available_from: null,
      is_serviced: false,
      has_balcony: false,
      has_pool: false,
      has_gym: false,
      has_tv: false,
      has_kitchen: true,
      is_airy: false,
      is_bright: false,
      has_parking: false,
      has_moped_parking: false,
      has_elevator: false,
      is_furnished: true,
      has_washing_machine: false,
      has_air_conditioning: true,
      is_pet_friendly: false,
      is_beachfront: false,
      is_riverfront: false,
      wifi_speed: 'normal',
      workspace_type: 'none',
      notes_private: '',
      is_featured: false,
      latitude: null,
      longitude: null,
      video_url: '',
    } as any;
  });

  useEffect(() => {
    // This effect ensures state is synced if the 'property' prop actually changes
    if (property) {
      setFormData({
        title: property.title,
        description: property.description || '',
        address: property.address || '',
        city: (property.city as 'Da Nang' | 'Hoi An') || 'Da Nang',
        area: (property.area as any) || '',
        ward: (property.ward as string) || '',
        monthly_rent_vnd: property.monthly_rent_vnd || 0,
        deposit_vnd: property.deposit_vnd || 0,
        size_sqm: property.size_sqm || 0,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        floor_number: property.floor_number || 0,
        max_tenants: property.max_tenants || 0,
        min_rental_period: (property as any).min_rental_period || 1,
        status: property.available_from ? 'available_from' : (property.status as any) || 'available',
        available_from: property.available_from ? new Date(property.available_from).toISOString() : null,
        is_serviced: property.is_serviced || false,
        has_balcony: property.has_balcony || false,
        has_pool: property.has_pool || false,
        has_gym: property.has_gym || false,
        has_tv: property.has_tv || false,
        has_kitchen: property.has_kitchen || true,
        is_airy: property.is_airy || false,
        is_bright: property.is_bright || false,
        has_parking: property.has_parking || false,
        has_moped_parking: (property as any).has_moped_parking || false,
        has_elevator: property.has_elevator || false,
        is_furnished: property.is_furnished || true,
        has_washing_machine: property.has_washing_machine || false,
        has_air_conditioning: property.has_air_conditioning || true,
        is_pet_friendly: property.is_pet_friendly || false,
        is_beachfront: (property as any).is_beachfront || false,
        is_riverfront: (property as any).is_riverfront || false,
        wifi_speed: (property.wifi_speed as any) || 'normal',
        workspace_type: (property.workspace_type as any) || 'none',
        notes_private: property.notes_private || '',
        is_featured: property.is_featured || false,
        latitude: property.latitude || null,
        longitude: property.longitude || null,
        video_url: (property as any).video_url || '',
      } as any);
      setExistingImages(property.property_images || []);
    }
  }, [property]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCoordinatePaste = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCoordinatePaste(value);

    // Try to parse "lat, lng" format
    if (value.includes(',')) {
      const parts = value.split(',').map(p => p.trim());
      if (parts.length === 2) {
        const lat = parseFloat(parts[0]);
        const lng = parseFloat(parts[1]);

        if (!isNaN(lat) && !isNaN(lng)) {
          setFormData(prev => ({
            ...prev,
            latitude: lat,
            longitude: lng
          }));
          toast({
            title: "Coordinates Parsed",
            description: `Latitude: ${lat}, Longitude: ${lng}`,
          });
        }
      }
    }
  };

  const handleGeocode = async () => {
    if (!formData.address) {
      toast({
        title: "Address Required",
        description: "Please enter an address to geocode.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('geocode-address', {
        body: { address: formData.address },
      });

      if (error) throw error;

      if (data.lat && data.lng) {
        setFormData(prev => ({
          ...prev,
          latitude: data.lat,
          longitude: data.lng
        }));
        toast({
          title: "Success",
          description: `Location found! Coordinates: ${data.lat}, ${data.lng}`,
        });
      } else {
        throw new Error("Could not find coordinates for this address.");
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      toast({
        title: "Geocoding Failed",
        description: (error as Error).message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(true); // Keep loading state until form is ready or reset
      setIsLoading(false);
    }
  };

  const handleCheckboxChange = (name: string, checked: boolean) => {
    setFormData(prev => ({ ...prev, [name]: checked }));
  };

  const handleSelectChange = (name: string, value: string) => {
    const newFormData: any = { ...formData, [name]: value };
    if (name === 'city') {
      // When the city changes, reset the ward selection
      newFormData.ward = '';
    }
    if (name === 'status' && value !== 'available_from') {
      newFormData.available_from = null;
    }
    setFormData(newFormData);
  };

  const handleDateChange = (date: Date | undefined) => {
    setFormData(prev => ({ ...prev, available_from: date ? date.toISOString() : null }));
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImageFiles(Array.from(e.target.files));
    }
  };

  const uploadImages = async (propertyId: string) => {
    for (const [index, file] of imageFiles.entries()) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${propertyId}/${Date.now()}-${index}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('property-images').upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('property-images').getPublicUrl(fileName);
      await supabase.from('property_images').insert({ property_id: propertyId, image_url: publicUrl, alt_text: formData.title, sort_order: index });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const propertyData: PropertyInsert = {
        ...formData,
        monthly_rent_vnd: Number(formData.monthly_rent_vnd),
        deposit_vnd: Number(formData.deposit_vnd),
        size_sqm: Number(formData.size_sqm),
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        floor_number: Number(formData.floor_number),
        max_tenants: Number(formData.max_tenants),
        min_rental_period: Number(formData.min_rental_period),
        latitude: formData.latitude ? Number(formData.latitude) : null,
        longitude: formData.longitude ? Number(formData.longitude) : null,
      };

      let propertyId = property?.id;

      if (property) {
        // Update existing property
        const { error } = await supabase.from('properties').update(propertyData).eq('id', property.id);
        if (error) throw error;
      } else {
        // Insert new property
        const { data, error } = await supabase.from('properties').insert(propertyData).select().single();
        if (error) throw error;
        propertyId = data.id;
      }

      if (imageFiles.length > 0 && propertyId) {
        await uploadImages(propertyId);
      }

      toast({ title: "Success", description: `Property ${property ? 'updated' : 'created'} successfully.` });
      onSuccess();

    } catch (error) {
      console.error('Error saving property:', error);
      toast({ title: "Error saving property", description: (error as Error).message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  let availableWards: string[] = [];
  if (formData.city === 'Da Nang') {
    availableWards = DA_NANG_WARDS;
  } else if (formData.city === 'Hoi An') {
    availableWards = HOI_AN_WARDS;
  }

  const areaOptions = ['Beach Side', 'City Side', 'Country Side'];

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
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2"><Label htmlFor="title">Property Title *</Label><Input id="title" name="title" value={formData.title || ''} onChange={handleInputChange} required /></div>
              <div className="md:col-span-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" value={formData.description || ''} onChange={handleInputChange} rows={3} /></div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Address *</Label>
                <div className="flex gap-2">
                  <Input id="address" name="address" value={formData.address || ''} onChange={handleInputChange} required className="flex-1" />
                  {/* Google Maps Geocoding is temporarily deactivated to avoid billing/API configuration issues */}
                  {/* 
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGeocode}
                    disabled={isLoading || !formData.address}
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify Location"}
                  </Button>
                  */}
                </div>
                {/* 
                <p className="text-[10px] text-muted-foreground mt-1">
                  Click "Verify Location" to automatically find coordinates on the map.
                </p>
                */}
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="coordinatePaste">Map Coordinates (Paste "latitude, longitude" from Google Maps)</Label>
                <Input
                  id="coordinatePaste"
                  placeholder="e.g. 15.877421, 108.328302"
                  value={coordinatePaste}
                  onChange={handleCoordinatePaste}
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Right-click on Google Maps to copy coordinates, then paste them here.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 md:col-span-1">
                <div>
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input id="latitude" name="latitude" type="number" step="any" value={formData.latitude || ''} onChange={handleInputChange} />
                </div>
                <div>
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input id="longitude" name="longitude" type="number" step="any" value={formData.longitude || ''} onChange={handleInputChange} />
                </div>
              </div>

              {/* --- City, Area, and Ward Selection --- */}
              <div>
                <Label htmlFor="city">City *</Label>
                <Select name="city" value={formData.city} onValueChange={(value) => handleSelectChange('city', value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Da Nang">Da Nang</SelectItem>
                    <SelectItem value="Hoi An">Hoi An</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="area"><b>Area</b></Label>
                <Select name="area" value={formData.area || ''} onValueChange={(value) => handleSelectChange('area', value)}>
                  <SelectTrigger><SelectValue placeholder="Select an area" /></SelectTrigger>
                  <SelectContent>
                    {areaOptions.map(area => <SelectItem key={area} value={area}>{area}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ward">Ward</Label>
                <Select key={formData.city} name="ward" value={formData.ward || ''} onValueChange={(value) => handleSelectChange('ward', value)}>
                  <SelectTrigger><SelectValue placeholder="Select a ward" /></SelectTrigger>
                  <SelectContent>
                    {availableWards.map(ward => <SelectItem key={ward} value={ward}>{ward}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {/* --- End Selection Section --- */}

              <div><Label htmlFor="monthly_rent_vnd">Monthly Rent (VND) *</Label><Input id="monthly_rent_vnd" name="monthly_rent_vnd" type="number" value={formData.monthly_rent_vnd || ''} onChange={handleInputChange} required /></div>
              <div><Label htmlFor="deposit_vnd">Deposit (VND)</Label><Input id="deposit_vnd" name="deposit_vnd" type="number" value={formData.deposit_vnd || ''} onChange={handleInputChange} /></div>
              <div><Label htmlFor="bedrooms">Bedrooms *</Label><Select name="bedrooms" value={String(formData.bedrooms)} onValueChange={(value) => handleSelectChange('bedrooms', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{[1, 2, 3, 4, 5].map(n => <SelectItem key={n} value={n.toString()}>{n} Bedroom{n > 1 ? 's' : ''}</SelectItem>)}</SelectContent></Select></div>
              <div><Label htmlFor="bathrooms">Bathrooms *</Label><Select name="bathrooms" value={String(formData.bathrooms)} onValueChange={(value) => handleSelectChange('bathrooms', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{[1, 2, 3, 4, 5].map(n => <SelectItem key={n} value={n.toString()}>{n} Bathroom{n > 1 ? 's' : ''}</SelectItem>)}</SelectContent></Select></div>
              <div><Label htmlFor="size_sqm">Size (sq m)</Label><Input id="size_sqm" name="size_sqm" type="number" value={formData.size_sqm || ''} onChange={handleInputChange} /></div>
              <div><Label htmlFor="floor_number">Floor Number</Label><Input id="floor_number" name="floor_number" type="number" value={formData.floor_number || ''} onChange={handleInputChange} /></div>
              <div><Label htmlFor="max_tenants">Max Tenants</Label><Input id="max_tenants" name="max_tenants" type="number" value={formData.max_tenants || ''} onChange={handleInputChange} /></div>
              <div>
                <Label htmlFor="min_rental_period">Min Rental Period</Label>
                <Select name="min_rental_period" value={String(formData.min_rental_period)} onValueChange={(value) => handleSelectChange('min_rental_period', value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 Month</SelectItem>
                    <SelectItem value="3">3 Months</SelectItem>
                    <SelectItem value="6">6 Months</SelectItem>
                    <SelectItem value="12">1+ Years</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select name="status" value={formData.status || ''} onValueChange={(value) => handleSelectChange('status', value)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="available">Available Now</SelectItem><SelectItem value="available_from">Available From</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="rented">Rented</SelectItem></SelectContent></Select>
              </div>
              {formData.status === 'available_from' && (
                <div>
                  <Label>Available From Date</Label>
                  <Popover><PopoverTrigger asChild><Button variant="outline" className="w-full justify-start text-left font-normal"><CalendarIcon className="mr-2 h-4 w-4" />{formData.available_from ? format(new Date(formData.available_from), "PPP") : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={formData.available_from ? new Date(formData.available_from) : undefined} onSelect={handleDateChange} initialFocus /></PopoverContent></Popover>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="wifi_speed">WiFi Speed</Label>
                <Select name="wifi_speed" value={formData.wifi_speed || ''} onValueChange={(value) => handleSelectChange('wifi_speed', value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="fast">Fast</SelectItem>
                    <SelectItem value="fiber">Fiber</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="workspace_type">Workspace</Label>
                <Select name="workspace_type" value={formData.workspace_type || ''} onValueChange={(value) => handleSelectChange('workspace_type', value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="simple_desk">Simple Desk</SelectItem>
                    <SelectItem value="ergonomic_setup">Ergonomic Setup</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-base font-semibold">Amenities & Features</Label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                {[
                  { key: 'is_furnished', label: 'Furnished' }, { key: 'has_kitchen', label: 'Kitchen' },
                  { key: 'has_air_conditioning', label: 'Air Conditioning' }, { key: 'has_balcony', label: 'Balcony' },
                  { key: 'has_pool', label: 'Pool' }, { key: 'has_gym', label: 'Gym' },
                  { key: 'has_parking', label: 'Car Parking' }, { key: 'has_moped_parking', label: 'Moped Parking' },
                  { key: 'has_elevator', label: 'Elevator' }, { key: 'has_washing_machine', label: 'Washing Machine' },
                  { key: 'has_tv', label: 'TV' }, { key: 'is_serviced', label: 'Serviced' },
                  { key: 'is_airy', label: 'Airy' }, { key: 'is_bright', label: 'Bright' },
                  { key: 'is_pet_friendly', label: 'Pet-friendly' }, { key: 'is_beachfront', label: 'Beachfront' },
                  { key: 'is_riverfront', label: 'Riverfront' }, { key: 'is_featured', label: 'Featured Property' }
                ].map((item) => (
                  <div key={item.key} className="flex items-center space-x-2">
                    <Checkbox id={item.key} checked={formData[item.key as keyof typeof formData] as boolean} onCheckedChange={(checked) => handleCheckboxChange(item.key, checked as boolean)} />
                    <Label htmlFor={item.key} className="text-sm font-medium">{item.label}</Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-base font-semibold">Property Images</Label>
              {property && (<div className="mt-4"><Button type="button" variant="outline" onClick={() => setShowImageManager(true)} className="gap-2"><ImageIcon className="w-4 h-4" />Manage Images ({existingImages.length})</Button></div>)}
              <div className="mt-4 border-2 border-dashed border-muted rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                <div className="mt-4"><Label htmlFor="images" className="relative cursor-pointer"><span className="text-primary hover:text-primary/80">Upload new images</span><Input id="images" type="file" multiple accept="image/*" className="sr-only" onChange={handleImageFileChange} /></Label><p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB each.</p></div>
                {imageFiles.length > 0 && <div className="mt-2 text-sm text-green-600">{imageFiles.length} new image(s) selected</div>}
              </div>
            </div>

            <div>
              <Label htmlFor="video_url">Video Walkthrough URL (YouTube, Vimeo, etc.)</Label>
              <Input
                id="video_url"
                name="video_url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={(formData as any).video_url || ''}
                onChange={handleInputChange}
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                Paste a link to a video walkthrough of the property.
              </p>
            </div>

            <div><Label htmlFor="notes_private">Private Notes (Admin Only)</Label><Textarea id="notes_private" name="notes_private" value={formData.notes_private || ''} onChange={handleInputChange} rows={3} /></div>

            <div className="flex justify-end space-x-4"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={isLoading}>{isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{property ? 'Updating...' : 'Creating...'}</> : (property ? 'Update Property' : 'Create Property')}</Button></div>
          </form>
        </CardContent>
      </Card>

      {property && (
        <PropertyImageManager isOpen={showImageManager} onClose={() => setShowImageManager(false)} propertyId={property.id} images={existingImages} onImagesUpdate={() => {
          setShowImageManager(false);
          onSuccess();
        }} />
      )}
    </div>
  );
};

export default PropertyForm;