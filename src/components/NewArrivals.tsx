import { AppProvider } from '@/components/SharedProvider';
import { Button } from '@/components/ui/button';
import { ChevronRight, ChevronLeft, ArrowRight } from 'lucide-react';
import PropertyCard from '@/components/PropertyCard';

interface NewArrivalsProps {
    properties: any[];
    loading: boolean;
}

const NewArrivalsContent: React.FC<NewArrivalsProps> = ({ properties, loading }) => {
    if (loading || !properties) return null;

    // Take top 4 for the carousel/grid
    const displayProps = properties.slice(0, 4);

    return (
        <section className="py-12 sm:py-20 bg-secondary/30"> {/* Subtle shade for separation */}
            <div className="container mx-auto px-4">
                <div className="flex justify-between items-end mb-8 sm:mb-12">
                    <div>
                        <h2 className="text-2xl sm:text-4xl font-serif text-foreground mb-2">New Arrivals</h2>
                        <div className="w-16 h-[1px] bg-[#C5A065]"></div>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {displayProps.map((property) => (
                        <PropertyCard key={property.id} property={property} source="home" />
                    ))}
                </div>
            </div>
        </section>
    );
};

export default function NewArrivals(props: NewArrivalsProps) {
    return (
        <AppProvider>
            <NewArrivalsContent {...props} />
        </AppProvider>
    );
}
