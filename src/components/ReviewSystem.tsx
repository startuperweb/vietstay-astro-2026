import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Star, User, MessageSquare } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Review {
  id: string;
  rating: number;
  title: string;
  comment: string;
  created_at: string;
  profiles: {
    full_name: string;
  };
}

interface ReviewSystemProps {
  propertyId: string;
  canReview?: boolean;
  bookingId?: string;
}

const ReviewSystem: React.FC<ReviewSystemProps> = ({ propertyId, canReview = false, bookingId }) => {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  
  const [newReview, setNewReview] = useState({
    rating: 0,
    title: '',
    comment: ''
  });

  useEffect(() => {
    fetchReviews();
    if (user && canReview) {
      checkExistingReview();
    }
  }, [propertyId, user, canReview]);

  const fetchReviews = async () => {
    const { data, error } = await supabase
      .from('reviews')
      .select('id, rating, title, comment, created_at, user_id')
      .eq('property_id', propertyId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reviews:', error);
    } else {
      // Get user profiles using secure function that only returns safe info
      const userIds = [...new Set(data?.map(r => r.user_id))];
      const profilePromises = userIds.map(userId => 
        supabase.rpc('get_public_profile_info', { profile_user_id: userId })
      );
      
      const profileResults = await Promise.all(profilePromises);
      const profileMap = new Map();
      
      profileResults.forEach((result, index) => {
        if (result.data && result.data.length > 0) {
          profileMap.set(userIds[index], result.data[0]);
        }
      });
      
      const reviewsWithProfiles = data?.map(review => ({
        ...review,
        profiles: profileMap.get(review.user_id) || { full_name: 'Anonymous' }
      })) || [];

      setReviews(reviewsWithProfiles);
      
      // Calculate average rating
      if (reviewsWithProfiles.length > 0) {
        const avg = reviewsWithProfiles.reduce((sum, review) => sum + review.rating, 0) / reviewsWithProfiles.length;
        setAverageRating(Math.round(avg * 10) / 10);
      }
    }
  };

  const checkExistingReview = async () => {
    if (!user) return;

    const query = supabase
      .from('reviews')
      .select('id')
      .eq('property_id', propertyId)
      .eq('user_id', user.id);

    if (bookingId) {
      query.eq('booking_id', bookingId);
    }

    const { data, error } = await query;

    if (!error && data && data.length > 0) {
      setHasReviewed(true);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !canReview) {
      toast.error('You must be logged in and have a completed booking to review');
      return;
    }

    if (newReview.rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase
        .from('reviews')
        .insert({
          property_id: propertyId,
          user_id: user.id,
          booking_id: bookingId,
          rating: newReview.rating,
          title: newReview.title,
          comment: newReview.comment
        });

      if (error) throw error;

      toast.success('Review submitted successfully!');
      setShowReviewForm(false);
      setHasReviewed(true);
      setNewReview({ rating: 0, title: '', comment: '' });
      fetchReviews();
    } catch (error) {
      console.error('Review submission error:', error);
      toast.error('Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const StarRating: React.FC<{ rating: number; onRatingChange?: (rating: number) => void; readonly?: boolean }> = ({ 
    rating, 
    onRatingChange, 
    readonly = false 
  }) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => onRatingChange?.(star)}
            className={`${readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'} transition-transform`}
          >
            <Star
              className={`h-5 w-5 ${
                star <= rating
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-gray-300'
              }`}
            />
          </button>
        ))}
        {readonly && <span className="ml-2 text-sm text-muted-foreground">({rating})</span>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Reviews Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Reviews ({reviews.length})
            </CardTitle>
            {reviews.length > 0 && (
              <div className="flex items-center gap-2">
                <StarRating rating={averageRating} readonly />
                <Badge variant="secondary">
                  {averageRating}/5
                </Badge>
              </div>
            )}
          </div>
        </CardHeader>
        
        {canReview && user && !hasReviewed && (
          <CardContent>
            <Button 
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="w-full"
            >
              Write a Review
            </Button>
          </CardContent>
        )}
      </Card>

      {/* Review Form */}
      {showReviewForm && (
        <Card>
          <CardHeader>
            <CardTitle>Write Your Review</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div className="space-y-2">
                <Label>Rating</Label>
                <StarRating
                  rating={newReview.rating}
                  onRatingChange={(rating) => setNewReview(prev => ({ ...prev, rating }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="review-title">Title</Label>
                <Input
                  id="review-title"
                  placeholder="Brief summary of your experience"
                  value={newReview.title}
                  onChange={(e) => setNewReview(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="review-comment">Comment</Label>
                <Textarea
                  id="review-comment"
                  placeholder="Tell us about your experience..."
                  value={newReview.comment}
                  onChange={(e) => setNewReview(prev => ({ ...prev, comment: e.target.value }))}
                  rows={4}
                />
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowReviewForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || newReview.rating === 0}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Review'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No reviews yet. Be the first to review this property!</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          reviews.map((review) => (
            <Card key={review.id}>
              <CardContent className="pt-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium">
                          {review.profiles?.full_name || 'Anonymous'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(review.created_at), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>
                    <StarRating rating={review.rating} readonly />
                  </div>
                  
                  {review.title && (
                    <h4 className="font-medium">{review.title}</h4>
                  )}
                  
                  {review.comment && (
                    <p className="text-muted-foreground">{review.comment}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewSystem;