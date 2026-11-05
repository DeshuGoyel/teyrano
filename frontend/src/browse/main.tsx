import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowseApp } from './App';
import './tokens.css';
import './buyer.css';

// The buyer app is a separate MPA surface (browse.html) built entirely from sample
// data. It shares no state with the console and never calls the backend.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowseApp />
  </React.StrictMode>,
);
