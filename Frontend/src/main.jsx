import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import 'nprogress/nprogress.css';
import './styles/index.css';
import App from './App.jsx';
import { enableAutoHideScrollbars } from './utils/scrollbars.js';

enableAutoHideScrollbars();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
