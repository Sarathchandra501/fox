import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

if (typeof window !== 'undefined') {
  window.__dfxAppMounted = true;
  if (window.__dfxBootTimer) {
    clearTimeout(window.__dfxBootTimer);
    window.__dfxBootTimer = null;
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
try {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (err) {
  if (typeof window !== 'undefined' && typeof window.__dfxBootFailOpen === 'function') {
    window.__dfxBootFailOpen();
  }
  throw err;
}

