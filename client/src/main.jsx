import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { Backdrop } from './brand.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Backdrop />
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
