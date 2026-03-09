import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { 
  Upload, 
  Trash2, 
  Move, 
  Image as ImageIcon, 
  Loader2, 
  X,
  GripVertical
} from 'lucide-react';

interface PropertyImage {
  id: string;
  image_url: string;
  alt_text: string | null;
  sort_order: number;
}

interface PropertyImageManagerProps {
  isOpen: boolean;
  onClose: () => void;
  propertyId: string;
  images: PropertyImage[];
  onImagesUpdate: () => void;
}

const PropertyImageManager: React.FC<PropertyImageManagerProps> = ({
  isOpen,
  onClose,
  propertyId,
  images,
  onImagesUpdate
}) => {
  const [uploading, setUploading] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Check file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`File ${file.name} is too large. Maximum size is 5MB.`);
          continue;
        }

        // Check file type
        if (!file.type.startsWith('image/')) {
          toast.error(`File ${file.name} is not an image.`);
          continue;
        }

        // Generate unique filename
        const fileExt = file.name.split('.').pop();
        const fileName = `${propertyId}/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('property-images')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('property-images')
          .getPublicUrl(fileName);

        // Insert into property_images table
        const { error: dbError } = await supabase
          .from('property_images')
          .insert({
            property_id: propertyId,
            image_url: publicUrl,
            alt_text: `Property image ${images.length + i + 1}`,
            sort_order: images.length + i
          });

        if (dbError) throw dbError;
      }

      toast.success(`Uploaded ${files.length} image(s) successfully`);
      onImagesUpdate();
    } catch (error) {
      console.error('Error uploading images:', error);
      toast.error('Failed to upload images. Please try again.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteImage = async (imageId: string, imageUrl: string) => {
    if (!confirm('Are you sure you want to delete this image?')) return;

    try {
      // Extract file path from URL
      const urlParts = imageUrl.split('/');
      const fileName = urlParts[urlParts.length - 1];
      const folderPath = urlParts[urlParts.length - 2];
      const filePath = `${folderPath}/${fileName}`;

      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('property-images')
        .remove([filePath]);

      if (storageError) {
        console.error('Storage deletion error:', storageError);
      }

      // Delete from database
      const { error: dbError } = await supabase
        .from('property_images')
        .delete()
        .eq('id', imageId);

      if (dbError) throw dbError;

      toast.success('Image deleted successfully');
      onImagesUpdate();
    } catch (error) {
      console.error('Error deleting image:', error);
      toast.error('Failed to delete image. Please try again.');
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      return;
    }

    try {
      // Create new order for images
      const reorderedImages = [...images];
      const [draggedItem] = reorderedImages.splice(draggedIndex, 1);
      reorderedImages.splice(dropIndex, 0, draggedItem);

      // Update sort orders in database
      const updates = reorderedImages.map((img, index) => ({
        id: img.id,
        sort_order: index
      }));

      for (const update of updates) {
        const { error } = await supabase
          .from('property_images')
          .update({ sort_order: update.sort_order })
          .eq('id', update.id);

        if (error) throw error;
      }

      toast.success('Image order updated');
      onImagesUpdate();
    } catch (error) {
      console.error('Error reordering images:', error);
      toast.error('Failed to reorder images. Please try again.');
    } finally {
      setDraggedIndex(null);
    }
  };

  const updateAltText = async (imageId: string, altText: string) => {
    try {
      const { error } = await supabase
        .from('property_images')
        .update({ alt_text: altText })
        .eq('id', imageId);

      if (error) throw error;

      toast.success('Alt text updated');
      onImagesUpdate();
    } catch (error) {
      console.error('Error updating alt text:', error);
      toast.error('Failed to update alt text');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5" />
            Manage Property Images
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Upload Section */}
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="space-y-4">
              <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <Upload className="w-6 h-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Upload Images</h3>
                <p className="text-sm text-muted-foreground">
                  Select multiple images (JPG, PNG, WebP). Max 5MB per image.
                </p>
              </div>
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="gap-2"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Choose Images
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Images Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-foreground">
                Current Images ({images.length})
              </h3>
              {images.length > 1 && (
                <p className="text-sm text-muted-foreground">
                  Drag to reorder images
                </p>
              )}
            </div>

            {images.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ImageIcon className="mx-auto w-12 h-12 mb-4" />
                <p>No images uploaded yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {images.map((image, index) => (
                  <Card
                    key={image.id}
                    className={`transition-all ${
                      draggedIndex === index ? 'opacity-50' : ''
                    }`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, index)}
                  >
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="relative">
                          <img
                            src={image.image_url}
                            alt={image.alt_text || `Property image ${index + 1}`}
                            className="w-full h-40 object-cover rounded-lg"
                          />
                          <div className="absolute top-2 left-2 bg-background/80 backdrop-blur-sm rounded px-2 py-1 text-xs font-medium">
                            #{index + 1}
                          </div>
                          <div className="absolute top-2 right-2 flex gap-1">
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-8 w-8 p-0"
                              onClick={() => handleDeleteImage(image.id, image.image_url)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                          <div className="absolute bottom-2 left-2 cursor-move bg-background/80 backdrop-blur-sm rounded p-1">
                            <GripVertical className="w-4 h-4" />
                          </div>
                        </div>
                        
                        <div>
                          <Label className="text-sm">Alt Text (for SEO)</Label>
                          <Input
                            value={image.alt_text || ''}
                            onChange={(e) => updateAltText(image.id, e.target.value)}
                            placeholder={`Property image ${index + 1}`}
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={onClose}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PropertyImageManager;