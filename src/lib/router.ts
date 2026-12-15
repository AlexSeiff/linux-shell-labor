import { useEffect, useState } from 'react';

export type Route =
  | { page: 'home' }
  | { page: 'unit'; unitId: string; lesson: number }
  | { page: 'lab' }
  | { page: 'cheatsheet' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'einheit' && parts[1]) {
    const lesson = Math.max(0, Number(parts[2] ?? 1) - 1 || 0);
    return { page: 'unit', unitId: parts[1], lesson };
  }
  if (parts[0] === 'labor') return { page: 'lab' };
  if (parts[0] === 'spickzettel') return { page: 'cheatsheet' };
  return { page: 'home' };
}

export function href(route: Route): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'unit':
      return `#/einheit/${route.unitId}/${route.lesson + 1}`;
    case 'lab':
      return '#/labor';
    case 'cheatsheet':
      return '#/spickzettel';
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(location.hash));
      window.scrollTo({ top: 0 });
    };
    addEventListener('hashchange', onChange);
    return () => removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
