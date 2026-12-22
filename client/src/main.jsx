import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import { ToastProvider } from './components/Toast.jsx';
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <ToastProvider>
    <App />
  </ToastProvider>
);
