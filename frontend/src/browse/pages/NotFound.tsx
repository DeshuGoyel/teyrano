// Honest 404. Says what happened in plain words and offers the routes that exist in
// this preview - no fake search box, no "we'll look into it" promise.
import { EmptyState } from '../../components/ui/primitives';

const LINKS: [string, string][] = [
  ['/', 'Homes'],
  ['/search', 'Search'],
  ['/costs', 'Cost calculator'],
  ['/can-i-buy', 'Can I buy?'],
  ['/help', 'Help'],
];

export function NotFound({ path, navigate }: { path: string; navigate: (to: string) => void }) {
  return (
    <main className="w" style={{ paddingTop: 40, minHeight: '46vh' }}>
      <EmptyState
        title="Page not found"
        body={`Nothing lives at "${path}" in this design preview. The pages below do exist.`}
      />
      <div className="ctabs" style={{ justifyContent: 'center', marginTop: 16 }}>
        {LINKS.map(([to, label]) => (
          <button key={to} className="ctab" onClick={() => navigate(to)}>{label}</button>
        ))}
      </div>
    </main>
  );
}
