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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sparkles, Languages, Wand2, Globe, BarChart, FileJson } from 'lucide-react';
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
        rented_until: (property as any).rented_until ? new Date((property as any).rented_until).toISOString() : null,
        is_serviced: property.is_serviced || false,
        has_balcony: property.has_balcony || false,
        has_pool: property.has_pool || false,
        has_gym: property.has_gym || false,
        has_tv: property.has_tv || false,
        has_kitchen: property.has_kitchen ?? false,
        is_airy: property.is_airy || false,
        is_bright: property.is_bright || false,
        has_parking: property.has_parking || false,
        has_moped_parking: (property as any).has_moped_parking || false,
        has_elevator: property.has_elevator || false,
        is_furnished: property.is_furnished ?? false,
        has_washing_machine: property.has_washing_machine || false,
        has_air_conditioning: property.has_air_conditioning ?? false,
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
        title_i18n: (property as any).title_i18n || {},
        description_i18n: (property as any).description_i18n || {},
        meta_title: (property as any).meta_title || '',
        meta_description: (property as any).meta_description || '',
        url_slug: (property as any).url_slug || '',
        is_archived: (property as any).is_archived || false,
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
      rented_until: null,
      is_serviced: false,
      has_balcony: false,
      has_pool: false,
      has_gym: false,
      has_tv: false,
      has_kitchen: false,
      is_airy: false,
      is_bright: false,
      has_parking: false,
      has_moped_parking: false,
      has_elevator: false,
      is_furnished: false,
      has_washing_machine: false,
      has_air_conditioning: false,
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
      title_i18n: {},
      description_i18n: {},
      meta_title: '',
      meta_description: '',
      url_slug: '',
      is_archived: false,
    } as any;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isAILoading, setIsAILoading] = useState(false);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<any[]>([]);
  const [showImageManager, setShowImageManager] = useState(false);
  const [coordinatePaste, setCoordinatePaste] = useState('');
  const [imageUrlsText, setImageUrlsText] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [wardsReference, setWardsReference] = useState<any[]>([]);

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
        rented_until: (property as any).rented_until ? new Date((property as any).rented_until).toISOString() : null,
        is_serviced: property.is_serviced || false,
        has_balcony: property.has_balcony || false,
        has_pool: property.has_pool || false,
        has_gym: property.has_gym || false,
        has_tv: property.has_tv || false,
        has_kitchen: property.has_kitchen ?? false,
        is_airy: property.is_airy || false,
        is_bright: property.is_bright || false,
        has_parking: property.has_parking || false,
        has_moped_parking: (property as any).has_moped_parking || false,
        has_elevator: property.has_elevator || false,
        is_furnished: property.is_furnished ?? false,
        has_washing_machine: property.has_washing_machine || false,
        has_air_conditioning: property.has_air_conditioning ?? false,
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
        title_i18n: (property as any).title_i18n || {},
        description_i18n: (property as any).description_i18n || {},
        meta_title: (property as any).meta_title || '',
        meta_description: (property as any).meta_description || '',
        url_slug: (property as any).url_slug || '',
        is_archived: (property as any).is_archived || false,
      } as any);
      setExistingImages(property.property_images || []);
    }
  }, [property]);

  useEffect(() => {
    const fetchWards = async () => {
      const { data, error } = await supabase.from('wards_reference').select('*');
      if (!error && data) setWardsReference(data);
    };
    fetchWards();
  }, []);

  useEffect(() => {
    // Auto-ward detection logic temporarily deactivated per user request
    /*
    if (formData.address && formData.address.length > 5 && !formData.ward) {
      const addr = formData.address.toLowerCase();
      const match = wardsReference.find(w =>
        w.city === formData.city &&
        w.search_keywords.some((k: string) => addr.includes(k.toLowerCase()))
      );
      if (match) {
        setFormData(prev => ({ ...prev, ward: match.ward_name }));
        toast({ title: "Ward Detected", description: `Automatically matched to ${match.ward_name}` });
      }
    }
    */
  }, [formData.address, formData.city, wardsReference]);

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
    if (name === 'status') {
      if (value !== 'available_from') newFormData.available_from = null;
      if (value !== 'rented') newFormData.rented_until = null;
    }
    setFormData(newFormData);
  };

  const handleDateChange = (name: string, date: Date | undefined) => {
    setFormData(prev => ({ ...prev, [name]: date ? date.toISOString() : null }));
  };

  const handleAIExtract = async () => {
    if (!formData.description) {
      toast({ title: "Description required", description: "Please enter a description for the AI to analyze.", variant: "destructive" });
      return;
    }
    setIsAILoading(true);
    console.log("Invoking AI Feature Extract with content:", formData.description?.substring(0, 100) + "...");

    try {
      // Create a timeout promise
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("AI operation timed out (45s). Please check your internet or retry.")), 45000)
      );

      const invokePromise = (async () => {
        console.log("Supabase Client URL:", (supabase as any).supabaseUrl);
        const result = await supabase.functions.invoke('admin-ai-helper', {
          body: { action: 'extract-features', content: formData.description }
        });
        console.log("Supabase Invoke raw result:", result);
        return result;
      })();

      const { data, error }: any = await Promise.race([invokePromise, timeoutPromise]);

      if (error) {
        console.error("AI Extraction Error Object:", JSON.stringify(error, null, 2));
        throw error;
      }
      console.log("AI Extraction Data Received:", data);
      if (data.error) throw new Error(data.error);

      setFormData(prev => ({ ...prev, ...data }));
      toast({ title: "Features Extracted", description: "Amenities and property details have been updated." });
    } catch (err: any) {
      console.error("AI Extraction Final Error Catch:", err);
      toast({
        title: "AI Extraction Failed",
        description: err.message || "Unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setIsAILoading(false);
    }
  };

  const handleAITranslate = async () => {
    if (!formData.title || !formData.description) {
      toast({ title: "Content required", description: "Please provide both title and description.", variant: "destructive" });
      return;
    }
    setIsAILoading(true);
    console.log("Invoking AI Translation...");
    try {
      // Create a timeout promise
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("AI operation timed out (45s).")), 45000)
      );

      const invokePromise = supabase.functions.invoke('admin-ai-helper', {
        body: { action: 'translate-content', title: formData.title, content: formData.description }
      });

      const { data, error }: any = await Promise.race([invokePromise, timeoutPromise]);

      if (error) {
        console.error("AI Translation Edge Function Error:", error);
        throw error;
      }
      console.log("AI Translation Data Received:", data);
      if (data.error) throw new Error(data.error);

      const updatedData = { ...data };
      if (data.title_i18n && data.title_i18n.en) {
        updatedData.title = data.title_i18n.en;
      }
      if (data.description_i18n && data.description_i18n.en) {
        updatedData.description = data.description_i18n.en;
      }

      setFormData(prev => ({ ...prev, ...updatedData }));
      toast({ title: "Translations Generated", description: "Content translated and English refined." });
    } catch (err: any) {
      console.error("AI Translation Detailed Error:", err);
      toast({
        title: "Translation Failed",
        description: err.message || "Unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setIsAILoading(false);
    }
  };

  const handleAIGenerateSEO = async () => {
    if (!formData.title || !formData.description) {
      toast({ title: "Content required", description: "Please provide both title and description first.", variant: "destructive" });
      return;
    }
    setIsAILoading(true);
    try {
      const { data: seoData } = await supabase.from('seo_knowledge').select('*').limit(1).single();

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("AI operation timed out.")), 30000)
      );

      const invokePromise = supabase.functions.invoke('admin-ai-helper', {
        body: { 
          action: 'generate-seo', 
          title: formData.title, 
          content: formData.description,
          seo_context: seoData || {}
        }
      });

      const { data, error }: any = await Promise.race([invokePromise, timeoutPromise]);
      if (error) throw error;
      if (data.error) throw new Error(data.error);

      setFormData(prev => ({ 
        ...prev, 
        url_slug: data.url_slug || prev.url_slug,
        meta_title: data.meta_title || prev.meta_title,
        meta_description: data.meta_description || prev.meta_description
      }));
      toast({ title: "SEO Generated", description: "Meta title, description, and slug optimized." });
    } catch (err: any) {
      console.error("AI SEO Error:", err);
      toast({ title: "SEO Generation Failed", description: err.message || "Unknown error occurred", variant: "destructive" });
    } finally {
      setIsAILoading(false);
    }
  };

  const handleAITest = async () => {
    setIsAILoading(true);
    console.log("Testing AI Connection (ping)...");
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Ping timed out (15s)")), 15000)
      );

      const invokePromise = supabase.functions.invoke('admin-ai-helper', {
        body: { action: 'ping' }
      });

      const { data, error }: any = await Promise.race([invokePromise, timeoutPromise]);
      if (error) throw error;
      console.log("AI Test Response:", data);
      toast({ title: "AI Connection Success", description: `Reachable: ${data.timestamp}` });
    } catch (err: any) {
      console.error("AI Test Connection Failed:", err);
      toast({
        title: "AI Connection Failed",
        description: "Edge Function is not reachable or timed out.",
        variant: "destructive"
      });
    } finally {
      setIsAILoading(false);
    }
  };

  const generateSlug = () => {
    if (!formData.title) return;
    const slug = formData.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setFormData(prev => ({ ...prev, url_slug: slug }));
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

      if (imageUrlsText.trim() && propertyId) {
        const urls = imageUrlsText.split('\n').map(u => u.trim()).filter(Boolean);
        let currentMaxOrder = imageFiles.length + existingImages.length;
        for (const url of urls) {
          await supabase.from('property_images').insert({ property_id: propertyId, image_url: url, alt_text: formData.title, sort_order: currentMaxOrder });
          currentMaxOrder++;
        }
      }

      if (videoFile && propertyId) {
        const fileExt = videoFile.name.split('.').pop();
        const fileName = `${propertyId}/video-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('property-videos').upload(fileName, videoFile);
        if (uploadError) throw uploadError;
        const { data: { publicUrl } } = supabase.storage.from('property-videos').getPublicUrl(fileName);
        
        let finalVideoUrl = formData.video_url || '';
        finalVideoUrl = finalVideoUrl ? `${finalVideoUrl}\n${publicUrl}` : publicUrl;
        
        await supabase.from('properties').update({ video_url: finalVideoUrl }).eq('id', propertyId);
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
              <CardTitle className="flex items-center gap-2">
                {property ? 'Edit Property' : 'Add New Property'}
                {(property as any)?.is_featured && <Sparkles className="w-5 h-5 text-yellow-500 fill-yellow-500" />}
              </CardTitle>
              <CardDescription>Fill in all the details for the property listing.</CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="general" className="w-full">
            <TabsList className="grid grid-cols-3 mb-8 bg-muted/50 p-1">
              <TabsTrigger value="general" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Globe className="w-4 h-4 mr-2" /> General
              </TabsTrigger>
              <TabsTrigger value="multilingual" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Languages className="w-4 h-4 mr-2" /> AI & Multilingual
              </TabsTrigger>
              <TabsTrigger value="seo" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <BarChart className="w-4 h-4 mr-2" /> SEO Panel
              </TabsTrigger>
            </TabsList>

            <form onSubmit={handleSubmit} className="space-y-6">
              <TabsContent value="general" className="space-y-6 mt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <Label htmlFor="title">Property Title *</Label>
                    <Input id="title" name="title" value={formData.title || ''} onChange={handleInputChange} required className="bg-background/50" />
                  </div>
                  <div className="md:col-span-2">
                    <div className="flex justify-between items-center mb-1">
                      <Label htmlFor="description">Description</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleAIExtract}
                        disabled={isAILoading}
                        className="h-8 text-[10px] text-primary hover:text-primary-foreground hover:bg-primary gap-1 border border-primary/20 bg-primary/5"
                        title="Extract amenities from description"
                      >
                        {isAILoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                        {isAILoading ? "Extracting..." : "AI Feature Extract"}
                      </Button>
                      <Button
                        type="button"
                        variant="link"
                        onClick={handleAITest}
                        disabled={isAILoading}
                        className="h-8 text-[9px] text-muted-foreground p-0"
                      >
                        Test AI Connection
                      </Button>
                    </div>
                    <Textarea id="description" name="description" value={formData.description || ''} onChange={handleInputChange} rows={3} className="bg-background/50" />
                  </div>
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
                    <Select name="status" value={formData.status || ''} onValueChange={(value) => handleSelectChange('status', value)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="available">Available Now</SelectItem>
                        <SelectItem value="available_from">Available From</SelectItem>
                        <SelectItem value="reserved">Under Offer (Reserved)</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="rented">Rented</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.status === 'available_from' && (
                    <div className="md:col-span-2">
                      <Label>Available From Date</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start text-left font-normal border-primary/20">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {formData.available_from ? format(new Date(formData.available_from), "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar mode="single" selected={formData.available_from ? new Date(formData.available_from) : undefined} onSelect={(date) => handleDateChange('available_from', date)} disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))} initialFocus />
                        </PopoverContent>
                      </Popover>
                    </div>
                  )}

                  {formData.status === 'rented' && (
                    <div className="md:col-span-2">
                      <Label>Lease End Date (Estimated)</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="w-full justify-start text-left font-normal border-[#C5A065]/20">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {formData.rented_until ? format(new Date(formData.rented_until), "PPP") : <span>Pick end date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar mode="single" selected={formData.rented_until ? new Date(formData.rented_until) : undefined} onSelect={(date) => handleDateChange('rented_until', date)} initialFocus />
                        </PopoverContent>
                      </Popover>
                      <p className="text-[10px] text-muted-foreground mt-1 italic">Used to remind you to contact the landlord before the lease ends.</p>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="wifi_speed">WiFi Speed</Label>
                    <Select name="wifi_speed" value={formData.wifi_speed || 'normal'} onValueChange={(value) => handleSelectChange('wifi_speed', value)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="fast">Fast (50-100Mbps)</SelectItem>
                        <SelectItem value="fiber">Fiber (100Mbps+)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="workspace_type">Workspace Type</Label>
                    <Select name="workspace_type" value={formData.workspace_type || 'none'} onValueChange={(value) => handleSelectChange('workspace_type', value)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No dedicated workspace</SelectItem>
                        <SelectItem value="simple_desk">Simple Desk</SelectItem>
                        <SelectItem value="ergonomic_setup">Ergonomic Setup</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="video_url">Walkthrough Video URLs (One per line, YouTube/Vimeo/Direct Link)</Label>
                    <Textarea id="video_url" name="video_url" value={formData.video_url || ''} onChange={handleInputChange} placeholder="https://www.youtube.com/watch?v=...&#10;https://vimeo.com/..." className="bg-background/50" rows={3} />
                    <div className="mt-2">
                      <Label htmlFor="video-upload" className="text-xs text-muted-foreground mb-1 block">Or Upload Video File</Label>
                      <Input id="video-upload" type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} className="bg-background/50 text-xs w-full lg:w-1/2" />
                      {videoFile && <p className="text-xs mt-1 text-primary">Selected: {videoFile.name}</p>}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="notes_private">Private Admin Notes</Label>
                    <Textarea id="notes_private" name="notes_private" value={formData.notes_private || ''} onChange={handleInputChange} rows={2} placeholder="Owner contact details, negotiation notes..." className="bg-background/50 text-xs" />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-[#C5A065]/10">
                  <h4 className="text-sm font-semibold flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" /> Amenities & Features</h4>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="flex items-center space-x-2"><Checkbox id="is_serviced" checked={!!formData.is_serviced} onCheckedChange={(checked) => handleCheckboxChange('is_serviced', checked as boolean)} /><Label htmlFor="is_serviced" className="text-xs cursor-pointer">Serviced Apartment</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_balcony" checked={!!formData.has_balcony} onCheckedChange={(checked) => handleCheckboxChange('has_balcony', checked as boolean)} /><Label htmlFor="has_balcony" className="text-xs cursor-pointer">Balcony</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_pool" checked={!!formData.has_pool} onCheckedChange={(checked) => handleCheckboxChange('has_pool', checked as boolean)} /><Label htmlFor="has_pool" className="text-xs cursor-pointer">Pool</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_gym" checked={!!formData.has_gym} onCheckedChange={(checked) => handleCheckboxChange('has_gym', checked as boolean)} /><Label htmlFor="has_gym" className="text-xs cursor-pointer">Gym</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_tv" checked={!!formData.has_tv} onCheckedChange={(checked) => handleCheckboxChange('has_tv', checked as boolean)} /><Label htmlFor="has_tv" className="text-xs cursor-pointer">TV</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_kitchen" checked={!!formData.has_kitchen} onCheckedChange={(checked) => handleCheckboxChange('has_kitchen', checked as boolean)} /><Label htmlFor="has_kitchen" className="text-xs cursor-pointer">Kitchen</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="is_airy" checked={!!formData.is_airy} onCheckedChange={(checked) => handleCheckboxChange('is_airy', checked as boolean)} /><Label htmlFor="is_airy" className="text-xs cursor-pointer">Airy</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="is_bright" checked={!!formData.is_bright} onCheckedChange={(checked) => handleCheckboxChange('is_bright', checked as boolean)} /><Label htmlFor="is_bright" className="text-xs cursor-pointer">Bright</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_parking" checked={!!formData.has_parking} onCheckedChange={(checked) => handleCheckboxChange('has_parking', checked as boolean)} /><Label htmlFor="has_parking" className="text-xs cursor-pointer">Car Parking</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_moped_parking" checked={!!formData.has_moped_parking} onCheckedChange={(checked) => handleCheckboxChange('has_moped_parking', checked as boolean)} /><Label htmlFor="has_moped_parking" className="text-xs cursor-pointer">Moped Parking</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_elevator" checked={!!formData.has_elevator} onCheckedChange={(checked) => handleCheckboxChange('has_elevator', checked as boolean)} /><Label htmlFor="has_elevator" className="text-xs cursor-pointer">Elevator</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="is_furnished" checked={!!formData.is_furnished} onCheckedChange={(checked) => handleCheckboxChange('is_furnished', checked as boolean)} /><Label htmlFor="is_furnished" className="text-xs cursor-pointer">Furnished</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_washing_machine" checked={!!formData.has_washing_machine} onCheckedChange={(checked) => handleCheckboxChange('has_washing_machine', checked as boolean)} /><Label htmlFor="has_washing_machine" className="text-xs cursor-pointer">Washing Machine</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="has_air_conditioning" checked={!!formData.has_air_conditioning} onCheckedChange={(checked) => handleCheckboxChange('has_air_conditioning', checked as boolean)} /><Label htmlFor="has_air_conditioning" className="text-xs cursor-pointer">Air Conditioning</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="is_pet_friendly" checked={!!formData.is_pet_friendly} onCheckedChange={(checked) => handleCheckboxChange('is_pet_friendly', checked as boolean)} /><Label htmlFor="is_pet_friendly" className="text-xs cursor-pointer">Pet Friendly</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="is_beachfront" checked={!!formData.is_beachfront} onCheckedChange={(checked) => handleCheckboxChange('is_beachfront', checked as boolean)} /><Label htmlFor="is_beachfront" className="text-xs cursor-pointer">Beachfront</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="is_riverfront" checked={!!formData.is_riverfront} onCheckedChange={(checked) => handleCheckboxChange('is_riverfront', checked as boolean)} /><Label htmlFor="is_riverfront" className="text-xs cursor-pointer">Riverfront</Label></div>
                    <div className="flex items-center space-x-2"><Checkbox id="is_featured" checked={!!formData.is_featured} onCheckedChange={(checked) => handleCheckboxChange('is_featured', checked as boolean)} /><Label htmlFor="is_featured" className="text-xs cursor-pointer font-bold text-primary">Featured Listing</Label></div>
                  </div>
                </div>

                <div className="pt-6 border-t border-[#C5A065]/10">
                  <div className="flex items-center justify-between mb-4">
                    <Label className="text-sm font-semibold flex items-center gap-2"><ImageIcon className="w-4 h-4 text-primary" /> Property Images</Label>
                    {property && (
                      <Button type="button" variant="outline" size="sm" onClick={() => setShowImageManager(true)} className="h-8 text-xs">
                        Manage Existing Images ({existingImages.length})
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center justify-center w-full">
                    <label htmlFor="image-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-primary/20 rounded-lg cursor-pointer bg-primary/5 hover:bg-primary/10 transition-colors">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-3 text-primary/60" />
                        <p className="mb-2 text-sm text-foreground/80"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                        <p className="text-xs text-muted-foreground">PNG, JPG or WebP (Max 10 images)</p>
                      </div>
                      <input id="image-upload" type="file" className="hidden" multiple accept="image/*" onChange={handleImageFileChange} />
                    </label>
                  </div>

                  <div className="md:col-span-2 mt-4">
                    <Label htmlFor="imageUrlsText">Or Add Image URLs (One per line)</Label>
                    <Textarea id="imageUrlsText" value={imageUrlsText} onChange={(e) => setImageUrlsText(e.target.value)} placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.jpg" className="bg-background/50 text-xs" rows={3} />
                  </div>

                  {imageFiles.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Array.from(imageFiles).map((file, idx) => (
                        <div key={idx} className="relative aspect-video rounded-md overflow-hidden border border-border bg-muted">
                          <img src={URL.createObjectURL(file)} alt="Preview" className="w-full h-full object-cover" />
                          <div className="absolute top-1 right-1 bg-black/50 text-white text-[10px] px-1 rounded">New</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="multilingual" className="space-y-6 mt-0">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="text-lg font-medium">Multilingual Content</h3>
                    <p className="text-sm text-muted-foreground">Manage property details in all supported languages.</p>
                  </div>
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={handleAITranslate}
                    disabled={isAILoading}
                    className="gap-2 bg-primary/90 hover:bg-primary shadow-sm"
                  >
                    {isAILoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
                    {isAILoading ? "Generating..." : "AI Generate All Translations"}
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-8">
                  {['vi', 'en', 'ru', 'ko', 'zh', 'ja', 'fr', 'de', 'es'].map((lang) => (
                    <Card key={lang} className="border border-[#C5A065]/20 bg-muted/30">
                      <CardHeader className="py-3 px-4 flex flex-row items-center gap-2 space-y-0">
                        <Globe className="w-4 h-4 text-primary/70" />
                        <CardTitle className="text-sm uppercase font-bold">{lang === 'vi' ? 'Vietnamese' : lang === 'en' ? 'English' : lang === 'ru' ? 'Russian' : lang === 'ko' ? 'Korean' : lang === 'zh' ? 'Chinese' : lang === 'ja' ? 'Japanese' : lang === 'fr' ? 'French' : lang === 'de' ? 'German' : 'Spanish'} ({lang})</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 space-y-3">
                        <div>
                          <Label className="text-[10px] uppercase text-muted-foreground mb-1 block">Title ({lang})</Label>
                          <Input
                            value={(formData.title_i18n as any)?.[lang] || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              title_i18n: { ...(prev.title_i18n as any), [lang]: e.target.value }
                            }))}
                            placeholder={`Title in ${lang}...`}
                            className="h-9 text-sm bg-background/50"
                          />
                        </div>
                        <div>
                          <Label className="text-[10px] uppercase text-muted-foreground mb-1 block">Description ({lang})</Label>
                          <Textarea
                            value={(formData.description_i18n as any)?.[lang] || ''}
                            onChange={(e) => setFormData(prev => ({
                              ...prev,
                              description_i18n: { ...(prev.description_i18n as any), [lang]: e.target.value }
                            }))}
                            placeholder={`Description in ${lang}...`}
                            rows={3}
                            className="text-sm bg-background/50 resize-none"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="seo" className="space-y-6 mt-0">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium">Search Engine Optimization</h3>
                    <p className="text-sm text-muted-foreground">Optimize how this property appears on Google and in the address bar.</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <Label htmlFor="url_slug">URL Slug (Friendly URL)</Label>
                      <div className="flex gap-2">
                        <Button type="button" variant="ghost" size="sm" onClick={generateSlug} className="h-7 text-[10px] text-muted-foreground gap-1">
                          Auto Generate Slug
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={handleAIGenerateSEO} disabled={isAILoading} className="h-7 text-[10px] text-primary gap-1 border-primary/20 bg-primary/5">
                          {isAILoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />} AI Generate SEO
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                      <span>vietstay.app/property/</span>
                      <span className="font-bold text-primary">{formData.url_slug || 'your-luxury-villa'}</span>
                    </div>
                    <Input id="url_slug" name="url_slug" value={formData.url_slug || ''} onChange={handleInputChange} placeholder="luxury-modern-villa-my-khe" className="bg-background/50 font-mono text-sm" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="meta_title">Meta Title (SEO Title)</Label>
                    <Input id="meta_title" name="meta_title" value={formData.meta_title || ''} onChange={handleInputChange} placeholder="Luxury 2BR Villa with Pool | Da Nang Dream Rentals" className="bg-background/50" />
                    <p className="text-[10px] text-muted-foreground">Recommended: 50-60 characters.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="meta_description">Meta Description</Label>
                    <Textarea id="meta_description" name="meta_description" value={formData.meta_description || ''} onChange={handleInputChange} rows={3} placeholder="Book this stunning modern villa in My Khe, Da Nang. Features 2 large bedrooms, private pool, and 100Mbps fiber internet..." className="bg-background/50" />
                    <p className="text-[10px] text-muted-foreground">Recommended: 150-160 characters.</p>
                  </div>

                  <div className="pt-4 border-t border-[#C5A065]/10">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is_archived"
                        checked={!!formData.is_archived}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_archived: !!checked }))}
                      />
                      <div className="grid gap-1.5 leading-none">
                        <Label htmlFor="is_archived" className="text-sm font-medium leading-none cursor-pointer">Archive Property</Label>
                        <p className="text-xs text-muted-foreground">Property will be hidden from public search but preserved for future reactivation.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <div className="flex justify-end space-x-4 pt-8 border-t border-[#C5A065]/20 mt-8">
                <Button type="button" variant="outline" onClick={onClose} className="border-primary/20 hover:bg-muted/50">Cancel</Button>
                <Button type="submit" disabled={isLoading} className="bg-primary hover:bg-primary/90 min-w-[140px]">
                  {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{property ? 'Updating...' : 'Creating...'}</> : (property ? 'Update Property' : 'Create Property')}
                </Button>
              </div>
            </form>
          </Tabs>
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
