import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans';
import './explore.css';
import Explorer from './Explorer.jsx';
createRoot(document.getElementById('root')).render(<Explorer />);
