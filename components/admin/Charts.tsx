const R = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export function Bars({ data }: { data: { d: string; v: number }[] }) {
  const max = Math.max(1, ...data.map((x) => x.v));
  const total = data.reduce((n, x) => n + x.v, 0);
  return (
    <figure style={{ margin: 0 }} aria-label={`Sales by day, total ${R(total)}`}>
      <div className="bars">{data.map((x) => <div key={x.d} style={{ height: `${(x.v / max) * 100}%` }} title={`${new Date(x.d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${R(x.v)}`} />)}</div>
      <div className="bars-x"><span>{new Date(data[0]?.d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span><span>Busiest day {R(max === 1 ? 0 : max)}</span><span>{new Date(data[data.length - 1]?.d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></div>
    </figure>
  );
}
