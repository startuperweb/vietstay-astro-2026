import { Bot, Shield, MapPin, Clock } from 'lucide-react';

const Features = () => {
  const features = [
    {
      icon: Bot,
      title: 'AI-Powered Search',
      description: 'Find your perfect stay by simply describing what you want in natural language'
    },
    {
      icon: Shield,
      title: 'Verified Properties',
      description: 'All properties are personally verified by our local Vietnamese team'
    },
    {
      icon: MapPin,
      title: 'Local Expertise',
      description: 'Get insider knowledge about the best neighborhoods in Da Nang and Hanoi'
    },
    {
      icon: Clock,
      title: 'Instant Booking',
      description: 'Book your stay instantly with our streamlined reservation system'
    }
  ];

  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Why Choose VietStay?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            We're revolutionizing apartment rentals in Vietnam with cutting-edge technology and local expertise
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="text-center group">
              <div className="w-16 h-16 bg-gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:shadow-elegant transition-all duration-300 transform group-hover:scale-110">
                <feature.icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {feature.title}
              </h3>
              <p className="text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;