import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, DollarSign } from 'lucide-react';

interface AdminPaymentRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  inquiry: {
    id: string;
    user_id?: string;
    full_name: string;
  };
}

const AdminPaymentRequestModal: React.FC<AdminPaymentRequestModalProps> = ({ isOpen, onClose, onSuccess, inquiry }) => {
  const [description, setDescription] = useState('Concierge Relocation Package');
  const [customDescription, setCustomDescription] = useState('');
  const [amountUsd, setAmountUsd] = useState(150);
  const [amountVnd, setAmountVnd] = useState(3800000);
  const [expiryHours, setExpiryHours] = useState('48');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiry.user_id) {
      toast({ title: "Error", description: "This inquiry is not attached to a registered user account.", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const finalDescription = description === 'Custom' ? customDescription : description;
      
      const expiresAt = expiryHours === 'Never' 
        ? null 
        : new Date(Date.now() + parseInt(expiryHours) * 60 * 60 * 1000).toISOString();

      const { error } = await supabase.from('payment_requests').insert({
        inquiry_id: inquiry.id,
        user_id: inquiry.user_id,
        amount_usd: amountUsd,
        amount_vnd: amountVnd,
        description: finalDescription,
        status: 'pending',
        expires_at: expiresAt
      });

      if (error) throw error;
      
      // Append system note to inquiry and update status
      const { data: inquiryData } = await supabase
        .from('inquiries')
        .select('message')
        .eq('id', inquiry.id)
        .single();
        
      if (inquiryData) {
        // Record the event in inquiry_events table
        await supabase.from('inquiry_events').insert({
          inquiry_id: inquiry.id,
          event_type: 'payment_requested',
          new_value: 'contacted',
          notes: { 
            description: finalDescription, 
            amount_vnd: amountVnd, 
            amount_usd: amountUsd 
          }
        });

        // Update inquiry status only
        await supabase
          .from('inquiries')
          .update({ 
            status: 'contacted'
          })
          .eq('id', inquiry.id);
      }

      toast({ title: "Success", description: "Payment request sent to user successfully!" });
      if (onSuccess) onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error creating payment request:', error);
      toast({ title: "Error", description: error.message || "Failed to create payment request.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDescriptionChange = (value: string) => {
    setDescription(value);
    if (value === 'Concierge Relocation Package') {
      setAmountUsd(150);
      setAmountVnd(3800000); // Rough default conversion
    } else if (value === 'Property Holding Deposit') {
      setAmountUsd(100);
      setAmountVnd(2500000);
    } else {
      setAmountUsd(0);
      setAmountVnd(0);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border/10 p-0 overflow-hidden editorial-shadow rounded-none">
        <DialogHeader className="p-8 border-b border-border/5">
          <DialogTitle className="font-headline text-2xl flex items-center gap-3">
            <span className="material-symbols-outlined text-primary">payments</span>
            Concierge Fee Request
          </DialogTitle>
          <DialogDescription className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 mt-2">
            Generating direct member invoice for {inquiry.full_name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="space-y-2">
            <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Service Designation</Label>
            <Select value={description} onValueChange={handleDescriptionChange}>
              <SelectTrigger className="bg-transparent border-border/20 rounded-none font-label text-sm h-11">
                <SelectValue placeholder="Select service type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Concierge Relocation Package" className="text-sm font-label">Concierge Relocation Package</SelectItem>
                <SelectItem value="Property Holding Deposit" className="text-sm font-label">Property Holding Deposit</SelectItem>
                <SelectItem value="Custom" className="text-sm font-label">Custom Designation...</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {description === 'Custom' && (
            <div>
              <Label htmlFor="customDescription">Custom Description *</Label>
              <Input
                id="customDescription"
                placeholder="E.g., 2 Months Rent Advance"
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                required
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Amount (USD)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">$</span>
                <Input
                  id="amountUsd"
                  type="number"
                  min="1"
                  step="0.01"
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(parseFloat(e.target.value))}
                  className="bg-transparent border-border/20 rounded-none pl-7 font-label text-sm h-11"
                  required
                />
              </div>
              <p className="text-[8px] font-label uppercase text-muted-foreground/40 mt-1">International Stripe Processing</p>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Amount (VND)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₫</span>
                <Input
                  id="amountVnd"
                  type="number"
                  min="1000"
                  step="1000"
                  value={amountVnd}
                  onChange={(e) => setAmountVnd(parseFloat(e.target.value))}
                  className="bg-transparent border-border/20 rounded-none pl-7 font-label text-sm h-11"
                  required
                />
              </div>
              <p className="text-[8px] font-label uppercase text-muted-foreground/40 mt-1">Local VietQR Generation</p>
            </div>
             <div className="space-y-2">
              <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Payment Deadline (Expiry)</Label>
              <Select value={expiryHours} onValueChange={setExpiryHours}>
                <SelectTrigger className="bg-transparent border-border/20 rounded-none font-label text-sm h-11">
                  <SelectValue placeholder="Select deadline" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="24" className="text-sm font-label">24 Hours (Express)</SelectItem>
                  <SelectItem value="48" className="text-sm font-label">48 Hours (Standard)</SelectItem>
                  <SelectItem value="72" className="text-sm font-label">72 Hours (Relaxed)</SelectItem>
                  <SelectItem value="168" className="text-sm font-label">1 Week</SelectItem>
                  <SelectItem value="Never" className="text-sm font-label">No Deadline</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[8px] font-label uppercase text-muted-foreground/40 mt-1">Request will expire after this time.</p>
            </div>
          </div>

          <div className="flex justify-end gap-4 pt-6 mt-4 border-t border-border/5">
            <button 
                type="button" 
                onClick={onClose}
                className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/40 hover:text-foreground transition-colors"
             >
              Dismiss
            </button>
            <button 
                type="submit" 
                disabled={isSubmitting || !inquiry.user_id}
                className="text-[10px] font-label uppercase tracking-widest bg-primary text-primary-foreground px-8 py-3 hover:opacity-90 transition-all disabled:opacity-30 flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-sm">send</span>
                  Issue Request
                </>
              )}
            </button>
          </div>
          
          {!inquiry.user_id && (
            <p className="text-sm text-red-500 text-center">
              Cannot request fee: This inquiry is not linked to a registered User ID.
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdminPaymentRequestModal;
