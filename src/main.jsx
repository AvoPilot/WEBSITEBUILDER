import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.js';
import App from './App.jsx';
import Embed from './Embed.jsx';

// /?embed shows only the four options, for use inside another app.
const isEmbed = new URLSearchParams(location.search).has('embed');

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isEmbed ? <Embed /> : <App />}
  </StrictMode>
);
