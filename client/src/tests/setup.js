import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// The default 1 s limit for findBy/waitFor is too short when the machine is busy; it only
// controls how long we wait, so every assertion still has to hold.
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
  cleanup();
});
