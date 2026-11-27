import Link from 'next/link';
export default function NotFound() {
  return <main className="wrap narrow"><h1 className="ph1">We couldn’t find that page</h1><p className="psub">It may have moved, or the product is sold out for the season.</p><Link className="btn primary" href="/shop">Browse the pantry</Link></main>;
}
