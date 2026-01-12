import { Star } from 'lucide-react';
import React from 'react';

interface StarRatingProps {
    rating: number;
    onRatingChange: (rating: number) => void;
    size?: 'sm' | 'md' | 'lg';
    interactive?: boolean;
}

const StarRating: React.FC<StarRatingProps> = ({
    rating,
    onRatingChange,
    size = 'md',
    interactive = true
}) => {
    const sizeClasses = {
        sm: 'h-4 w-4',
        md: 'h-6 w-6',
        lg: 'h-8 w-8'
    };

    const handleStarClick = (starRating: number) => {
        if (interactive) {
            onRatingChange(starRating);
        }
    };

    const handleStarHover = (starRating: number) => {
        // Optional: Add hover effects if needed
    };

    return (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    onClick={() => handleStarClick(star)}
                    onMouseEnter={() => handleStarHover(star)}
                    disabled={!interactive}
                    className={`${sizeClasses[size]} transition-colors duration-200 ${interactive
                        ? 'hover:scale-110 cursor-pointer'
                        : 'cursor-default'
                        }`}
                >
                    <Star
                        className={`${sizeClasses[size]} ${star <= rating
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-400 hover:text-yellow-300'
                            }`}
                    />
                </button>
            ))}
        </div>
    );
};

export default StarRating;
