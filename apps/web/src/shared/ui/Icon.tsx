export type IconName = 'grid' | 'wallet' | 'arrows' | 'card' | 'plus' | 'arrow-up' | 'arrow-down' | 'chevron' | 'check' | 'trash' | 'search' | 'leaf' | 'sun' | 'moon';
const paths: Record<IconName, string> = {
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5l1.5 1.5 M5 19l1.5-1.5 M17.5 6.5l1.5-1.5',
  moon: 'M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  wallet: 'M20 8V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v11H5a3 3 0 0 1-3-3V6 M20 12h-5v5h5 M16 14.5h.1',
  arrows: 'M7 3v17 M3 16l4 4 4-4 M17 21V4 M13 8l4-4 4 4',
  card: 'M3 5h18v14H3z M3 10h18 M7 15h3',
  plus: 'M12 5v14 M5 12h14',
  'arrow-up': 'M6 18 18 6 M6 6h12v12',
  'arrow-down': 'M6 6 18 18 M6 18h12V6',
  chevron: 'm9 5 7 7-7 7',
  check: 'm5 12 4 4L19 6',
  trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  search: 'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  leaf: 'M20 3C8 2 2 8 6 15c7 5 15-1 14-12Z M3 21 15 9',
};
export default function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={paths[name]} /></svg>;
}
