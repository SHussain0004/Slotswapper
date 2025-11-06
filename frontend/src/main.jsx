import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx'; // Make sure your file is App.jsx
import './index.css';        // Import CSS

const root = createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
