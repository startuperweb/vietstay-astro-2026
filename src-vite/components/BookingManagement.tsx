import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { 
  Calendar, 
  MapPin, 
  DollarSign, 
  User, 
  MessageCircle, 
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Phone,
  Mail
} from 'lucide-react';

interface Booking {
  id: string;
  property_id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  total_amount_usd: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  notes: string | null;
  created_at: string;
  property: {
    title: string;
    address: string;
    city: string;
  };
  user_profile?: {
    full_name: string;
    phone_number: string;
  };
}

interface BookingManagementProps {
  userRole: 'admin' | 'tenant';
}

const BookingManagement: React.FC<BookingManagementProps> = ({ userRole }) => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [adminResponse, setAdminResponse] = useState('');

  useEffect(() => {
    fetchBookings();
  }, [user, userRole]);

  const fetchBookings = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('bookings')
        .select(`
          *,
          property:properties(title, address, city),
          user_profile:profiles(full_name, phone_number)
        `);

      // Filter based on user role
      if (userRole === 'tenant') {
        query = query.eq('user_id', user.id);
      }
      // Admins see all bookings

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      setBookings((data || []).map((booking: any) => ({
        ...booking,
        status: booking.status as 'pending' | 'confirmed' | 'cancelled'
      })));
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId: string, newStatus: 'confirmed' | 'cancelled', responseMessage?: string) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ 
          status: newStatus,
          notes: responseMessage ? `${bookings.find(b => b.id === bookingId)?.notes || ''}\n\nAdmin Response: ${responseMessage}` : undefined
        })
        .eq('id', bookingId);

      if (error) throw error;

      toast.success(`Booking ${newStatus} successfully`);
      fetchBookings();
      setSelectedBooking(null);
      setAdminResponse('');
    } catch (error) {
      console.error('Error updating booking:', error);
      toast.error('Failed to update booking');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      case 'confirmed':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'cancelled':
        return <XCircle className="w-4 h-4 text-red-600" />;
      default:
        return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-muted-foreground">Loading bookings...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">
            {userRole === 'admin' ? 'Booking Management' : 'My Bookings'}
          </h2>
          <p className="text-muted-foreground">
            {userRole === 'admin' 
              ? 'Manage all property booking requests' 
              : 'Track your booking requests and confirmations'}
          </p>
        </div>
        
        <Badge variant="secondary">
          {bookings.length} booking{bookings.length !== 1 ? 's' : ''}
        </Badge>
      </div>

      {bookings.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No bookings yet</h3>
            <p className="text-muted-foreground">
              {userRole === 'admin' 
                ? 'No booking requests have been submitted yet.' 
                : "You haven't made any booking requests yet."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <Card key={booking.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold">{booking.property.title}</h3>
                      {getStatusIcon(booking.status)}
                      <Badge className={getStatusColor(booking.status)}>
                        {booking.status}
                      </Badge>
                    </div>
                    
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span>{booking.property.address}, {booking.property.city}</span>
                      </div>
                      
                      {userRole === 'admin' && booking.user_profile && (
                        <div className="flex items-center gap-4 mt-2">
                          <div className="flex items-center gap-1">
                            <User className="w-4 h-4" />
                            <span>{booking.user_profile.full_name}</span>
                          </div>
                          {booking.user_profile.phone_number && (
                            <div className="flex items-center gap-1">
                              <Phone className="w-4 h-4" />
                              <span>{booking.user_profile.phone_number}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-lg font-semibold text-primary">
                      <DollarSign className="w-4 h-4" />
                      {booking.total_amount_usd}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(booking.created_at), 'MMM dd, yyyy')}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                  <div>
                    <Label className="text-muted-foreground">Check-in</Label>
                    <p className="font-medium">{format(new Date(booking.start_date), 'PPP')}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Check-out</Label>
                    <p className="font-medium">{format(new Date(booking.end_date), 'PPP')}</p>
                  </div>
                </div>

                {booking.notes && (
                  <div className="bg-muted/50 rounded-lg p-3 mb-4">
                    <Label className="text-sm font-medium">Notes:</Label>
                    <p className="text-sm mt-1 whitespace-pre-wrap">{booking.notes}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" onClick={() => setSelectedBooking(booking)}>
                        <Eye className="w-4 h-4 mr-1" />
                        View Details
                      </Button>
                    </DialogTrigger>
                    
                    {selectedBooking?.id === booking.id && (
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Booking Details</DialogTitle>
                        </DialogHeader>
                        
                        <div className="space-y-4">
                          {/* Property Info */}
                          <Card>
                            <CardHeader>
                              <CardTitle className="text-lg">Property</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <h3 className="font-semibold">{selectedBooking.property.title}</h3>
                              <p className="text-muted-foreground">{selectedBooking.property.address}</p>
                            </CardContent>
                          </Card>

                          {/* Booking Details */}
                          <div className="grid grid-cols-2 gap-4">
                            <Card>
                              <CardContent className="pt-4">
                                <Label>Check-in Date</Label>
                                <p className="font-semibold">{format(new Date(selectedBooking.start_date), 'PPP')}</p>
                              </CardContent>
                            </Card>
                            <Card>
                              <CardContent className="pt-4">
                                <Label>Check-out Date</Label>
                                <p className="font-semibold">{format(new Date(selectedBooking.end_date), 'PPP')}</p>
                              </CardContent>
                            </Card>
                          </div>

                          {/* Admin Actions */}
                          {userRole === 'admin' && selectedBooking.status === 'pending' && (
                            <Card>
                              <CardHeader>
                                <CardTitle className="text-lg">Admin Actions</CardTitle>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <div>
                                  <Label htmlFor="adminResponse">Response Message (Optional)</Label>
                                  <Textarea
                                    id="adminResponse"
                                    placeholder="Add a message for the guest..."
                                    value={adminResponse}
                                    onChange={(e) => setAdminResponse(e.target.value)}
                                  />
                                </div>
                                
                                <div className="flex gap-2">
                                  <Button
                                    onClick={() => updateBookingStatus(selectedBooking.id, 'confirmed', adminResponse)}
                                    className="flex-1"
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Confirm Booking
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    onClick={() => updateBookingStatus(selectedBooking.id, 'cancelled', adminResponse)}
                                    className="flex-1"
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Decline Booking
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          )}
                        </div>
                      </DialogContent>
                    )}
                  </Dialog>

                  {userRole === 'tenant' && booking.status === 'pending' && (
                    <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                      <Clock className="w-3 h-3 mr-1" />
                      Awaiting Confirmation
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default BookingManagement;