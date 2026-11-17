import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowseApp } from './App';
import './tokens.css';
import './buyer.css';
import './live.css';
import './authorized.css';

// Public buyer entry: listings always come from the consent-only API.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowseApp />
  </React.StrictMode>,
);
