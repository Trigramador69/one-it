import { cache } from 'react';
import { venuesRepository } from '@/server/repositories/venues.repository';

// Per-request memoized venue loader. Both the [venueSlug] layout and its pages
// need the same venue; wrapping the repository call in React cache() means
// Postgres is queried once per request instead of once per component. The
// cache() stays in the route layer so the repository remains framework-agnostic.
export const loadVenue = cache((slug: string) =>
  venuesRepository.findActiveBySlug(slug),
);
