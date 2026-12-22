import data from '../data/reviews.json';

export interface Review { name: string; date: string; rating: number; text: string; reply?: string }

/** Every review collected, newest first, whatever the rating. */
export const reviews: Review[] = data;

/** "2014–2025": the years the saved reviews cover. */
export const reviewYears = `${reviews[reviews.length - 1].date.slice(0, 4)}–${reviews[0].date.slice(0, 4)}`;
