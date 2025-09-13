import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, MessageCircle, DollarSign, Loader2 } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Property {
  id: string;
  title: string;
  address: string;
  monthly_rent_usd: number;
  monthly_rent_vnd: number;
  deposit_usd?: number;
  deposit_vnd?: number;
}

interface AgencyBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: Property;
}

const AgencyBookingModal: React.FC<AgencyBookingModalProps> = ({ isOpen, onClose, property }) => {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculateTotal = () => {
    if (!startDate || !endDate) return { usd: 0, vnd: 0, months: 0 };
    
    const days = differenceInDays(endDate, startDate);
    const months = Math.max(1, Math.round(days / 30)); // Minimum 1 month
    
    return {
      usd: property.monthly_rent_usd * months,
      vnd: property.monthly_rent_vnd * months,
      months
    };
  };

  const total = calculateTotal();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!startDate || !endDate || !fullName || !email) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!user) {
      toast.error('You must be logged in to make a booking request');
      return;
    }

    if (startDate >= endDate) {
      toast.error('End date must be after start date');
      return;
    }

    setIsSubmitting(true);

    try {
      // Submit booking request to database
      const { error: bookingError } = await supabase.from('bookings').insert({
        property_id: property.id,
        user_id: user.id,
        start_date: format(startDate, 'yyyy-MM-dd'),
        end_date: format(endDate, 'yyyy-MM-dd'),
        total_amount_usd: total.usd,
        total_amount_vnd: total.vnd,
        status: 'pending',
        notes: `Booking Request from Website\n        \nContact: ${fullName}\nEmail: ${email}\nPhone: ${phoneNumber}\n\nAdditional Notes: ${message}`
      });

      if (bookingError) throw bookingError;

      // Also create an inquiry for admin tracking
      const { error: inquiryError } = await supabase.from('inquiries').insert({
        full_name: fullName,
        email,
        phone_number: phoneNumber,
        property_id: property.id,
        message: `BOOKING REQUEST\n        \nStart Date: ${format(startDate, 'PPP')}\nEnd Date: ${format(endDate, 'PPP')}\nDuration: ${total.months} months\nTotal Cost: $${total.usd} USD (${total.vnd.toLocaleString()} VND)\n\nAdditional Message: ${message}`,
        status: 'new',
        user_id: user.id
      });

      if (inquiryError) throw inquiryError;

      // Generate WhatsApp message for immediate agency notification
      const whatsappMessage = `New Booking Request - VietStay\n\nProperty: ${property.title}\nAddress: ${property.address}\n\nClient Details:\n• Name: ${fullName}\n• Email: ${email}\n• Phone: ${phoneNumber}\n
Booking Details:\n• Start: ${format(startDate, 'PPP')}\n• End: ${format(endDate, 'PPP')}\n• Duration: ${total.months} months\n• Total: $${total.usd} USD\n• Deposit: $${property.deposit_usd || 'TBD'}\n
Message: ${message}\n
Please process this booking request and contact the client within 4 hours.`;

      const whatsappNumber = "+84777803109"; // Replace with actual number
      const encodedMessage = encodeURIComponent(whatsappMessage);
      
      toast.success('Booking request submitted! Our team will contact you within 4 hours to process your application.');
      
      // Auto-open WhatsApp for immediate agency notification
      setTimeout(() => {
        window.open(`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodedMessage}`, '_blank');
      }, 1000);

      onClose();
    } catch (error: any) {
      toast.error('Failed to submit booking request. Please try again.');
      console.error('Error submitting booking request:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setStartDate(undefined);
    setEndDate(undefined);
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
            <DollarSign className="w-5 h-5 text-primary" />
            Book Property
          </DialogTitle>
          <DialogDescription>
            Fill out the form below to submit a booking request for this property.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-muted/50 p-3 rounded-lg text-sm">
            <div className="font-medium">{property.title}</div>
            <div className="text-muted-foreground">${property.monthly_rent_usd}/month</div>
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
              <Label>Start Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !startDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            <div>
              <Label>End Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !endDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    disabled={(date) => date < new Date() || (startDate && date <= startDate)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {total.months > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Duration:</span>
                <span className="font-medium">{total.months} months</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Monthly rent:</span>
                <span>${property.monthly_rent_usd}</span>
              </div>
              <div className="flex justify-between font-semibold border-t pt-2">
                <span>Total:</span>
                <span className="text-primary">${total.usd}</span>
              </div>
              {property.deposit_usd && (
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Deposit (separate):</span>
                  <span>${property.deposit_usd}</span>
                </div>
              )}
            </div>
          )}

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
            <Button type="submit" disabled={isSubmitting || total.months === 0} className="gap-2">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <MessageCircle className="w-4 h-4" />
                  Submit Booking Request
                </>
              )}
            </Button>
          </div>
        </form>

        <div className="text-xs text-center text-muted-foreground border-t pt-3">
          Our team will review your application and contact you within 4 hours
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AgencyBookingModal;