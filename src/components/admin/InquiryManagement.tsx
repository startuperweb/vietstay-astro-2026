import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Mail, Phone, Calendar, Clock, User, Building, Loader2, DollarSign } from 'lucide-react';
import AdminPaymentRequestModal from './AdminPaymentRequestModal';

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
  };
  user_id?: string;
}

interface InquiryManagementProps {
  inquiries?: Inquiry[]; // Make inquiries optional to handle loading state
  onUpdate: () => void;
}

const InquiryManagement: React.FC<InquiryManagementProps> = ({ inquiries, onUpdate }) => {
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [feeRequestInquiry, setFeeRequestInquiry] = useState<{ id: string; user_id?: string; full_name: string } | null>(null);
  const { toast } = useToast();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-blue-100 text-blue-800';
      case 'contacted': return 'bg-yellow-100 text-yellow-800';
      case 'viewed': return 'bg-purple-100 text-purple-800';
      case 'interested': return 'bg-green-100 text-green-800';
      case 'declined': return 'bg-red-100 text-red-800';
      case 'rented': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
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

      if (newStatus === 'rented') {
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

  // Handle loading state where inquiries are not yet available
  if (!inquiries) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Inquiry Management</h2>
          <p className="text-sm text-muted-foreground">Loading inquiries...</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-12">
            <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">Fetching latest inquiries</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Inquiry Management</h2>
        <p className="text-sm text-muted-foreground">
          {inquiries.length} total inquiries
        </p>
      </div>

      <div className="grid gap-4">
        {inquiries.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Mail className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No inquiries yet</h3>
              <p className="text-muted-foreground">
                When potential tenants submit inquiries, they'll appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          inquiries.map((inquiry) => (
            <Card key={inquiry.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      {inquiry.full_name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Building className="h-4 w-4 shrink-0" />
                      <a 
                        href={`/property/${inquiry.property.url_slug || inquiry.property.id}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-primary hover:underline transition-colors cursor-pointer line-clamp-1"
                      >
                        {inquiry.property.title}
                      </a>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(inquiry.status)}>
                      {inquiry.status}
                    </Badge>
                    <Select
                      value={inquiry.status}
                      onValueChange={(value) => updateInquiryStatus(inquiry, value)}
                      disabled={updatingStatus === inquiry.id}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="contacted">Contacted</SelectItem>
                        <SelectItem value="viewed">Viewed</SelectItem>
                        <SelectItem value="interested">Interested</SelectItem>
                        <SelectItem value="declined">Declined</SelectItem>
                        <SelectItem value="rented">Rented</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <a href={`mailto:${inquiry.email}`} className="text-primary hover:underline">
                      {inquiry.email}
                    </a>
                  </div>
                  
                  {inquiry.phone_number && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <a href={`tel:${inquiry.phone_number}`} className="text-primary hover:underline">
                        {inquiry.phone_number}
                      </a>
                    </div>
                  )}
                  
                  {inquiry.move_in_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>Move-in: {new Date(inquiry.move_in_date).toLocaleDateString()}</span>
                    </div>
                  )}
                  
                  {inquiry.length_of_stay && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>Duration: {inquiry.length_of_stay}</span>
                    </div>
                  )}
                </div>

                {inquiry.message && (
                  <div className="bg-muted rounded-lg p-4 mb-4">
                    <h4 className="font-semibold mb-2">Message:</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{inquiry.message}</p>
                  </div>
                )}

                <div className="flex justify-between items-center text-xs text-muted-foreground">
                  <span>Submitted: {formatDate(inquiry.created_at)}</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" asChild>
                      <a href={`mailto:${inquiry.email}`}>
                        <Mail className="h-3 w-3 mr-1" />
                        Reply
                      </a>
                    </Button>
                    {inquiry.phone_number && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={`tel:${inquiry.phone_number}`}>
                          <Phone className="h-3 w-3 mr-1" />
                          Call
                        </a>
                      </Button>
                    )}
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="text-primary border-primary/50 hover:bg-primary/10"
                      onClick={() => setFeeRequestInquiry({ id: inquiry.id, user_id: inquiry.user_id, full_name: inquiry.full_name })}
                    >
                      <DollarSign className="h-3 w-3 mr-1" />
                      Request Fee
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {feeRequestInquiry && (
        <AdminPaymentRequestModal
          isOpen={!!feeRequestInquiry}
          onClose={() => setFeeRequestInquiry(null)}
          inquiry={feeRequestInquiry}
        />
      )}
    </div>
  );
};

export default InquiryManagement;