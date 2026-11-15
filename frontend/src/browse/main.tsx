import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowseApp } from './App';
import './tokens.css';
import './buyer.css';
import './live.css';

// The buyer app is a separate MPA surface (browse.html). Its default catalogue is
// read-only and API-backed; the former sample experience is available only when
// the user explicitly selects ?preview=sample. It shares no state with the console.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowseApp />
  </React.StrictMode>,
);
