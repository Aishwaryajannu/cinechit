import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/instrument-sans';
import './index.css';
import App from './App.jsx';
import { applyBrand } from './brand.jsx';

applyBrand();

createRoot(document.getElementById('root')).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>
);
