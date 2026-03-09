import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, MessageCircle, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Property {
  id: string;
  title: string;
  address: string;
}

interface ViewingRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: Property;
}

const ViewingRequestModal: React.FC<ViewingRequestModalProps> = ({ isOpen, onClose, property }) => {
  const { user } = useAuth();
  const [preferredDate, setPreferredDate] = useState<Date>();
  const [preferredTime, setPreferredTime] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fullName || !email) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!user) {
      toast.error('You must be logged in to request a viewing');
      return;
    }

    setIsSubmitting(true);

    try {
      // Submit viewing request as an inquiry with special type
      const { error } = await supabase.from('inquiries').insert({
        full_name: fullName,
        email,
        phone_number: phoneNumber,
        property_id: property.id,
        message: `VIEWING REQUEST\n        \nPreferred Date: ${preferredDate ? format(preferredDate, 'PPP') : 'Not specified'}\nPreferred Time: ${preferredTime || 'Not specified'}\n\nAdditional Message: ${message}`,
        status: 'new',
        user_id: user.id
      });

      if (error) throw error;

      // Generate WhatsApp message
      const whatsappMessage = `New Viewing Request - VietStay\n\nProperty: ${property.title}\nAddress: ${property.address}\n\nClient Details:\n• Name: ${fullName}\n• Email: ${email}\n• Phone: ${phoneNumber}\n\nPreferred Viewing:\n• Date: ${preferredDate ? format(preferredDate, 'PPP') : 'Flexible'}\n• Time: ${preferredTime || 'Flexible'}\n\nMessage: ${message}`;

      const whatsappNumber = "+84777803109"; // Replace with actual number
      const encodedMessage = encodeURIComponent(whatsappMessage);
      
      toast.success('Viewing request submitted! Our team will contact you within 2 hours.');
      
      // Auto-open WhatsApp for immediate agency notification
      setTimeout(() => {
        window.open(`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodedMessage}`, '_blank');
      }, 1000);

      onClose();
    } catch (error: any) {
      toast.error('Failed to submit viewing request. Please try again.');
      console.error('Error submitting viewing request:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setPreferredDate(undefined);
    setPreferredTime('');
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setMessage('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-primary" />
            Request Property Viewing
          </DialogTitle>
          <DialogDescription>
            Fill out the form below to request a viewing for this property.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-muted/50 p-3 rounded-lg text-sm">
            <div className="font-medium">{property.title}</div>
            <div className="text-muted-foreground">{property.address}</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="fullName">Full Name *</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="phoneNumber">Phone Number</Label>
            <Input
              id="phoneNumber"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+84..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Preferred Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !preferredDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {preferredDate ? format(preferredDate, "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={preferredDate}
                    onSelect={setPreferredDate}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            <div>
              <Label htmlFor="preferredTime">Preferred Time</Label>
              <select
                id="preferredTime"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Any time</option>
                <option value="9:00 AM">9:00 AM</option>
                <option value="10:00 AM">10:00 AM</option>
                <option value="11:00 AM">11:00 AM</option>
                <option value="1:00 PM">1:00 PM</option>
                <option value="2:00 PM">2:00 PM</option>
                <option value="3:00 PM">3:00 PM</option>
                <option value="4:00 PM">4:00 PM</option>
                <option value="5:00 PM">5:00 PM</option>
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="message">Additional Message</Label>
            <Textarea
              id="message"
              rows={3}
              placeholder="Any specific requirements or questions..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="gap-2">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  Request Viewing
                </>
              )}
            </Button>
          </div>
        </form>

        <div className="text-xs text-center text-muted-foreground border-t pt-3">
          Our team will contact you within 2 hours to confirm your viewing appointment
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ViewingRequestModal;