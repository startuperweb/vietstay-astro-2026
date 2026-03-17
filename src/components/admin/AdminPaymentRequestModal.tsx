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
  inquiry: {
    id: string;
    user_id?: string;
    full_name: string;
  };
}

const AdminPaymentRequestModal: React.FC<AdminPaymentRequestModalProps> = ({ isOpen, onClose, inquiry }) => {
  const [description, setDescription] = useState('Concierge Relocation Package');
  const [customDescription, setCustomDescription] = useState('');
  const [amountUsd, setAmountUsd] = useState(150);
  const [amountVnd, setAmountVnd] = useState(3800000);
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
      
      const { error } = await supabase.from('payment_requests').insert({
        inquiry_id: inquiry.id,
        user_id: inquiry.user_id,
        amount_usd: amountUsd,
        amount_vnd: amountVnd,
        description: finalDescription,
        status: 'pending'
      });

      if (error) throw error;
      
      toast({ title: "Success", description: "Payment request sent to user successfully!" });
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-primary" />
            Request Fee from {inquiry.full_name}
          </DialogTitle>
          <DialogDescription>
            Generate an invoice for concierge services or a holding deposit. The user will be able to pay this via Stripe or VietQR.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="description">Fee Type</Label>
            <Select value={description} onValueChange={handleDescriptionChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select fee type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Concierge Relocation Package">Concierge Relocation Package</SelectItem>
                <SelectItem value="Property Holding Deposit">Property Holding Deposit</SelectItem>
                <SelectItem value="Custom">Custom...</SelectItem>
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
            <div>
              <Label htmlFor="amountUsd">Amount (USD) *</Label>
              <Input
                id="amountUsd"
                type="number"
                min="1"
                step="0.01"
                value={amountUsd}
                onChange={(e) => setAmountUsd(parseFloat(e.target.value))}
                required
              />
              <p className="text-xs text-muted-foreground mt-1">Used for Stripe Checkout</p>
            </div>
            <div>
              <Label htmlFor="amountVnd">Amount (VND) *</Label>
              <Input
                id="amountVnd"
                type="number"
                min="1000"
                step="1000"
                value={amountVnd}
                onChange={(e) => setAmountVnd(parseFloat(e.target.value))}
                required
              />
              <p className="text-xs text-muted-foreground mt-1">Used for VietQR generation</p>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !inquiry.user_id} className="gap-2">
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <DollarSign className="w-4 h-4" />
                  Send Request
                </>
              )}
            </Button>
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
