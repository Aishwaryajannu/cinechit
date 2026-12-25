// Sample data used only until Supabase and TMDB keys are added.
export const demoProfiles = [
  { id: 'u1', name: 'Admin', created_by: null, is_admin: true },
  { id: 'u2', name: 'Suggester 1', created_by: 'u1' },
  { id: 'u3', name: 'Suggester 2', created_by: 'u1' },
];

const m = (tmdb_id, title, year, genre, overview) => ({ tmdb_id, title, year, genre, overview, poster_path: null, media_type: 'movie' });

export const demoMovies = [
  m(27205, 'Inception', '2010', 'Action', 'A thief who steals secrets through dreams is asked to plant an idea instead.'),
  m(157336, 'Interstellar', '2014', 'Science Fiction', 'A group of explorers travel through a wormhole in search of a new home for humanity.'),
  m(155, 'The Dark Knight', '2008', 'Drama', 'Batman faces the Joker, a criminal who wants to plunge Gotham into disorder.'),
  m(496243, 'Parasite', '2019', 'Comedy', 'A struggling family gradually works its way into a wealthy household.'),
  m(20453, '3 Idiots', '2009', 'Comedy', 'Two friends search for a college companion who changed the way they think.'),
  m(19404, 'Dilwale Dulhania Le Jayenge', '1995', 'Romance', 'Two young people fall in love on a trip across Europe.'),
  m(129, 'Spirited Away', '2001', 'Animation', 'A girl must work in a bathhouse for spirits to free her parents.'),
  m(13, 'Forrest Gump', '1994', 'Drama', 'A man with a simple outlook lives through decades of change.'),
  m(120, 'The Lord of the Rings: The Fellowship of the Ring', '2001', 'Adventure', 'A hobbit sets out to destroy a ring of great power.'),
  { ...m(1396, 'Breaking Bad', '2008', 'Drama', 'A chemistry teacher turns to crime to provide for his family.'), media_type: 'tv' },
  { ...m(66732, 'Stranger Things', '2016', 'Sci-Fi & Fantasy', 'Children in a small town uncover a hidden and dangerous world.'), media_type: 'tv' },
];
