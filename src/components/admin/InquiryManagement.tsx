import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Mail, Phone, Calendar, Clock, User, Building, Loader2, DollarSign, AlertCircle } from 'lucide-react';
import AdminPaymentRequestModal from './AdminPaymentRequestModal';
import InquiryTimeline from './InquiryTimeline';

interface Inquiry {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  message?: string | null;
  move_in_date?: string | null;
  length_of_stay?: string | null;
  status: string;
  created_at: string;
  property: {
    id: string;
    title: string;
    url_slug?: string | null;
  } | null;
  user_id?: string;
}

interface InquiryManagementProps {
  inquiries?: Inquiry[]; // Make inquiries optional to handle loading state
  onUpdate: () => void;
  inquiryId?: string | null;
}

const InquiryManagement: React.FC<InquiryManagementProps> = ({ inquiries, onUpdate, inquiryId }) => {
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [feeRequestInquiry, setFeeRequestInquiry] = useState<{ id: string; user_id?: string; full_name: string } | null>(null);
  const [activeTab, setActiveTab] = useState("needs-action");
  const { toast } = useToast();

  React.useEffect(() => {
    if (inquiryId && inquiries) {
      const inquiry = inquiries.find(i => i.id === inquiryId);
      if (inquiry) {
        // Determine tab
        if (inquiry.status === 'new') setActiveTab('needs-action');
        else if (['contacted', 'viewed', 'interested'].includes(inquiry.status)) setActiveTab('in-progress');
        else setActiveTab('closed');

        // Scroll to it
        setTimeout(() => {
          const element = document.getElementById(`inquiry-${inquiryId}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('ring-2', 'ring-primary', 'ring-offset-2');
          }
        }, 500);
      }
    }
  }, [inquiryId, inquiries]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'contacted': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'viewed': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'interested': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'declined': return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'rented': return 'bg-primary/10 text-primary border-primary/20';
      default: return 'bg-muted text-muted-foreground border-border/20';
    }
  };

  const updateInquiryStatus = async (inquiry: Inquiry, newStatus: string) => {
    setUpdatingStatus(inquiry.id);
    
    try {
      const { error: inquiryError } = await supabase
        .from('inquiries')
        .update({ status: newStatus })
        .eq('id', inquiry.id);

      if (inquiryError) throw inquiryError;

      // Record the event in inquiry_events table
      await supabase.from('inquiry_events').insert({
        inquiry_id: inquiry.id,
        event_type: 'status_changed',
        old_value: inquiry.status,
        new_value: newStatus
      });

      if (newStatus === 'rented') {
        if (inquiry.property) {
          const { error: propertyError } = await supabase
            .from('properties')
            .update({ status: 'rented' })
            .eq('id', inquiry.property.id);
          
          if (propertyError) throw propertyError;
          toast({
            title: "Success",
            description: "Inquiry and property status updated to 'Rented'",
          });
        } else {
          toast({
            title: "Success",
            description: "Inquiry updated, but linked property is missing.",
          });
        }
      } else if (newStatus === 'interested') {
        if (inquiry.property) {
          const { error: propertyError } = await supabase
            .from('properties')
            .update({ status: 'reserved' })
            .eq('id', inquiry.property.id);
          
          if (propertyError) throw propertyError;
          toast({
            title: "Property Reserved",
            description: "Property has been automatically marked as 'Under Offer'",
          });
        }
      } else {
        toast({
          title: "Success",
          description: "Inquiry status updated successfully",
        });
      }
      
      onUpdate();
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!inquiries) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="font-headline text-2xl">Inquiry Management</h2>
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
        <div className="bg-card editorial-shadow p-12 text-center">
          <p className="text-muted-foreground font-label uppercase text-[10px] tracking-widest">Fetching latest inquiries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="font-headline text-2xl">Client Pipeline</h2>
          <p className="text-muted-foreground text-sm mt-1">Manage showing schedules and securing deposits.</p>
        </div>
        <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">
          {inquiries.length} TOTAL
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-transparent border-b border-border/10 w-full justify-start rounded-none p-0 h-auto mb-8 gap-8">
          <TabsTrigger 
            value="needs-action" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
          >
            Needs Action (New)
            {inquiries.filter(i => i.status === 'new').length > 0 && (
              <span className="absolute -top-1 -right-4 bg-primary text-primary-foreground text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                {inquiries.filter(i => i.status === 'new').length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger 
            value="in-progress" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
          >
            In Progress
            {inquiries.filter(i => ['contacted', 'viewed', 'interested'].includes(i.status)).length > 0 && (
              <span className="absolute -top-1 -right-4 bg-blue-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                {inquiries.filter(i => ['contacted', 'viewed', 'interested'].includes(i.status)).length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger 
            value="closed" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
          >
            Closed Deals
          </TabsTrigger>
        </TabsList>

        {['needs-action', 'in-progress', 'closed'].map((tabValue) => {
          const filteredInquiries = inquiries.filter(i => {
            if (tabValue === 'needs-action') return i.status === 'new';
            if (tabValue === 'in-progress') return ['contacted', 'viewed', 'interested'].includes(i.status);
            return ['rented', 'declined'].includes(i.status); // 'closed' tab
          });

          // Helper to get friendly title for empty state
          const getEmptyTitle = (tab: string) => {
            if (tab === 'needs-action') return 'No new requests';
            if (tab === 'in-progress') return 'No deals in progress';
            return 'No closed deals';
          };

          return (
            <TabsContent key={tabValue} value={tabValue} className="mt-0 border-none outline-none">
              <div className="grid gap-6">
                {filteredInquiries.length === 0 ? (
                  <div className="text-center py-20 bg-card editorial-shadow border border-dashed border-border/20 rounded-md">
                    <span className="material-symbols-outlined text-muted-foreground/20 text-6xl mb-4">mail</span>
                    <h3 className="font-headline text-xl mb-2">{getEmptyTitle(tabValue)}</h3>
                    <p className="text-muted-foreground text-sm">
                      When inquiries move to this stage, they will appear here.
                    </p>
                  </div>
                ) : (
                  filteredInquiries.map((inquiry) => (
                    <div 
                      key={inquiry.id} 
                      id={`inquiry-${inquiry.id}`}
                      className={cn(
                        "bg-card p-8 editorial-shadow transition-all hover:bg-secondary/20 group border-l-2 border-primary/10 hover:border-primary",
                        inquiry.id === inquiryId && "border-primary bg-primary/5"
                      )}
                    >
                      <div className="flex justify-between items-start mb-8">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="material-symbols-outlined text-primary/60">person</span>
                            <h3 className="font-headline text-xl">{inquiry.full_name}</h3>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-label uppercase tracking-[0.1em] text-muted-foreground/40">
                            <span className="material-symbols-outlined text-sm">domain</span>
                            {inquiry.property ? (
                              <a 
                                href={`/property/${inquiry.property.url_slug || inquiry.property.id}`} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="hover:text-primary transition-colors cursor-pointer"
                              >
                                {inquiry.property.title}
                              </a>
                            ) : (
                              <span className="text-red-500/60 flex items-center gap-1 italic">
                                <AlertCircle className="w-3 h-3" /> Property Deleted
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge className={cn("rounded-none border-none text-[8px] tracking-widest px-3 uppercase text-white font-bold", getStatusColor(inquiry.status))}>
                            {inquiry.status}
                          </Badge>
                          <Select
                            value={inquiry.status}
                            onValueChange={(value) => updateInquiryStatus(inquiry, value)}
                            disabled={updatingStatus === inquiry.id}
                          >
                            <SelectTrigger className="w-32 bg-transparent border-border/20 text-[10px] uppercase font-label tracking-widest h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="new" className="text-[10px] font-label uppercase tracking-widest">Needs Action (New)</SelectItem>
                              <SelectItem value="contacted" className="text-[10px] font-label uppercase tracking-widest">In Progress - Contacted</SelectItem>
                              <SelectItem value="viewed" className="text-[10px] font-label uppercase tracking-widest">In Progress - Viewed</SelectItem>
                              <SelectItem value="interested" className="text-[10px] font-label uppercase tracking-widest">In Progress - Interested</SelectItem>
                              <SelectItem value="declined" className="text-[10px] font-label uppercase tracking-widest">Closed - Declined</SelectItem>
                              <SelectItem value="rented" className="text-[10px] font-label uppercase tracking-widest">Closed - Deal Won (Rented)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8 border-y border-border/5 py-6">
                        <div className="space-y-1">
                          <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40">Electronic Mail</span>
                          <a href={`mailto:${inquiry.email}`} className="text-sm font-label block hover:text-primary transition-colors">
                            {inquiry.email}
                          </a>
                        </div>
                        
                        {inquiry.phone_number && (
                          <div className="space-y-1">
                            <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40">Direct Contact</span>
                            <a href={`tel:${inquiry.phone_number}`} className="text-sm font-label block hover:text-primary transition-colors">
                              {inquiry.phone_number}
                            </a>
                          </div>
                        )}
                        
                        {inquiry.move_in_date && (
                          <div className="space-y-1">
                            <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40">Residency Start</span>
                            <span className="text-sm font-label block">
                              {new Date(inquiry.move_in_date).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                        
                        {inquiry.length_of_stay && (
                          <div className="space-y-1">
                            <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40">Lease Term</span>
                            <span className="text-sm font-label block italic">{inquiry.length_of_stay}</span>
                          </div>
                        )}
                      </div>

                      {inquiry.message && (
                        <div className="mb-8 p-6 bg-secondary/30 rounded-sm hover:bg-secondary/40 transition-colors">
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40 block">Client Statement / System Logs</span>
                            {inquiry.message.includes('BOOKING REQUEST') && (
                              <Badge className="bg-primary text-white text-[8px] tracking-widest uppercase">Booking</Badge>
                            )}
                            {inquiry.message.includes('VIEWING REQUEST') && (
                              <Badge className="bg-blue-500 text-white text-[8px] tracking-widest uppercase">Viewing</Badge>
                            )}
                          </div>
                          <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap italic">
                            {inquiry.message
                              .replace('CONCIERGE BOOKING REQUEST', '')
                              .replace('[BOOKING REQUEST]', '')
                              .replace('VIEWING REQUEST', '')
                              .replace('[VIEWING REQUEST]', '')
                              .trim() || 'No additional message.'}
                          </p>
                        </div>
                      )}

                      <div className="mb-8 pt-6 border-t border-border/5">
                        <InquiryTimeline inquiryId={inquiry.id} />
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/30 italic">Received {formatDate(inquiry.created_at)}</span>
                        <div className="flex gap-4">
                          <button 
                            onClick={() => { window.location.href = `mailto:${inquiry.email}`; }}
                            className="p-2 text-muted-foreground/40 hover:text-primary transition-colors"
                          >
                            <span className="material-symbols-outlined">mail</span>
                          </button>
                          {inquiry.phone_number && (
                            <button 
                              onClick={() => { window.location.href = `tel:${inquiry.phone_number}`; }}
                              className="p-2 text-muted-foreground/40 hover:text-primary transition-colors"
                            >
                              <span className="material-symbols-outlined">call</span>
                            </button>
                          )}
                          <button 
                            onClick={() => setFeeRequestInquiry({ id: inquiry.id, user_id: inquiry.user_id, full_name: inquiry.full_name })}
                            className="text-[10px] font-label uppercase tracking-widest border border-primary/40 px-6 py-2 hover:bg-primary hover:text-primary-foreground transition-all"
                          >
                            Request Fee
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>

      {feeRequestInquiry && (
        <AdminPaymentRequestModal
          isOpen={!!feeRequestInquiry}
          onClose={() => setFeeRequestInquiry(null)}
          onSuccess={onUpdate}
          inquiry={feeRequestInquiry}
        />
      )}
    </div>
  );
};

export default InquiryManagement;