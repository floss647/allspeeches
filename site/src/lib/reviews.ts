import data from '../data/reviews.json';

export interface Review { name: string; date: string; rating: number; text: string; reply?: string;
  /** Speech type, set by hand and only where the review itself makes it clear. */
  type?: string }

/** Every review collected, newest first, whatever the rating. */
export const reviews: Review[] = data;
