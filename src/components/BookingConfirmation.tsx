import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { 
  CalendarIcon, 
  MapPin, 
  DollarSign, 
  User, 
  Mail, 
  Phone, 
  MessageCircle,
  Loader2,
  CheckCircle
} from 'lucide-react';

interface Property {
  id: string;
  title: string;
  address: string;
  city: string;
  monthly_rent_usd: number;
}

interface BookingConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  property: Property;
  startDate: Date;
  endDate: Date;
  totalAmount: number;
  onBookingConfirmed: () => void;
}

const BookingConfirmation: React.FC<BookingConfirmationProps> = ({
  isOpen,
  onClose,
  property,
  startDate,
  endDate,
  totalAmount,
  onBookingConfirmed
}) => {
  const { user, profile } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<'details' | 'confirmation'>('details');
  
  const [guestDetails, setGuestDetails] = useState({
    fullName: profile?.full_name || '',
    email: user?.email || '',
    phoneNumber: profile?.phone_number || '',
    specialRequests: '',
    guestCount: '1'
  });

  const handleInputChange = (field: string, value: string) => {
    setGuestDetails(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmitBooking = async () => {
    if (!user) {
      toast.error('You must be logged in to make a booking');
      return;
    }

    if (!guestDetails.fullName || !guestDetails.email) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      // Create booking record
      const { data: bookingData, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          property_id: property.id,
          user_id: user.id,
          start_date: format(startDate, 'yyyy-MM-dd'),
          end_date: format(endDate, 'yyyy-MM-dd'),
          total_amount_usd: totalAmount,
          total_amount_vnd: totalAmount * 24000, // Approximate VND conversion
          status: 'pending',
          notes: `Guest Count: ${guestDetails.guestCount}\nSpecial Requests: ${guestDetails.specialRequests}`
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      // Create inquiry for property owner
      const inquiryMessage = `BOOKING REQUEST - ${property.title}

Guest Details:
• Name: ${guestDetails.fullName}
• Email: ${guestDetails.email}
• Phone: ${guestDetails.phoneNumber}
• Guests: ${guestDetails.guestCount}

Booking Details:
• Check-in: ${format(startDate, 'PPP')}
• Check-out: ${format(endDate, 'PPP')}
• Duration: ${Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))} days
• Total: $${totalAmount}

Special Requests: ${guestDetails.specialRequests || 'None'}

Booking ID: ${bookingData.id}`;

      const { error: inquiryError } = await supabase
        .from('inquiries')
        .insert({
          full_name: guestDetails.fullName,
          email: guestDetails.email,
          phone_number: guestDetails.phoneNumber,
          property_id: property.id,
          message: inquiryMessage,
          status: 'new',
          user_id: user.id
        });

      if (inquiryError) throw inquiryError;

      setStep('confirmation');
      toast.success('Booking request submitted successfully!');
      
    } catch (error) {
      console.error('Error creating booking:', error);
      toast.error('Failed to submit booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setStep('details');
    setGuestDetails({
      fullName: profile?.full_name || '',
      email: user?.email || '',
      phoneNumber: profile?.phone_number || '',
      specialRequests: '',
      guestCount: '1'
    });
    onClose();
  };

  const daysDuration = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

  if (step === 'confirmation') {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              Booking Request Submitted
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <Card className="bg-green-50 border-green-200">
              <CardContent className="pt-6">
                <div className="text-center space-y-2">
                  <CheckCircle className="w-12 h-12 text-green-600 mx-auto" />
                  <h3 className="text-lg font-semibold">Request Submitted!</h3>
                  <p className="text-sm text-muted-foreground">
                    Your booking request has been sent to the property owner.
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Property:</span>
                <span className="font-medium">{property.title}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Dates:</span>
                <span>{format(startDate, 'MMM dd')} - {format(endDate, 'MMM dd')}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total:</span>
                <span className="font-semibold">${totalAmount}</span>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">What's Next?</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Property owner will review your request</li>
                <li>• You'll receive confirmation within 24 hours</li>
                <li>• Check your email and dashboard for updates</li>
                <li>• Payment instructions will be provided upon approval</li>
              </ul>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Close
              </Button>
              <Button onClick={() => { handleClose(); onBookingConfirmed(); }} className="flex-1">
                View My Bookings
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-primary" />
            Confirm Your Booking
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Property Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Booking Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{property.title}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {property.address}, {property.city}
                  </p>
                </div>
                <Badge variant="secondary">{daysDuration} days</Badge>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-muted-foreground">Check-in</Label>
                  <p className="font-medium">{format(startDate, 'PPP')}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Check-out</Label>
                  <p className="font-medium">{format(endDate, 'PPP')}</p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Total Amount
                </Label>
                <span className="text-2xl font-bold text-primary">${totalAmount}</span>
              </div>
            </CardContent>
          </Card>

          {/* Guest Details Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Guest Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fullName">Full Name *</Label>
                  <Input
                    id="fullName"
                    value={guestDetails.fullName}
                    onChange={(e) => handleInputChange('fullName', e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={guestDetails.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input
                    id="phoneNumber"
                    value={guestDetails.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                    placeholder="+84..."
                  />
                </div>
                <div>
                  <Label htmlFor="guestCount">Number of Guests</Label>
                  <Input
                    id="guestCount"
                    type="number"
                    min="1"
                    max="10"
                    value={guestDetails.guestCount}
                    onChange={(e) => handleInputChange('guestCount', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="specialRequests">Special Requests</Label>
                <Textarea
                  id="specialRequests"
                  rows={3}
                  placeholder="Any special requirements or questions for the property owner..."
                  value={guestDetails.specialRequests}
                  onChange={(e) => handleInputChange('specialRequests', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Terms and Actions */}
          <div className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground">
              <p className="font-medium mb-2">Important Notes:</p>
              <ul className="space-y-1">
                <li>• This is a booking request, not a confirmed reservation</li>
                <li>• Property owner will contact you within 24 hours</li>
                <li>• Payment is required only after confirmation</li>
                <li>• Cancellation policy will be provided with confirmation</li>
              </ul>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClose} className="flex-1">
                Cancel
              </Button>
              <Button 
                onClick={handleSubmitBooking} 
                disabled={isSubmitting}
                className="flex-1 gap-2"
              >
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
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BookingConfirmation;