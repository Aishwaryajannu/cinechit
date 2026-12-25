import { useState } from 'react';
import { image } from '../lib/tmdb';

export default function Poster({ movie, className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = image(movie.poster_path);
  if (src && !failed) {
    return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`aspect-[2/3] object-cover ${className}`} />;
  }
  return (
    <div aria-hidden="true" className={`flex aspect-[2/3] items-end overflow-hidden bg-ink p-2 ${className}`}>
      <span className="font-display text-sm leading-tight text-white/90">{movie.title}</span>
    </div>
  );
}
