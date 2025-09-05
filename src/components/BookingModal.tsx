import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, MessageSquare } from 'lucide-react';
import type { User } from '@supabase/supabase-js';

interface Property {
  id: string;
  title: string;
}

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: Property;
  user: User;
}

const BookingModal: React.FC<BookingModalProps> = ({ isOpen, onClose, property, user }) => {
  const [profile, setProfile] = useState<any>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [formData, setFormData] = useState({ 
    viewingDate: '',
    viewingTime: '',
    message: '' 
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user) return;
      setLoadingProfile(true);
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        if (error) throw error;
        setProfile(data);
      } catch (error) {
        console.error("Error fetching user profile:", error);
        toast({ title: "Error fetching your profile", variant: "destructive" });
      } finally {
        setLoadingProfile(false);
      }
    };

    fetchUserProfile();
  }, [user, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const finalMessage = `Viewing request for "${property.title}" on ${formData.viewingDate} at ${formData.viewingTime}.\n\nAdditional notes: ${formData.message}`;

    try {
      const { error } = await supabase.from('inquiries').insert([{
        property_id: property.id,
        user_id: user.id,
        full_name: profile?.full_name,
        email: user.email,
        phone_number: profile?.phone_number,
        message: finalMessage,
        status: 'new',
      }]);

      if (error) throw error;

      toast({
        title: "Inquiry Sent!",
        description: "Thank you for your interest. We will get back to you shortly.",
      });
      onClose();
    } catch (error) {
      console.error('Error submitting inquiry:', error);
      toast({
        title: "Submission Failed",
        description: "Could not submit your inquiry. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request a Viewing</DialogTitle>
          <DialogDescription>For: {property.title}</DialogDescription>
        </DialogHeader>
        
        {loadingProfile ? (
          <div className="flex justify-center items-center h-48">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Input defaultValue={profile?.full_name || ''} disabled placeholder="Full Name" />
                <Input defaultValue={user.email || ''} disabled placeholder="Email Address" />
                <Input defaultValue={profile?.phone_number || ''} disabled placeholder="Phone Number" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="viewingDate">Date</Label>
                <Input id="viewingDate" type="date" value={formData.viewingDate} onChange={e => setFormData({...formData, viewingDate: e.target.value})} required />
              </div>
              <div>
                <Label htmlFor="viewingTime">Time</Label>
                <Input id="viewingTime" type="time" value={formData.viewingTime} onChange={e => setFormData({...formData, viewingTime: e.target.value})} required />
              </div>
            </div>
            <div>
              <Label htmlFor="message">Additional Comments</Label>
              <Textarea id="message" placeholder="Any questions or specific needs?" value={formData.message} onChange={e => setFormData({...formData, message: e.target.value})} rows={3} />
            </div>
            <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MessageSquare className="mr-2 h-4 w-4" />} 
                    Send Inquiry
                </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BookingModal;
