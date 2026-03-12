import React from 'react'; // Added for React.StrictMode
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from "./components/contexts/AuthContext.tsx";
import { ToastProvider } from "./components/contexts/ToastContext.tsx";
import '../css/common/styles.css';
import 'bootstrap/dist/css/bootstrap.min.css';
 import 'bootstrap-icons/font/bootstrap-icons.css';
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </AuthProvider>
  </React.StrictMode>
);
