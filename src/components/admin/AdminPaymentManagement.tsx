import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/components/ui/use-toast';
import { 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  Eye, 
  DollarSign, 
  ExternalLink,
  Calendar,
  User,
  Building
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PaymentRequest {
  id: string;
  amount_usd: number;
  amount_vnd: number;
  description: string;
  status: string;
  payment_method: string | null;
  receipt_url: string | null;
  created_at: string;
  user_id: string;
  inquiry: {
    id: string;
    full_name: string;
    property_id?: string;
    property: {
      id?: string;
      title: string;
    };
  };
}

interface AdminPaymentManagementProps {
  requestId?: string | null;
  inquiryId?: string | null;
}

const AdminPaymentManagement: React.FC<AdminPaymentManagementProps> = ({ requestId, inquiryId }) => {
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("action_required");
  const { toast } = useToast();

  useEffect(() => {
    if ((requestId || inquiryId) && payments.length > 0) {
      const payment = payments.find(p => p.id === requestId || p.inquiry?.id === inquiryId);
      if (payment) {
        if (payment.status === 'pending_verification') setActiveTab('action_required');
        else if (payment.status === 'pending') setActiveTab('awaiting');
        else setActiveTab('history');

        setTimeout(() => {
          const element = document.getElementById(`payment-${payment.id}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('ring-2', 'ring-primary', 'ring-offset-2');
          }
        }, 500);
      }
    }
  }, [requestId, inquiryId, payments]);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('payment_requests' as any)
        .select(`
          *,
          inquiry:inquiries(
            id,
            full_name,
            property_id,
            property:properties(id, title)
          )
        `)
        .order('status', { ascending: false }) // pending_verification first
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPayments((data as any[]) || []);
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast({ title: "Error", description: "Failed to load payment requests.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const updatePaymentStatus = async (id: string, newStatus: 'paid' | 'pending' | 'verified') => {
    setVerifying(id);
    try {
      const { error } = await supabase
        .from('payment_requests' as any)
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      // --- AUTOMATION: If this was a 'Property Holding Deposit' and it was approved ---
      if (newStatus === 'paid' || newStatus === 'verified') {
        const payment = payments.find(p => p.id === id);
        if (payment && payment.description === 'Property Holding Deposit' && (payment as any).inquiry?.property_id) {
          const propertyId = (payment as any).inquiry.property_id;
          
          const { error: propError } = await supabase
            .from('properties')
            .update({ status: 'reserved' })
            .eq('id', propertyId);
            
          if (propError) {
            console.error('Failed to auto-reserve property:', propError);
          } else {
            toast({
              title: "Property Reserved",
              description: "The property has been automatically marked as Under Offer."
            });
          }
        }
      }
      // ------------------------------------------------------------------------------

      toast({ 
        title: newStatus === 'paid' ? "Payment Verified" : "Payment Rejected", 
        description: `Payment status has been updated to ${newStatus}.` 
      });
      fetchPayments();
    } catch (error) {
      console.error('Error updating payment:', error);
      toast({ title: "Error", description: "Failed to update payment status.", variant: "destructive" });
    } finally {
      setVerifying(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending_verification':
        return <Badge className="bg-blue-500 hover:bg-blue-600">Pending Review</Badge>;
      case 'paid':
        return <Badge className="bg-green-500 hover:bg-green-600">Verified & Paid</Badge>;
      case 'verified':
          return <Badge className="bg-green-500 hover:bg-green-600">Verified</Badge>;
      case 'pending':
        return <Badge variant="outline" className="text-muted-foreground border-muted-foreground/30">Awaiting User</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="font-headline text-2xl">Financial Oversight</h2>
          <p className="text-muted-foreground text-sm mt-1">Review receipts and verify incoming transfers.</p>
        </div>
        <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">
          {payments.filter(p => p.status === 'pending_verification').length} PENDING VERIFICATION
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-transparent border-b border-border/10 w-full justify-start rounded-none p-0 h-auto mb-8 gap-8">
          <TabsTrigger 
            value="action_required" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
          >
            Action Required
            {payments.filter(p => p.status === 'pending_verification').length > 0 && (
              <span className="absolute -top-1 -right-4 bg-blue-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                {payments.filter(p => p.status === 'pending_verification').length}
              </span>
            )}
            </TabsTrigger>
          <TabsTrigger 
            value="awaiting" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
          >
            Awaiting Customer
          </TabsTrigger>
          <TabsTrigger 
            value="history" 
            className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto"
          >
            Payment History
          </TabsTrigger>
        </TabsList>

        {['action_required', 'awaiting', 'history'].map((tabValue) => {
          const filteredPayments = payments.filter(p => {
            if (tabValue === 'action_required') return p.status === 'pending_verification';
            if (tabValue === 'awaiting') return p.status === 'pending';
            return p.status === 'paid' || p.status === 'verified';
          });

          return (
            <TabsContent key={tabValue} value={tabValue} className="mt-0 border-none outline-none">
              <div className="grid gap-6">
                {filteredPayments.length === 0 ? (
                  <div className="text-center py-20 bg-card editorial-shadow border border-dashed border-border/20 rounded-md">
                    <DollarSign className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
                    <h3 className="font-headline text-xl mb-2">No payments here</h3>
                    <p className="text-muted-foreground text-sm">
                      {tabValue === 'action_required' && "You're all caught up! No receipts need verification."}
                      {tabValue === 'awaiting' && "No outstanding payment requests."}
                      {tabValue === 'history' && "Verified payments will appear here."}
                    </p>
                  </div>
                ) : (
                  filteredPayments.map((payment) => (
                    <div 
                      key={payment.id} 
                      id={`payment-${payment.id}`}
                      className={cn(
                        "bg-card p-8 editorial-shadow transition-all border-l-2",
                        payment.status === 'pending_verification' 
                          ? "border-blue-500 bg-blue-500/[0.02]" 
                          : "border-primary/10",
                        (payment.id === requestId || (payment.inquiry as any)?.id === inquiryId) && "border-primary bg-primary/5 ring-2 ring-primary ring-offset-2"
                      )}
                    >
                      <div className="flex flex-col lg:flex-row justify-between gap-8">
                        <div className="flex-1 space-y-4">
                          <div className="flex items-center justify-between lg:justify-start lg:gap-6">
                            <div className="flex items-center gap-3">
                              <span className="material-symbols-outlined text-primary/60">receipt_long</span>
                              <h3 className="font-headline text-lg">{payment.description}</h3>
                            </div>
                            {getStatusBadge(payment.status)}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 border-y border-border/5">
                            <div className="space-y-1">
                              <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40 flex items-center gap-1">
                                <User className="w-2 h-2" /> Submitter
                              </span>
                              <p className="text-sm font-label font-bold uppercase">{payment.inquiry?.full_name || 'System Request'}</p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40 flex items-center gap-1">
                                <Building className="w-2 h-2" /> Property
                              </span>
                              <p className="text-sm font-label">{payment.inquiry?.property?.title || 'General'}</p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40">Amount DUE</span>
                              <p className="text-sm font-label font-black text-primary">
                                ₫{payment.amount_vnd.toLocaleString()} / ${payment.amount_usd}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/40">Timestamp</span>
                              <p className="text-[10px] text-muted-foreground uppercase">{new Date(payment.created_at).toLocaleString()}</p>
                            </div>
                          </div>
                        </div>

                        <div className="lg:w-80 shrink-0 flex flex-col gap-4">
                          {payment.receipt_url ? (
                            <div className="space-y-3">
                              <div 
                                className="aspect-[4/3] rounded-sm overflow-hidden border border-border/20 relative group cursor-pointer"
                                onClick={() => window.open(payment.receipt_url!, '_blank')}
                              >
                                <img 
                                  src={payment.receipt_url} 
                                  alt="Receipt" 
                                  className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                  <Eye className="text-white w-6 h-6" />
                                </div>
                              </div>
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full text-[10px] uppercase font-label tracking-widest h-8"
                                onClick={() => window.open(payment.receipt_url!, '_blank')}
                              >
                                <ExternalLink className="w-3 h-3 mr-2" /> Open Receipt
                              </Button>
                            </div>
                          ) : (
                            <div className="aspect-[4/3] rounded-sm border-2 border-dashed border-border/10 flex flex-col items-center justify-center text-muted-foreground/20 italic text-xs">
                              No receipt uploaded
                            </div>
                          )}

                          {payment.status === 'pending_verification' && (
                            <div className="flex gap-2">
                              <Button 
                                onClick={() => updatePaymentStatus(payment.id, 'paid')}
                                disabled={!!verifying}
                                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] uppercase tracking-widest py-4"
                              >
                                {verifying === payment.id ? <Loader2 className="w-3 h-3 animate-spin"/> : <CheckCircle2 className="w-3 h-3 mr-2" />}
                                Approve
                              </Button>
                              <Button 
                                onClick={() => updatePaymentStatus(payment.id, 'pending')}
                                disabled={!!verifying}
                                variant="destructive"
                                className="flex-1 font-bold text-[10px] uppercase tracking-widest py-4"
                              >
                                {verifying === payment.id ? <Loader2 className="w-3 h-3 animate-spin"/> : <XCircle className="w-3 h-3 mr-2" />}
                                Reject
                              </Button>
                            </div>
                          )}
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
    </div>
  );
};

export default AdminPaymentManagement;
