import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Mail, Phone, Calendar, Clock, User, Building, MessageCircle, MessageSquare,
  Eye, DollarSign, ExternalLink 
} from 'lucide-react';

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
    title: string;
    address: string;
  };
}

interface AgencyInquiryManagementProps {
  inquiries: Inquiry[];
  onUpdate: () => void;
}

const AgencyInquiryManagement: React.FC<AgencyInquiryManagementProps> = ({ inquiries, onUpdate }) => {
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [responseMessage, setResponseMessage] = useState('');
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

  const getInquiryType = (message: string | null) => {
    if (!message) return 'General';
    if (message.includes('VIEWING REQUEST')) return 'Viewing Request';
    if (message.includes('BOOKING REQUEST')) return 'Booking Request';
    return 'General Inquiry';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Viewing Request': return <Eye className="w-4 h-4" />;
      case 'Booking Request': return <DollarSign className="w-4 h-4" />;
      default: return <MessageCircle className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Viewing Request': return 'bg-purple-100 text-purple-800';
      case 'Booking Request': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const updateInquiryStatus = async (inquiryId: string, newStatus: string) => {
    setUpdatingStatus(inquiryId);
    
    try {
      const { error } = await supabase
        .from('inquiries')
        .update({ status: newStatus })
        .eq('id', inquiryId);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: "Inquiry status has been updated successfully.",
      });

      onUpdate();
    } catch (error) {
      console.error('Error updating inquiry status:', error);
      toast({
        title: "Error",
        description: "Failed to update inquiry status.",
        variant: "destructive",
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleWhatsAppResponse = (inquiry: Inquiry) => {
    const type = getInquiryType(inquiry.message || null);
    const message = `Hi ${inquiry.full_name}! \n\nThanks for your ${type.toLowerCase()} for "${inquiry.property.title}".\n\n${responseMessage || 'Our team will get back to you shortly with more details.'}\n\nBest regards,\nVietStay Team`;

    const phoneNumber = inquiry.phone_number || "";
    const encodedMessage = encodeURIComponent(message);
    
    if (phoneNumber) {
      window.open(`https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}?text=${encodedMessage}`, '_blank');
    } else {
      toast({
        title: "No Phone Number",
        description: "This inquiry doesn't have a phone number for WhatsApp.",
        variant: "destructive",
      });
    }
  };

  const handleZaloResponse = (inquiry: Inquiry) => {
    const phoneNumber = inquiry.phone_number || "";
    if (phoneNumber) {
      window.open(`https://zalo.me/${phoneNumber.replace(/[^0-9]/g, '')}`, '_blank');
    } else {
      toast({
        title: "No Phone Number",
        description: "This inquiry doesn't have a phone number for Zalo.",
        variant: "destructive",
      });
    }
  };

  const handleEmailResponse = (inquiry: Inquiry) => {
    const type = getInquiryType(inquiry.message || null);
    const subject = `Re: ${type} - ${inquiry.property.title}`;
    const body = `Hi ${inquiry.full_name},\n\nThanks for your ${type.toLowerCase()} for "${inquiry.property.title}".\n\n${responseMessage || 'Our team will get back to you shortly with more details.'}\n\nBest regards,\nVietStay Team`;

    window.open(`mailto:${inquiry.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_self');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">Agency Inquiry Management</h2>
        <div className="text-sm text-muted-foreground">
          Total: {inquiries.length} | New: {inquiries.filter(i => i.status === 'new').length}
        </div>
      </div>

      {inquiries.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <MessageCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No inquiries yet</h3>
            <p className="text-muted-foreground">
              Inquiries from potential clients will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {inquiries.map((inquiry) => {
            const inquiryType = getInquiryType(inquiry.message || null);
            
            return (
              <Card key={inquiry.id} className={`${inquiry.status === 'new' ? 'border-l-4 border-l-blue-500' : ''}`}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex items-center gap-1">
                          {getTypeIcon(inquiryType)}
                          <Badge className={getTypeColor(inquiryType)}>
                            {inquiryType}
                          </Badge>
                        </div>
                        {inquiry.status === 'new' && (
                          <Badge className="bg-blue-100 text-blue-800 animate-pulse">
                            NEW
                          </Badge>
                        )}
                      </div>
                      
                      <h4 className="font-semibold text-lg mb-1">{inquiry.property.title}</h4>
                      <p className="text-sm text-muted-foreground mb-3">{inquiry.property.address}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <User className="w-4 h-4 text-muted-foreground" />
                            <span className="font-medium">{inquiry.full_name}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="w-4 h-4 text-muted-foreground" />
                            <a href={`mailto:${inquiry.email}`} className="text-blue-600 hover:underline">
                              {inquiry.email}
                            </a>
                          </div>
                          {inquiry.phone_number && (
                            <div className="flex items-center gap-2 text-sm">
                              <Phone className="w-4 h-4 text-muted-foreground" />
                              <span>{inquiry.phone_number}</span>
                            </div>
                          )}
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <span>{formatDate(inquiry.created_at)}</span>
                          </div>
                          {inquiry.move_in_date && (
                            <div className="flex items-center gap-2 text-sm">
                              <Calendar className="w-4 h-4 text-muted-foreground" />
                              <span>Move-in: {new Date(inquiry.move_in_date).toLocaleDateString()}</span>
                            </div>
                          )}
                          {inquiry.length_of_stay && (
                            <div className="flex items-center gap-2 text-sm">
                              <Building className="w-4 h-4 text-muted-foreground" />
                              <span>Duration: {inquiry.length_of_stay}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {inquiry.message && (
                        <div className="bg-muted rounded-lg p-3 mb-4">
                          <p className="text-sm whitespace-pre-wrap">{inquiry.message}</p>
                        </div>
                      )}
                    </div>

                    <div className="ml-4 space-y-2 min-w-[200px]">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-sm font-medium">Status:</span>
                        <Badge className={getStatusColor(inquiry.status)}>
                          {inquiry.status}
                        </Badge>
                      </div>

                      <Select
                        value={inquiry.status}
                        onValueChange={(value) => updateInquiryStatus(inquiry.id, value)}
                        disabled={updatingStatus === inquiry.id}
                      >
                        <SelectTrigger className="w-full">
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

                      <div className="flex flex-col gap-2">
                        {inquiry.phone_number && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full justify-start gap-2 bg-green-50 border-green-200 text-green-800 hover:bg-green-100"
                            onClick={() => {
                              setSelectedInquiry(inquiry);
                              setResponseMessage('');
                            }}
                          >
                            <MessageCircle className="w-4 h-4" />
                            WhatsApp Reply
                          </Button>
                        )}
                        
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full justify-start gap-2 bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100"
                            onClick={() => handleZaloResponse(inquiry)}
                          >
                            <MessageSquare className="w-4 h-4" />
                            Zalo Reply
                          </Button>
                        
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full justify-start gap-2"
                          onClick={() => {
                            setSelectedInquiry(inquiry);
                            setResponseMessage('');
                          }}
                        >
                          <Mail className="w-4 h-4" />
                          Email Reply
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Response Modal */}
      <Dialog open={!!selectedInquiry} onOpenChange={() => setSelectedInquiry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Respond to {selectedInquiry?.full_name} - {getInquiryType(selectedInquiry?.message || null)}
            </DialogTitle>
            <DialogDescription>
              Select a response method and add an optional custom message. If no custom message is provided, a default response will be sent.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Custom Message (optional)</label>
              <Textarea
                value={responseMessage}
                onChange={(e) => setResponseMessage(e.target.value)}
                placeholder="Add a custom message or leave blank for default response..."
                rows={4}
              />
            </div>

            <div className="flex gap-2">
              {selectedInquiry?.phone_number && (
                <>
                  <Button
                    className="flex-1 gap-2 bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      handleWhatsAppResponse(selectedInquiry);
                      setSelectedInquiry(null);
                    }}
                  >
                    <MessageCircle className="w-4 h-4" />
                    Send WhatsApp
                  </Button>

                  <Button
                    className="flex-1 gap-2 bg-blue-600 hover:bg-blue-700"
                    onClick={() => {
                      handleZaloResponse(selectedInquiry!);
                      setSelectedInquiry(null);
                    }}
                  >
                    <MessageSquare className="w-4 h-4" />
                    Send Zalo
                  </Button>
                </>
              )}
              
              <Button
                variant="outline"
                className="flex-1 gap-2"
                onClick={() => {
                  handleEmailResponse(selectedInquiry!);
                  setSelectedInquiry(null);
                }}
              >
                <Mail className="w-4 h-4" />
                Send Email
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgencyInquiryManagement;
