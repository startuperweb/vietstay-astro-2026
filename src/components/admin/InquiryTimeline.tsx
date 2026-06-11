import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { Loader2, Zap, Clock, User, MessageSquare, CreditCard, CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface InquiryEvent {
  id: string;
  event_type: string;
  old_value: string | null;
  new_value: string | null;
  notes: any;
  created_at: string;
}

interface InquiryTimelineProps {
  inquiryId: string;
}

const InquiryTimeline: React.FC<InquiryTimelineProps> = ({ inquiryId }) => {
  const [events, setEvents] = useState<InquiryEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (inquiryId) {
      fetchEvents();
      
      // Subscribe to new events
      const channel = supabase
        .channel(`inquiry_events_${inquiryId}`)
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'inquiry_events',
          filter: `inquiry_id=eq.${inquiryId}` 
        }, () => {
          fetchEvents();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [inquiryId]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('inquiry_events')
        .select('*')
        .eq('inquiry_id', inquiryId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error('Error fetching inquiry events:', error);
    } finally {
      setLoading(false);
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'status_changed': return <Zap className="w-3 h-3" />;
      case 'payment_requested': return <CreditCard className="w-3 h-3 text-primary" />;
      case 'receipt_uploaded': return <Clock className="w-3 h-3 text-blue-500" />;
      case 'payment_verified': return <CheckCircle2 className="w-3 h-3 text-green-500" />;
      case 'payment_rejected': return <XCircle className="w-3 h-3 text-red-500" />;
      default: return <MessageSquare className="w-3 h-3" />;
    }
  };

  const formatEventMessage = (event: InquiryEvent) => {
    switch (event.event_type) {
      case 'status_changed':
        return (
          <span>
            Status changed from <Badge variant="outline" className="text-[10px] px-1 h-4">{event.old_value || 'none'}</Badge> to <Badge variant="outline" className="text-[10px] px-1 h-4 border-primary/50">{event.new_value}</Badge>
          </span>
        );
      case 'payment_requested':
        return (
          <span>
            Requested {event.notes?.description || 'fee'}: <span className="font-bold text-primary">{event.notes?.amount_vnd?.toLocaleString()} VND</span>
          </span>
        );
      case 'receipt_uploaded':
        return <span>Customer uploaded a payment receipt.</span>;
      case 'payment_verified':
        return <span className="text-green-600 font-medium">Payment verified by Admin.</span>;
      case 'payment_rejected':
        return <span className="text-red-600 font-medium">Payment rejected: {event.notes?.reason || 'Invalid receipt'}.</span>;
      default:
        return <span>System event: {event.event_type}</span>;
    }
  };

  if (loading && events.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground mr-2" />
        <span className="text-xs text-muted-foreground uppercase tracking-widest font-label">Loading history...</span>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="text-center p-8 bg-muted/20 border border-dashed rounded-lg">
        <Clock className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2" />
        <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">No activity recorded yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2 px-1">
        <Clock className="w-4 h-4 text-primary" />
        <h4 className="text-[10px] font-label uppercase tracking-widest text-foreground font-bold">Activity Timeline</h4>
      </div>
      
      <ScrollArea className="h-[250px] pr-4">
        <div className="relative pl-6 space-y-6 before:absolute before:inset-0 before:left-2 before:w-px before:bg-border/60">
          {events.map((event) => (
            <div key={event.id} className="relative animate-in fade-in slide-in-from-left-2 duration-300">
              <span className="absolute -left-[1.65rem] top-0 p-1 rounded-full bg-background border border-border shadow-sm z-10 scale-90">
                {getEventIcon(event.event_type)}
              </span>
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-4">
                  <div className="text-[11px] leading-relaxed text-foreground/80">
                    {formatEventMessage(event)}
                  </div>
                  <span className="text-[9px] font-label text-muted-foreground whitespace-nowrap">
                    {format(new Date(event.created_at), 'MMM d, HH:mm')}
                  </span>
                </div>
                {event.notes?.admin_note && (
                  <p className="text-[10px] text-muted-foreground italic bg-muted/30 p-2 rounded border-l-2 border-primary/20 mt-1">
                    "{event.notes.admin_note}"
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};

export default InquiryTimeline;
