// Shared, purely decorative pieces of the blueprint layout. They carry no
// ids or data attributes, so the scene scripts never touch them.

export function Eyebrow({ n, kind }: { n: string; kind: string }) {
  return (
    <p className="eyebrow">
      <span>{n}</span>
      <span>{kind}</span>
    </p>
  );
}

export function Spec({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="spec">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// Crop marks and dimension lines drawn over the viewer; the top line carries the product no.
export function Frame({ no }: { no: string }) {
  return (
    <div className="frame" aria-hidden="true">
      <i className="cm tl" />
      <i className="cm tr" />
      <i className="cm bl" />
      <i className="cm br" />
      <div className="dim dx">
        <span>{no}</span>
      </div>
      <div className="dim dy">
        <span>Live model</span>
      </div>
    </div>
  );
}
