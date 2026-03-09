import { Bot, Shield, MapPin, Headphones } from 'lucide-react';

const Features = () => {
  const features = [
    {
      icon: Bot,
      title: 'AI-Powered Search',
      description: 'Find your perfect stay by simply describing what you want in natural language'
    },
    {
      icon: Shield,
      title: 'Full-Service Agency',
      description: 'We handle everything - from property viewings to lease negotiations and move-in coordination'
    },
    {
      icon: MapPin,
      title: 'Local Expertise',
      description: 'Get insider knowledge about the best neighborhoods in Da Nang and Hoi An from our local team'
    },
    {
      icon: Headphones,
      title: '24/7 Support',
      description: 'Direct WhatsApp and phone support throughout your rental journey - no middlemen'
    }
  ];

  return (
    <section className="py-12 sm:py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10 sm:mb-16">
          <h2 className="text-2xl sm:text-4xl font-bold text-foreground mb-4 font-serif">
            Why Choose VietStay?
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto px-4">
            Your trusted Vietnamese rental agency - we handle all the details so you can focus on finding your perfect home
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="text-center group">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:shadow-elegant transition-all duration-300 transform group-hover:scale-110 border border-primary/20">
                <feature.icon className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-3">
                {feature.title}
              </h3>
              <p className="text-sm sm:text-base text-muted-foreground">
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