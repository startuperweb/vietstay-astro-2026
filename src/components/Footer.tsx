import React from 'react';
import { Phone, MessageCircle, Mail, MapPin, Clock } from 'lucide-react';
import { useTheme } from 'next-themes';

const Footer = () => {
  const { theme } = useTheme();
  const logoColor = theme === 'dark' ? "#D4AF37" : "hsl(38 45% 35%)";

  return (
    <footer className="bg-card border-t border-border">
      <div className="container mx-auto px-4 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <svg width="36" height="36" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Outer V */}
                <path d="M25 22 L50 78 L75 22"
                  stroke={logoColor}
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round" />

                {/* Inner V */}
                <path d="M37 22 L50 50 L63 22"
                  stroke={logoColor}
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round" />
              </svg>
              <span className="text-lg sm:text-xl font-serif font-bold text-foreground tracking-wide">VietStay</span>
            </div>
            <p className="text-muted-foreground mb-4">Your trusted Vietnamese rental agency. We specialize in finding the perfect apartments in Da Nang and Hoi An.</p>
            <div className="flex items-center text-sm text-muted-foreground">
              <MapPin className="w-4 h-4 mr-2" />
              <span>Da Nang & Hoi An, Vietnam</span>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-foreground mb-4">Contact Us</h3>
            <div className="space-y-3">
              <a href="/contact" className="flex items-center text-muted-foreground hover:text-primary transition-colors mb-2">
                <Mail className="w-4 h-4 mr-3 text-primary" />
                <span className="font-semibold">Inquiry Form</span>
              </a>
              <a href="https://wa.me/84777803109?text=Hi%20VietStay,%20I%20have%20a%20question%20about%20your%20properties" target="_blank" rel="noopener noreferrer" className="flex items-center text-muted-foreground hover:text-primary transition-colors">
                <MessageCircle className="w-4 h-4 mr-3 text-green-600" />
                <span>WhatsApp: +84 777 803 109</span>
              </a>
              <a href="tel:+84777803109" className="flex items-center space-x-3 text-muted-foreground hover:text-primary transition-colors">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                  <Phone className="w-4 h-4 text-primary" />
                </div>
                <span>Phone: +84 777 803 109</span>
              </a>
              <a href="mailto:contact@vietstay.app" className="flex items-center text-muted-foreground hover:text-primary transition-colors">
                <Mail className="w-5 h-5 mr-3 text-primary" />
                <span>contact@vietstay.app</span>
              </a>
            </div>
          </div>

          {/* Business Hours */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Business Hours</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-3" />
                <div>
                  <div>Monday - Friday: 8:00 AM - 8:00 PM</div>
                  <div>Saturday: 9:00 AM - 6:00 PM</div>
                  <div>Sunday: 10:00 AM - 4:00 PM</div>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              WhatsApp available 24/7 for urgent inquiries
            </p>
          </div>

          {/* Services */}
          <div>
            <h3 className="font-semibold text-foreground mb-4">Our Services</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Property viewings</li>
              <li>• Lease negotiations</li>
              <li>• Move-in assistance</li>
              <li>• Local area guidance</li>
              <li>• 24/7 tenant support</li>
              <li>• Maintenance coordination</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border pt-8 mt-8">
          <div className="flex flex-col sm:flex-row justify-between items-center text-sm text-muted-foreground">
            <div>© {new Date().getFullYear()} VietStay. All rights reserved.</div>
            <div className="mt-4 sm:mt-0">
              Licensed Vietnamese Real Estate Agency
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;