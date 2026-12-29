/*
 * Testimonials from COACHING clients. The block stays hidden while this list
 * is empty. Only add real quotes, word for word, from clients who have given
 * permission to use them. `service` labels which coaching it was for.
 *
 * Example (do not uncomment without a real quote):
 * { quote: '...', name: 'First name or initials', detail: 'Product manager, London', service: 'Public speaking coaching' },
 */
export interface CoachingTestimonial {
  quote: string;
  name: string;
  detail?: string;
  service: 'Public speaking coaching' | 'Communication coaching' | 'Executive coaching' | 'Wedding speech coaching';
}

export const coachingTestimonials: CoachingTestimonial[] = [];
