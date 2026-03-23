import React from 'react';
import { Phone, MessageCircle, Mail, Clock, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const AgencyContact = () => {
  const whatsappNumber = "+84777803109"; // Replace with actual WhatsApp number
  const phoneNumber = "+84777803109"; // Replace with actual phone number
  const email = "contact@vietstay.app"; // Replace with actual email

  const handleWhatsAppClick = (message?: string) => {
    const encodedMessage = encodeURIComponent(message || "Hi VietStay! I'm interested in your properties and would like more information.");
    window.open(`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodedMessage}`, '_blank');
  };

  const handleZaloClick = () => {
    // Local number format for Zalo
    const zaloNumber = "0777803109";
    window.open(`https://zalo.me/${zaloNumber}`, '_blank');
  };

  const handlePhoneClick = () => {
    window.open(`tel:${phoneNumber}`, '_self');
  };

  const handleEmailClick = () => {
    window.open(`mailto:${email}?subject=Property Inquiry`, '_self');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-primary" />
          Contact VietStay
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-muted-foreground">
          Our property specialists are here to help you find your perfect home in Vietnam.
        </div>

        {/* Business Hours */}
        <div className="flex items-center gap-2 text-sm">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <span className="text-muted-foreground">Mon-Sat: 9AM-6PM ICT</span>
        </div>

        {/* Contact Options */}
        <div className="space-y-3">
          <Button
            variant="outline"
            className="w-full justify-start gap-3 bg-green-50 border-green-200 text-green-800 hover:bg-green-700 hover:text-white transition-all duration-300"
            onClick={() => handleWhatsAppClick()}
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp: {whatsappNumber}
          </Button>

          <Button
            variant="outline"
            className="w-full justify-start gap-3 bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-700 hover:text-white transition-all duration-300"
            onClick={handleZaloClick}
          >
            <MessageSquare className="w-4 h-4" />
            Zalo: 0777 803 109
          </Button>

          <Button
            variant="outline"
            className="w-full justify-start gap-3 border-[#C5A065]/50 hover:bg-[#C5A065]/10"
            onClick={handlePhoneClick}
          >
            <Phone className="w-4 h-4" />
            Call: {phoneNumber}
          </Button>

          <Button
            variant="outline"
            className="w-full justify-start gap-3 border-[#C5A065]/50 hover:bg-[#C5A065]/10"
            onClick={handleEmailClick}
          >
            <Mail className="w-4 h-4" />
            Email Us
          </Button>
        </div>

        <div className="text-xs text-center text-muted-foreground border-t pt-3">
          Professional property management • No booking fees • Local expertise
        </div>
      </CardContent>
    </Card>
  );
};

export default AgencyContact;