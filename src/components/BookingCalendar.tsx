import React, { useState, useEffect } from 'react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { addDays, format, isSameDay, isAfter, isBefore } from 'date-fns';
import { CalendarIcon, Clock, DollarSign } from 'lucide-react';

interface BookingCalendarProps {
  propertyId: string;
  monthlyRent: number;
  onDateRangeSelect: (startDate: Date, endDate: Date, totalAmount: number) => void;
}

interface Booking {
  id: string;
  start_date: string;
  end_date: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

const BookingCalendar: React.FC<BookingCalendarProps> = ({
  propertyId,
  monthlyRent,
  onDateRangeSelect
}) => {
  const [existingBookings, setExistingBookings] = useState<Booking[]>([]);
  const [selectedDates, setSelectedDates] = useState<{
    from?: Date;
    to?: Date;
  } | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExistingBookings();
  }, [propertyId]);

  const fetchExistingBookings = async () => {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('id, start_date, end_date, status')
        .eq('property_id', propertyId)
        .in('status', ['pending', 'confirmed'])
        .gte('end_date', new Date().toISOString().split('T')[0]);

      if (error) throw error;
      setExistingBookings((data || []).map(booking => ({
        ...booking,
        status: booking.status as 'pending' | 'confirmed' | 'cancelled'
      })));
    } catch (error) {
      console.error('Error fetching bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  // Check if a date is blocked by existing bookings
  const isDateBlocked = (date: Date) => {
    return existingBookings.some(booking => {
      const bookingStart = new Date(booking.start_date);
      const bookingEnd = new Date(booking.end_date);
      return date >= bookingStart && date <= bookingEnd;
    });
  };

  // Disable past dates and blocked dates
  const isDateDisabled = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return isBefore(date, today) || isDateBlocked(date);
  };

  // Calculate total cost based on selected dates
  const calculateTotalCost = (startDate: Date, endDate: Date) => {
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const dailyRate = monthlyRent / 30; // Approximate daily rate
    return Math.round(dailyRate * daysDiff);
  };

  // Handle date selection
  const handleDateSelect = (range: { from?: Date; to?: Date } | undefined) => {
    setSelectedDates(range);

    // If both dates are selected, calculate total and notify parent
    if (range?.from && range?.to) {
      const totalAmount = calculateTotalCost(range.from, range.to);
      onDateRangeSelect(range.from, range.to, totalAmount);
    }
  };

  // Get booking status for a specific date
  const getDateBookingStatus = (date: Date) => {
    const booking = existingBookings.find(booking => {
      const bookingStart = new Date(booking.start_date);
      const bookingEnd = new Date(booking.end_date);
      return date >= bookingStart && date <= bookingEnd;
    });
    return booking?.status;
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5" />
          Select Your Dates
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Calendar */}
        <div className="flex justify-center">
          <Calendar
            mode="range"
            selected={selectedDates?.from && selectedDates?.to ? { from: selectedDates.from, to: selectedDates.to } : undefined}
            onSelect={handleDateSelect}
            disabled={isDateDisabled}
            className="rounded-md border pointer-events-auto"
            numberOfMonths={2}
          />
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-2 justify-center text-sm">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-gray-200 rounded border"></div>
            <span>Available</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-yellow-200 rounded border"></div>
            <span>Pending</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-green-200 rounded border"></div>
            <span>Confirmed</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-red-200 rounded border"></div>
            <span>Unavailable</span>
          </div>
        </div>

        {/* Selected Date Range Summary */}
        {selectedDates?.from && selectedDates?.to && (
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="pt-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Duration
                  </Label>
                  <span className="font-medium">
                    {Math.ceil((selectedDates.to.getTime() - selectedDates.from.getTime()) / (1000 * 60 * 60 * 24))} days
                  </span>
                </div>
                
                <div className="flex items-center justify-between">
                  <Label>Check-in</Label>
                  <span>{format(selectedDates.from, 'PPP')}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <Label>Check-out</Label>
                  <span>{format(selectedDates.to, 'PPP')}</span>
                </div>
                
                <div className="flex items-center justify-between border-t pt-2">
                  <Label className="flex items-center gap-2 font-semibold">
                    <DollarSign className="w-4 h-4" />
                    Total Cost
                  </Label>
                  <span className="font-bold text-lg">
                    ${calculateTotalCost(selectedDates.from, selectedDates.to)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Booking Instructions */}
        <div className="text-sm text-muted-foreground text-center">
          <p>Select your check-in and check-out dates.</p>
          <p>Minimum stay: 7 days • Maximum stay: 90 days</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default BookingCalendar;