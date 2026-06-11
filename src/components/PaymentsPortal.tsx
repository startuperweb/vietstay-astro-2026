import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, DollarSign, ExternalLink, QrCode, UploadCloud, CheckCircle2, ChevronLeft, Copy, Check, Download, XCircle } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { AppProvider } from '@/components/SharedProvider';
import { cn } from '@/lib/utils';
import DashboardLayout from '@/components/layout/DashboardLayout';

interface PaymentRequest {
  id: string;
  amount_usd: number;
  amount_vnd: number;
  description: string;
  status: string;
  created_at: string;
  payment_method?: string | null;
  inquiry_id?: string | null;
  inquiry?: {
    property: {
      title: string;
    };
  } | null;
  expires_at?: string | null;
}

const PaymentsPortalContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [payments, setPayments] = useState<PaymentRequest[]>([]);
  const [fetching, setFetching] = useState(true);
  const [activePayment, setActivePayment] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'stripe' | 'vietqr' | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const { toast } = useToast();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const requestIdParam = searchParams?.get('requestId');

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast({ title: "Copied", description: `${field} copied to clipboard.` });
    setTimeout(() => setCopiedField(null), 2000);
  };

  useEffect(() => {
    if (user && !loading) {
      fetchPayments();
    }
  }, [user, loading]);

  useEffect(() => {
    if (requestIdParam && payments.length > 0) {
      const payment = payments.find(p => p.id === requestIdParam);
      if (payment) {
        setActivePayment(payment.id);
        setTimeout(() => {
          const element = document.getElementById(`payment-card-${payment.id}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('ring-2', 'ring-primary', 'ring-offset-4');
          }
        }, 500);
      }
    }
  }, [requestIdParam, payments]);

  const fetchPayments = async () => {
    if (!user?.id) return;
    try {
      setFetching(true);
      const { data, error } = await supabase
        .from('payment_requests')
        .select(`
          id, inquiry_id, amount_usd, amount_vnd, description, status, created_at, payment_method, expires_at,
          inquiry:inquiries(property:properties(title))
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      // The nested join returns an object or array. Handle properly.
      const formatted = (data as any[]).map(p => ({
        ...p,
        inquiry: Array.isArray(p.inquiry) ? p.inquiry[0] : p.inquiry
      })) as PaymentRequest[];

      setPayments(formatted);
    } catch (error) {
      console.error('Error fetching payments:', error);
      toast({ title: "Error", description: "Failed to load payment requests.", variant: "destructive" });
    } finally {
      setFetching(false);
    }
  };

  const handleStripeCheckout = async (paymentId: string) => {
    toast({ title: "Redirecting to Stripe", description: "This feature is coming soon!" });
    // TODO: Call edge function to create Stripe Checkout Session
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleConfirmPayment = async (paymentId: string) => {
    if (!selectedFile) return;

    try {
      setUploadingReceipt(true);
      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${paymentId}_${Date.now()}.${fileExt}`;
      const filePath = `${user?.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('receipts')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('payment_requests')
        .update({
          payment_method: 'vietqr',
          receipt_url: publicUrlData.publicUrl,
          status: 'pending_verification'
        })
        .eq('id', paymentId);

      if (updateError) throw updateError;

      // Log the event if it's linked to an inquiry
      const payment = payments.find(p => p.id === paymentId);
      if (payment?.inquiry_id) {
        await supabase.from('inquiry_events').insert({
          inquiry_id: payment.inquiry_id,
          event_type: 'receipt_uploaded',
          notes: { receipt_url: publicUrlData.publicUrl }
        });

        // Trigger email notification to admin
        await supabase.functions.invoke('send-inquiry-notification', {
          body: {
            action: 'receipt_uploaded',
            inquiry_id: payment.inquiry_id,
            full_name: (payment as any).inquiry?.full_name || user?.email?.split('@')[0] || 'Customer',
            amount_vnd: payment.amount_vnd,
            receipt_url: publicUrlData.publicUrl
          }
        });
      }

      toast({ title: "Receipt Submitted", description: "Your receipt has been sent for verification. We will notify you once confirmed." });
      
      // Reset state and refresh
      setSelectedFile(null);
      setPaymentMethod(null);
      setActivePayment(null);
      fetchPayments();

    } catch (error: any) {
      console.error('Error submitting payment:', error);
      toast({ title: "Submission Failed", description: error.message || "Could not submit your receipt.", variant: "destructive" });
    } finally {
      setUploadingReceipt(false);
    }
  };

  if (loading || fetching) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground">Loading payments...</p>
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
        <DollarSign className="h-16 w-16 text-muted-foreground mb-4 opacity-20" />
        <h2 className="text-2xl font-semibold mb-2">No Payment Requests</h2>
        <p className="text-muted-foreground max-w-md">
          You don't have any pending setup fees or holding deposits. If you are working with our concierge, they will appear here once requested.
        </p>
      </div>
    );
  }

  return (
    <DashboardLayout activeTab="payments" title="Payments & Invoices">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8 pt-8">

      <div className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">Payments & Invoices</h1>
        <p className="text-lg text-muted-foreground">Manage your concierge setup fees and property holding deposits securely.</p>
      </div>

      <div className="grid gap-8 mt-12 mb-12">
        {payments.map(payment => (
          <Card 
            key={payment.id} 
            id={`payment-card-${payment.id}`}
            className={cn(
              payment.status === 'paid' || payment.status === 'verified' ? 'bg-muted/30 border-primary/20' : 'border-primary/50 shadow-lg',
              payment.id === requestIdParam && "ring-2 ring-primary ring-offset-4"
            )}
          >
            <CardHeader className="flex flex-row items-start justify-between bg-muted/5 p-8 border-b">
              <div>
                <CardTitle className="text-xl text-primary">{payment.description}</CardTitle>
                <CardDescription className="mt-1">
                  Property: <span className="font-medium text-foreground">{payment.inquiry?.property?.title || 'Unknown Property'}</span>
                </CardDescription>
                <div className="text-sm text-muted-foreground mt-1">
                  Issued: {new Date(payment.created_at).toLocaleDateString()}
                </div>
                {payment.expires_at && (
                  <div className={cn(
                    "text-[10px] font-bold uppercase tracking-widest mt-2 px-2 py-1 inline-block rounded",
                    new Date(payment.expires_at) < new Date() ? "bg-red-100 text-red-700" : "bg-blue-50 text-blue-600"
                  )}>
                    {new Date(payment.expires_at) < new Date() ? "Expired" : `Deadline: ${new Date(payment.expires_at).toLocaleString()}`}
                  </div>
                )}
              </div>
              <div>
                {payment.status === 'pending' ? (
                  <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200 uppercase tracking-wider text-xs px-3 py-1">Awaiting Payment</Badge>
                ) : payment.status === 'pending_verification' ? (
                  <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-200 uppercase tracking-wider text-xs px-3 py-1">Verifying Receipt</Badge>
                ) : (
                  <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200 uppercase tracking-wider text-xs px-3 py-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Paid
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-12">
                
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">International Checkout:</p>
                  <p className="text-4xl font-bold tracking-tight">${payment.amount_usd}</p>
                </div>
                
                <div className="hidden md:block h-16 w-px bg-border/60"></div>
                
                <div className="space-y-2 text-right md:text-left">
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Local Vietnamese Transfer:</p>
                  <p className="text-4xl font-bold tracking-tight text-primary">
                    {payment.amount_vnd.toLocaleString('vi-VN')} <span className="text-2xl font-normal ml-1">VND</span>
                  </p>
                </div>

              </div>

              {/* Payment Actions for Pending Invoices */}
              {payment.status === 'pending' && (
                <div className="mt-8 pt-6 border-t">
                  {activePayment === payment.id ? (
                    <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                      <h4 className="font-semibold text-lg border-b pb-2 mb-4">Select Payment Method</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Stripe Option */}
                        <div 
                          className="p-4 rounded-xl border-2 border-muted opacity-60 cursor-not-allowed bg-muted/5 relative group"
                        >
                          <Badge className="absolute -top-2 -right-2 bg-yellow-500 text-black font-bold text-[10px] uppercase tracking-tighter shadow-sm z-20">Coming Soon</Badge>
                          <div className="flex items-center gap-3 mb-2">
                            <ExternalLink className="w-5 h-5 text-muted-foreground" />
                            <h5 className="font-bold">International Card (Stripe)</h5>
                          </div>
                          <p className="text-sm text-muted-foreground mb-4">Pay securely with any foreign Visa, Mastercard, or Amex.</p>
                          <p className="font-semibold text-lg">${payment.amount_usd}</p>
                        </div>

                        {/* VietQR Option */}
                        <div 
                          className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === 'vietqr' ? 'border-primary bg-primary/5' : 'border-muted hover:border-primary/50'}`}
                          onClick={() => setPaymentMethod('vietqr')}
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <QrCode className={`w-5 h-5 ${paymentMethod === 'vietqr' ? 'text-primary' : 'text-muted-foreground'}`} />
                            <h5 className="font-bold">Local Bank Transfer (VietQR)</h5>
                          </div>
                          <p className="text-sm text-muted-foreground mb-4">0% fees. Scan with your Vietnamese banking app or Momo.</p>
                          <p className="font-semibold text-lg text-primary">{payment.amount_vnd.toLocaleString()} VND</p>
                        </div>
                      </div>

                      {/* Selected Method Actions */}
                      {paymentMethod === 'stripe' && (
                         <div className="mt-4 p-4 border rounded-lg bg-card text-center space-y-4">
                           <p className="text-sm text-muted-foreground">You will be securely redirected to Stripe Checkout.</p>
                           <Button onClick={() => handleStripeCheckout(payment.id)} size="lg" className="w-full md:w-auto">
                             Proceed to Stripe Checkout
                           </Button>
                         </div>
                      )}

                      {paymentMethod === 'vietqr' && (
                         <div className="mt-4 p-6 border rounded-lg bg-card flex flex-col items-center text-center space-y-6">
                            <div className="bg-white p-8 rounded-2xl shadow-inner border border-primary/10 relative group">
                              <div className="relative">
                                <img 
                                  src={`https://img.vietqr.io/image/970405-66666666666-compact2.jpg?amount=${payment.amount_vnd}&addInfo=VietStay%20Fee%20${payment.id.substring(0,6)}`} 
                                  alt="VietQR Code" 
                                  className="w-72 h-72 object-contain mx-auto transition-transform group-hover:scale-105"
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                />
                                <a 
                                  href={`https://img.vietqr.io/image/970405-66666666666-compact2.jpg?amount=${payment.amount_vnd}&addInfo=VietStay%20Fee%20${payment.id.substring(0,6)}`} 
                                  download={`VietStay_QR_${payment.id.substring(0,6)}.jpg`}
                                  target="_blank"
                                  className="absolute bottom-0 right-0 bg-primary p-2 rounded-full text-white shadow-lg hover:scale-110 transition-all"
                                  title="Download QR"
                                >
                                  <Download className="w-4 h-4" />
                                </a>
                              </div>
                              <div className="mt-4 text-sm font-semibold text-primary uppercase tracking-widest">Scan with Momo or Bank App</div>
                              <div className="mt-1 text-xs text-muted-foreground">VietQR Integration Ready</div>
                            </div>

                            {/* Copyable Details Section */}
                            <div className="w-full max-w-sm grid gap-3 text-left">
                              <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                                <div className="flex justify-between items-center group/item" onClick={() => copyToClipboard('Nam A Bank', 'Bank Name')}>
                                  <div className="space-y-0.5">
                                    <p className="text-[10px] uppercase tracking-tighter text-muted-foreground font-bold">Bank Name</p>
                                    <p className="text-sm font-bold">Nam A Bank</p>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover/item:opacity-100">
                                    {copiedField === 'Bank Name' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                  </Button>
                                </div>
                                <div className="flex justify-between items-center group/item" onClick={() => copyToClipboard('66666666666', 'Account Number')}>
                                  <div className="space-y-0.5">
                                    <p className="text-[10px] uppercase tracking-tighter text-muted-foreground font-bold">Account Number</p>
                                    <p className="text-sm font-bold tracking-widest">66666666666</p>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover/item:opacity-100">
                                    {copiedField === 'Account Number' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                  </Button>
                                </div>
                                <div className="flex justify-between items-center group/item" onClick={() => copyToClipboard('VIETSTAY', 'Account Holder')}>
                                  <div className="space-y-0.5">
                                    <p className="text-[10px] uppercase tracking-tighter text-muted-foreground font-bold">Account Holder</p>
                                    <p className="text-sm font-bold">VIETSTAY</p>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover/item:opacity-100">
                                    {copiedField === 'Account Holder' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                  </Button>
                                </div>
                                <div className="flex justify-between items-center group/item" onClick={() => copyToClipboard(`VietStay Fee ${payment.id.substring(0,6)}`, 'Transfer Content')}>
                                  <div className="space-y-0.5">
                                    <p className="text-[10px] uppercase tracking-tighter text-muted-foreground font-bold">Transfer Content</p>
                                    <p className="text-sm font-bold text-primary">VietStay Fee {payment.id.substring(0,6)}</p>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover/item:opacity-100">
                                    {copiedField === 'Transfer Content' ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                                  </Button>
                                </div>
                              </div>
                            </div>
                                                      <div className="w-full max-w-sm space-y-4">
                              <div className="space-y-2">
                                <Label>Upload Payment Receipt</Label>
                                <div className="flex gap-2 items-center">
                                  <Input 
                                    type="file" 
                                    accept="image/*,.pdf" 
                                    onChange={(e) => handleFileSelect(e)} 
                                    disabled={uploadingReceipt}
                                  />
                                </div>
                              </div>
                              
                              {selectedFile && (
                                <div className="p-4 border border-dashed border-primary/20 rounded-lg bg-primary/5 animate-in fade-in zoom-in-95 duration-300">
                                  <div className="flex items-center justify-between mb-3 text-left">
                                    <div className="flex items-center gap-2 text-xs">
                                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                                      <span className="font-semibold truncate max-w-[200px]">{selectedFile.name}</span>
                                    </div>
                                    <span className="text-[9px] text-muted-foreground">READY</span>
                                  </div>
                                  <Button 
                                    onClick={() => handleConfirmPayment(payment.id)} 
                                    disabled={uploadingReceipt}
                                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold"
                                  >
                                    {uploadingReceipt ? <Loader2 className="w-4 h-4 animate-spin mr-2"/> : <UploadCloud className="w-4 h-4 mr-2" />}
                                    Confirm & Submit Receipt
                                  </Button>
                                </div>
                              )}
                              
                              {uploadingReceipt && !selectedFile && <p className="text-xs text-primary flex items-center justify-center gap-1 mt-2"><Loader2 className="w-3 h-3 animate-spin"/> Uploading...</p>}
                            </div>
                         </div>
                      )}
                      
                      <Button variant="ghost" className="w-full mt-2" onClick={() => { setActivePayment(null); setPaymentMethod(null); }}>Cancel</Button>
                    </div>
                  ) : (
                    <Button 
                      className="w-full md:w-auto text-lg py-6"
                      onClick={() => setActivePayment(payment.id)}
                      disabled={payment.expires_at ? new Date(payment.expires_at) < new Date() : false}
                    >
                      <DollarSign className="w-5 h-5 mr-2" /> 
                      {payment.expires_at && new Date(payment.expires_at) < new Date() ? "Link Expired" : "Pay Now"}
                    </Button>
                  )}
                </div>
              )}

              {payment.status === 'pending' && payment.expires_at && new Date(payment.expires_at) < new Date() && (
                <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-lg">
                  <p className="text-sm text-red-800 flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    This payment link has expired. Please contact your concierge to issue a new request.
                  </p>
                </div>
              )}

            </CardContent>
          </Card>
        ))}
      </div>
      </div>
    </DashboardLayout>
  );
};

export default function PaymentsPortal() {
  return (
    <AppProvider>
      <PaymentsPortalContent />
    </AppProvider>
  );
}
