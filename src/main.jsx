import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AppProvider } from './context/AppContext.jsx';
import { ManagementProvider } from './features/management/ManagementContext.jsx';
import '@fontsource-variable/inter';
import '@fontsource-variable/archivo';
import './index.css';

const container = document.getElementById('root');
const root = createRoot(container);
root.render(
  <React.StrictMode>
    <AppProvider>
      <ManagementProvider><App /></ManagementProvider>
    </AppProvider>
  </React.StrictMode>
);
