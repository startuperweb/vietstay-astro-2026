import React, { useState } from 'react';
import { AppProvider } from '@/components/SharedProvider';
import PropertyCard from '@/components/PropertyCard';
import { Button } from '@/components/ui/button';
import { ArrowRight, ChevronDown } from 'lucide-react';

interface FeaturedGridProps {
    properties: any[];
    loading: boolean;
}

const FeaturedGridContent: React.FC<FeaturedGridProps> = ({ properties, loading }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    if (loading) {
        return <div className="container mx-auto px-4 py-20 text-center text-foreground">Loading featured collection...</div>;
    }

    if (!properties || properties.length === 0) {
        return null;
    }

    const displayedProperties = isExpanded ? properties : properties.slice(0, 3);
    const hasMore = properties.length > 3;

    return (
        <section className="py-20 bg-background">
            <div className="container mx-auto px-4">
                <div className="text-center mb-12 animate-fade-in-up">
                    <h2 className="text-3xl md:text-4xl font-serif text-foreground mb-4">Featured Properties</h2>
                    <div className="w-24 h-[1px] bg-[#C5A065] mx-auto"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
                    {displayedProperties.map((property) => (
                        <div key={property.id} className="transform hover:-translate-y-2 transition-transform duration-300 h-full">
                            <PropertyCard property={property} source="featured" />
                        </div>
                    ))}
                </div>

                {hasMore && (
                    <div className="text-center mt-16">
                        <Button
                            variant="outline"
                            className="border-primary text-primary hover:bg-primary hover:text-primary-foreground gap-2 px-8 py-6 text-lg rounded-none uppercase tracking-widest transition-all duration-300"
                            onClick={() => setIsExpanded(!isExpanded)}
                        >
                            {isExpanded ? (
                                <>Show Less <ChevronDown className="w-5 h-5 rotate-180 transition-transform duration-300" /></>
                            ) : (
                                <>View All Collection <ArrowRight className="w-5 h-5" /></>
                            )}
                        </Button>
                    </div>
                )}
            </div>
        </section>
    );
};

export default function FeaturedGrid(props: FeaturedGridProps) {
    return (
        <AppProvider>
            <FeaturedGridContent {...props} />
        </AppProvider>
    );
}
