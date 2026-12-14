import React from 'react';
import Scale from './Scale.jsx';
import { SUN, STARS } from './cosmos.js';
export { STARS };

const ITEMS = STARS.map(s => ({ ...s, d: s.r * SUN, look: s.tex ? 'disc' : 'star' }));
export default function StarSizes() { return <Scale items={ITEMS} mode="stars" />; }
