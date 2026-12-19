import type { Home } from '../types/api';
import type { RequestMonth } from './client';

export const homeApi = (call: RequestMonth) => ({
  home: () => call<Home>('/home'),
});
