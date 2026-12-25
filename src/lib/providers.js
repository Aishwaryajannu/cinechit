// TMDB does not supply direct links into streaming apps, so each provider opens its
// own search page for the title. On a phone this usually opens the installed app.
// Edit a line here if a service changes its address.
const SEARCH_PAGES = [
  [/netflix/i, (q) => `https://www.netflix.com/search?q=${q}`],
  [/prime video/i, (q) => `https://www.primevideo.com/search?phrase=${q}`],
  [/apple tv/i, (q) => `https://tv.apple.com/search?term=${q}`],
  [/hotstar/i, (q) => `https://www.hotstar.com/in/explore?search_query=${q}`],
  [/zee5/i, (q) => `https://www.zee5.com/search?q=${q}`],
  [/youtube/i, (q) => `https://www.youtube.com/results?search_query=${q}`],
  [/google play/i, (q) => `https://play.google.com/store/search?c=movies&q=${q}`],
];

export function providerUrl(providerName, title, fallback) {
  const match = SEARCH_PAGES.find(([pattern]) => pattern.test(providerName));
  if (match) return match[1](encodeURIComponent(title));
  return fallback || `https://www.google.com/search?q=${encodeURIComponent(`watch ${title} on ${providerName}`)}`;
}
