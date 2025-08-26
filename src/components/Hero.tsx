import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MapPin, Calendar, Users } from 'lucide-react';
import heroImage from '@/assets/hero-danang.jpg';

const Hero = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState('');
  const [dates, setDates] = useState('');
  const [guests, setGuests] = useState('');

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0">
        <img 
          src={heroImage} 
          alt="Beautiful Da Nang coastal apartments" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/30"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            Discover Your Perfect
            <span className="block bg-gradient-to-r from-primary-glow to-secondary bg-clip-text text-transparent">
              Vietnamese Home
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-2xl mx-auto">
            Find stunning apartments in Da Nang and Hanoi with AI-powered search that understands exactly what you're looking for
          </p>

          {/* Search Card */}
          <div className="bg-white/10 backdrop-blur-glass rounded-2xl p-8 border border-white/20 shadow-elegant">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                <Input 
                  placeholder="Where to stay?"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="pl-10 bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-white/50"
                />
              </div>
              
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                <Input 
                  placeholder="Check-in / Check-out"
                  value={dates}
                  onChange={(e) => setDates(e.target.value)}
                  className="pl-10 bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-white/50"
                />
              </div>
              
              <div className="relative">
                <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/60 w-5 h-5" />
                <Input 
                  placeholder="Guests"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="pl-10 bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:border-white/50"
                />
              </div>
              
              <Button variant="hero" size="lg" className="w-full">
                <Search className="w-5 h-5" />
                Search
              </Button>
            </div>

            {/* AI Search */}
            <div className="border-t border-white/20 pt-6">
              <p className="text-white/80 mb-3 text-sm">Or try our AI-powered search:</p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Input 
                  placeholder="e.g., 'Airy apartment close to the beach with strong wifi'"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-white/20 border-white/30 text-white placeholder:text-white/50 focus:border-white/50"
                />
                <Button variant="glass" size="lg">
                  Ask AI
                </Button>
              </div>
            </div>
          </div>

          {/* Quick Suggestions */}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {[
              'Beachfront apartments',
              'City center locations',
              'Pet-friendly places',
              'Rooftop terraces'
            ].map((suggestion) => (
              <Button 
                key={suggestion}
                variant="glass" 
                size="sm"
                className="text-sm"
              >
                {suggestion}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;