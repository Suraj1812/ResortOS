import { createApi } from './app.ts';
createApi().listen(3001, '127.0.0.1', () => console.log('ResortOS API http://localhost:3001'));
