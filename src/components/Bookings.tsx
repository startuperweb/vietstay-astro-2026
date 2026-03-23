import { AppProvider } from '@/components/SharedProvider';
import React, { useState, useEffect } from 'react';

interface Booking {
  id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: string;
  notes: string | null;
  created_at: string;
  properties: {
    id: string;
    title: string;
    address: string;
    city: 'Da Nang' | 'Hoi An' | 'Hanoi' | 'Ho Chi Minh City';
    url_slug?: string | null;
  };
}

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, DollarSign, MapPin, Clock, User, MessageSquare, X, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import type { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const BookingsContent: React.FC = () => {
  const { user, loading, isAdmin } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    if (user) {
      fetchBookings();
    }
  }, [user, isAdmin]);

  const fetchBookings = async () => {
    if (!user) return;

    setIsLoading(true);

    try {
      let query = supabase
        .from('bookings')
        .select('id, start_date, end_date, total_amount_vnd, status, notes, created_at, property_id')
        .order('created_at', { ascending: false });

      // If not admin, only show user's own bookings
      if (!isAdmin) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      // Get property data separately
      const propertyIds = [...new Set(data?.map(b => b.property_id))];
      const { data: properties } = await supabase
        .from('properties')
        .select('id, title, address, city, url_slug')
        .in('id', propertyIds);

      const propertyMap = new Map(properties?.map(p => [p.id, p]) || []);

      const bookingsWithProperties = data?.map(booking => ({
        ...booking,
        total_price: booking.total_amount_vnd, // For backward compatibility with the UI code if any
        properties: propertyMap.get(booking.property_id) || {
          id: booking.property_id,
          title: 'Unknown Property',
          address: 'Unknown Address',
          city: 'Da Nang' as const,
          url_slug: undefined
        }
      })) || [];

      setBookings(bookingsWithProperties);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setIsLoading(false);
    }
  };

  const updateBookingStatus = async (bookingId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: newStatus })
        .eq('id', bookingId);

      if (error) throw error;

      toast.success(`Booking ${newStatus} successfully`);
      fetchBookings();
    } catch (error) {
      console.error('Error updating booking:', error);
      toast.error('Failed to update booking');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20';
      case 'confirmed':
        return 'bg-green-500/10 text-green-600 border-green-500/20';
      case 'cancelled':
        return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'completed':
        return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      default:
        return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'confirmed':
        return <Calendar className="h-4 w-4" />;
      case 'cancelled':
        return <X className="h-4 w-4" />;
      case 'completed':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    return booking.status === filter;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!loading && !user) {
    if (typeof window !== 'undefined') {
      window.location.href = `/auth?redirectTo=${encodeURIComponent('/bookings')}`;
    }
    return null;
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {isAdmin ? 'All Bookings' : 'My Bookings'}
              </h1>
              <p className="text-muted-foreground">
                {isAdmin
                  ? 'Manage all property booking requests'
                  : 'Track your property booking requests'
                }
              </p>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            {['all', 'pending', 'confirmed', 'cancelled', 'completed'].map((status) => (
              <Button
                key={status}
                variant={filter === status ? 'default' : 'outline'}
                onClick={() => setFilter(status)}
                className="capitalize"
              >
                {status === 'all' ? 'All' : status}
                {status !== 'all' && (
                  <Badge variant="secondary" className="ml-2">
                    {bookings.filter(b => b.status === status).length}
                  </Badge>
                )}
              </Button>
            ))}
          </div>

          {/* Bookings List */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredBookings.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>
                    {filter === 'all'
                      ? 'No bookings found'
                      : `No ${filter} bookings found`
                    }
                  </p>
                  {!isAdmin && (
                    <p className="mt-2">
                      <a href="/" className="text-primary hover:underline">
                        Browse properties to make your first booking
                      </a>
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredBookings.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      {/* Property Info */}
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div className="space-y-2">
                          <a
                            href={`/property/${booking.properties.url_slug || booking.properties.id}`}
                            className="text-lg font-semibold hover:text-primary transition-colors"
                          >
                            {booking.properties.title}
                          </a>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <MapPin className="h-4 w-4" />
                            <span className="text-sm">
                              {booking.properties.address}, {booking.properties.city}
                            </span>
                          </div>
                        </div>

                        <Badge
                          variant="outline"
                          className={getStatusColor(booking.status)}
                        >
                          {getStatusIcon(booking.status)}
                          <span className="ml-1 capitalize">{booking.status}</span>
                        </Badge>
                      </div>

                      {/* Booking Details */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Check-in</p>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">
                              {format(new Date(booking.start_date), 'MMM dd, yyyy')}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Check-out</p>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">
                              {format(new Date(booking.end_date), 'MMM dd, yyyy')}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Total Cost</p>
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <span className="font-medium">
                                {(booking.total_price ?? 0).toLocaleString('vi-VN')} VND
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Notes */}
                      {booking.notes && (
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Notes</p>
                          <p className="text-sm bg-muted p-3 rounded-lg">{booking.notes}</p>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap gap-2 pt-4 border-t">
                        {isAdmin && booking.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                            >
                              Confirm Booking
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                            >
                              Cancel Booking
                            </Button>
                          </>
                        )}

                        {isAdmin && booking.status === 'confirmed' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateBookingStatus(booking.id, 'completed')}
                          >
                            Mark as Completed
                          </Button>
                        )}

                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                        >
                          <a href={`/messages`}>
                            <MessageSquare className="h-4 w-4 mr-2" />
                            Message
                          </a>
                        </Button>

                        <div className="ml-auto text-sm text-muted-foreground flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          Booked {format(new Date(booking.created_at), 'MMM dd, yyyy')}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
};

export default function Bookings() {
  return (
    <AppProvider>
      <BookingsContent />
    </AppProvider>
  );
}