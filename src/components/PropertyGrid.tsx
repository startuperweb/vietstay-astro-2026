import PropertyCard from './PropertyCard';
import { Button } from '@/components/ui/button';
import { Filter, SortAsc } from 'lucide-react';
import apartment1 from '@/assets/apartment-1.jpg';
import apartment2 from '@/assets/apartment-2.jpg';
import apartment3 from '@/assets/apartment-3.jpg';

const PropertyGrid = () => {
  const properties = [
    {
      id: '1',
      title: 'Modern Beachfront Apartment with Ocean View',
      location: 'My Khe Beach, Da Nang',
      price: 85,
      rating: 4.9,
      reviews: 127,
      image: apartment1,
      amenities: ['Strong WiFi', 'Beach Access', 'Parking'],
      type: 'Entire apartment',
      isNew: true
    },
    {
      id: '2',
      title: 'Luxury Rooftop Penthouse in City Center',
      location: 'Hoan Kiem, Hanoi',
      price: 120,
      rating: 4.8,
      reviews: 89,
      image: apartment2,
      amenities: ['Strong WiFi', 'Rooftop Terrace', 'Parking'],
      type: 'Entire apartment'
    },
    {
      id: '3',
      title: 'Cozy Traditional Vietnamese Apartment',
      location: 'Ba Dinh, Hanoi',
      price: 65,
      rating: 4.7,
      reviews: 156,
      image: apartment3,
      amenities: ['Strong WiFi', 'Traditional Decor', 'Kitchen'],
      type: 'Private room'
    },
    {
      id: '4',
      title: 'Designer Studio Near Dragon Bridge',
      location: 'Han River, Da Nang',
      price: 75,
      rating: 4.9,
      reviews: 203,
      image: apartment1,
      amenities: ['Strong WiFi', 'River View', 'Gym Access'],
      type: 'Studio'
    },
    {
      id: '5',
      title: 'Spacious Family Apartment with Garden',
      location: 'Tay Ho, Hanoi',
      price: 95,
      rating: 4.6,
      reviews: 74,
      image: apartment2,
      amenities: ['Strong WiFi', 'Garden', 'Family Friendly'],
      type: 'Entire apartment'
    },
    {
      id: '6',
      title: 'Minimalist Loft in French Quarter',
      location: 'Old Quarter, Hanoi',
      price: 110,
      rating: 4.8,
      reviews: 92,
      image: apartment3,
      amenities: ['Strong WiFi', 'Historic Area', 'Restaurants'],
      type: 'Loft'
    }
  ];

  return (
    <section className="py-16 bg-gradient-subtle">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Featured Properties
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Discover handpicked apartments in Vietnam's most beautiful cities
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row justify-between items-center mb-8 space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-4">
            <Button variant="outline" className="flex items-center space-x-2">
              <Filter className="w-4 h-4" />
              <span>Filters</span>
            </Button>
            <Button variant="outline" className="flex items-center space-x-2">
              <SortAsc className="w-4 h-4" />
              <span>Sort by Price</span>
            </Button>
          </div>
          
          <div className="text-sm text-muted-foreground">
            Showing {properties.length} properties
          </div>
        </div>

        {/* Property Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>

        {/* Load More */}
        <div className="text-center">
          <Button variant="outline" size="lg">
            Load More Properties
          </Button>
        </div>
      </div>
    </section>
  );
};

export default PropertyGrid;