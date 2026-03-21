import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CalendarIcon, MessageCircle, DollarSign, Loader2, Info, AlertCircle, CheckCircle2, MessageSquare } from 'lucide-react';
import { format, differenceInDays, addMonths, isBefore, startOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Property {
  id: string;
  title: string;
  address: string;
  monthly_rent_vnd: number;
  deposit_vnd?: number;
  min_rental_period?: number;
  available_from?: string;
}

interface AgencyBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: Property;
}

const AgencyBookingModal: React.FC<AgencyBookingModalProps> = ({ isOpen, onClose, property }) => {
  const { user, profile } = useAuth();
  const [startDate, setStartDate] = useState<Date>();
  const [durationMonths, setDurationMonths] = useState<number>(property.min_rental_period || 3);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  // Auto-fill logged in user data
  React.useEffect(() => {
    if (user && isOpen) {
      if (!email) setEmail(user.email || '');
      if (profile) {
        if (!fullName) setFullName(profile.full_name || '');
        if (!phoneNumber) setPhoneNumber(profile.phone_number || '');
      }
    }
  }, [user, profile, isOpen]);

  const totalVnd = property.monthly_rent_vnd * durationMonths;

  const calculateGap = () => {
    if (!startDate) return 0;
    const today = startOfDay(new Date());
    let availableDate = property.available_from ? startOfDay(new Date(property.available_from)) : today;
    
    if (isBefore(availableDate, today)) {
      availableDate = today;
    }
    
    return differenceInDays(startOfDay(startDate), availableDate);
  };
  
  const gapDays = calculateGap();
  const isLargeGap = gapDays > 14;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!startDate || !fullName || !email) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!user) {
      toast.error('You must be logged in to make an inquiry');
      return;
    }

    setIsSubmitting(true);

    try {
      // Calculate derived end date for logging
      const endDate = addMonths(startDate, durationMonths);
      // Only create an inquiry for admin tracking/concierge logic (Bypass broken bookings table)
      const gapWarningAdmin = isLargeGap ? `\n(⚠️ Warning: Start date is ${gapDays} days after availability)` : '';
      const gapWarningWA = isLargeGap ? `• ⚠️ Note: Requested start date has a ${gapDays}-day gap.\n` : '';

      const { error: inquiryError } = await supabase.from('inquiries').insert({
        full_name: fullName,
        email,
        phone_number: phoneNumber,
        property_id: property.id,
        message: `CONCIERGE BOOKING REQUEST\n\nStart Date: ${format(startDate, 'PPP')}${gapWarningAdmin}\nDuration: ${durationMonths} Months\nMove-in Cost (1st Mo + Dep): ${(totalVnd / durationMonths + (property.deposit_vnd || 0)).toLocaleString()} VND\n\nAdditional Message: ${message}`,
        status: 'new',
        user_id: user.id
      });

      if (inquiryError) throw inquiryError;

      setIsSubmitted(true);
      toast.success('Request received! Our concierge team will contact you shortly.');

    } catch (error: any) {
      toast.error('Failed to submit booking request. Please try again.');
      console.error('Error submitting booking request:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsAppClick = () => {
    const whatsappMessage = `New Concierge Booking Request - VietStay\n\nProperty: ${property.title}\nAddress: ${property.address}\n\nClient Details:\n• Name: ${fullName}\n• Email: ${email}\n• Phone: ${phoneNumber}\n\nBooking Details:\n• Start: ${startDate ? format(startDate, 'PPP') : 'TBD'}\n• Duration: ${durationMonths} months\n• 1st Month Rent: ${property.monthly_rent_vnd.toLocaleString()} VND\n• Deposit: ${property.deposit_vnd?.toLocaleString() || 'TBD'} VND\n\nMessage: ${message}`;
    const whatsappNumber = "+84777803109";
    const encodedMessage = encodeURIComponent(whatsappMessage);
    window.open(`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodedMessage}`, '_blank');
  };

  const handleZaloClick = () => {
    const zaloNumber = "0777803109";
    window.open(`https://zalo.me/${zaloNumber.replace(/[^0-9]/g, '')}`, '_blank');
  };

  const resetForm = () => {
    setStartDate(undefined);
    setDurationMonths(property.min_rental_period || 3);
    setFullName(profile?.full_name || '');
    setEmail(user?.email || '');
    setPhoneNumber(profile?.phone_number || '');
    setMessage('');
  };

  const handleClose = () => {
    if (isSubmitted) {
      setTimeout(() => {
        setIsSubmitted(false);
        resetForm();
      }, 200);
    } else {
      resetForm();
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-primary" />
            Inquire & Secure
          </DialogTitle>
          <DialogDescription>
            Secure this property or request our concierge to negotiate constraints on your behalf.
          </DialogDescription>
        </DialogHeader>

        {isSubmitted ? (
          <div className="py-8 flex flex-col items-center text-center space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-green-100 p-3 rounded-full">
              <CheckCircle2 className="w-12 h-12 text-green-600" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">Request Received!</h3>
              <p className="text-muted-foreground">
                Your concierge request for <strong>{property.title}</strong> has been saved. 
                Our team will contact you shortly via email to begin negotiations.
              </p>
            </div>

            <div className="w-full space-y-3 pt-4">
              <p className="text-sm font-medium text-muted-foreground">Want an instant response? Chat with us now:</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Button 
                  onClick={handleWhatsAppClick}
                  className="bg-[#25D366] hover:bg-[#128C7E] text-white border-none gap-2 py-6"
                >
                  <MessageCircle className="w-5 h-5" />
                  WhatsApp
                  {profile?.preferred_language !== 'vn' && (
                    <span className="absolute -top-2 -right-2 bg-amber-500 text-[10px] px-1.5 py-0.5 rounded-full animate-bounce">Suggested</span>
                  )}
                </Button>
                
                <Button 
                  onClick={handleZaloClick}
                  className={cn(
                    "relative bg-[#0068FF] hover:bg-[#0052cc] text-white border-none gap-2 py-6",
                    profile?.preferred_language === 'vn' && "ring-2 ring-offset-2 ring-[#0068FF]"
                  )}
                >
                  <MessageSquare className="w-5 h-5" />
                  Zalo
                  {profile?.preferred_language === 'vn' && (
                    <span className="absolute -top-2 -right-2 bg-amber-500 text-[10px] px-1.5 py-0.5 rounded-full animate-bounce">Suggested</span>
                  )}
                </Button>
              </div>
              
              <Button variant="ghost" className="w-full mt-4" onClick={handleClose}>
                Close and wait for email
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="bg-muted/50 p-3 rounded-lg text-sm">
              <div className="font-medium">{property.title}</div>
              <div className="text-muted-foreground">{property.monthly_rent_vnd.toLocaleString()} VND/month</div>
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
                <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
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
                      onSelect={(date) => {
                        setStartDate(date);
                        setIsCalendarOpen(false);
                      }}
                      disabled={(date) => {
                        const today = startOfDay(new Date());
                        const available = property.available_from ? startOfDay(new Date(property.available_from)) : today;
                        return isBefore(date, today) || isBefore(date, available);
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              
              <div>
                <Label>Duration *</Label>
                <Select value={durationMonths.toString()} onValueChange={(val) => setDurationMonths(parseInt(val))}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Build duration options respecting min_rental_period */}
                    {Array.from({ length: 12 }, (_, i) => i + 1)
                      .filter(m => property.min_rental_period ? m >= property.min_rental_period : [1, 3, 6, 12].includes(m) || m >= 12)
                      .filter(m => [1, 2, 3, 6, 9, 12, 18, 24].includes(m)) // Common durations
                      .map(m => (
                      <SelectItem key={m} value={m.toString()}>
                        {m} {m === 1 ? 'Month' : 'Months'}
                      </SelectItem>
                    ))}
                    {/* Ensure default fallback logic if filtering removes everything */}
                    {property.min_rental_period && ![1, 2, 3, 6, 9, 12, 18, 24].includes(property.min_rental_period) && (
                      <SelectItem value={property.min_rental_period.toString()}>{property.min_rental_period} Months</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {isLargeGap && (
              <div className="bg-amber-500/10 border border-amber-500/50 rounded-lg p-3 flex gap-2 items-start animate-fade-in-up">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-sm text-foreground">
                  <span className="font-semibold text-amber-500">Holding Negotiation Needed.</span>
                  <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
                    You requested a move-in date {gapDays} days after availability. Landlords typically require partial rent or holding fees for extended gaps. Our team will negotiate this on your behalf!
                  </p>
                </div>
              </div>
            )}

            {durationMonths > 0 && (
              <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Duration:</span>
                  <span className="font-medium">{durationMonths} months</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Monthly rent:</span>
                  <span>{property.monthly_rent_vnd.toLocaleString()} VND</span>
                </div>
                <div className="flex justify-between font-semibold border-t pt-2">
                  <span>Move-in Cost (1st Mo):</span>
                  <span className="text-primary">{property.monthly_rent_vnd.toLocaleString()} VND</span>
                </div>
                {property.deposit_vnd && (
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Deposit (separate):</span>
                    <span>{property.deposit_vnd.toLocaleString()} VND</span>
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
              <Button type="submit" disabled={isSubmitting} className="gap-2">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    Request Setup
                  </>
                )}
              </Button>
            </div>
          </form>
        )}

        {!isSubmitted && (
          <div className="text-xs text-center text-muted-foreground border-t pt-3">
            Need flexible dates or a shorter stay than the minimum? Contact our Concierge Team to negotiate on your behalf.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AgencyBookingModal;