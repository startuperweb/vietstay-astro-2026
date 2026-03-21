import React from 'react';
import { AppProvider } from '@/components/SharedProvider';
import AgencyContact from '@/components/agency/AgencyContact';
import ContactForm from '@/components/ContactForm';

const ContactPageContent = () => {
  return (
    <AppProvider>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
        <div className="space-y-8">
          <div>
            <h3 className="text-2xl font-serif text-primary mb-4">Our Agency</h3>
            <p className="text-muted-foreground">
              Our local experts are ready to assist you in person or via digital channels.
            </p>
          </div>
          <AgencyContact />
        </div>
        <ContactForm />
      </div>
    </AppProvider>
  );
};

export default ContactPageContent;
