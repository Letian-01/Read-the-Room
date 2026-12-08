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

// Crop marks, dimension lines and a title block drawn over the viewer.
export function Frame({ fig, name }: { fig: string; name: string }) {
  return (
    <div className="frame" aria-hidden="true">
      <i className="cm tl" />
      <i className="cm tr" />
      <i className="cm bl" />
      <i className="cm br" />
      <div className="dim dx">
        <span>Fig. {fig}</span>
      </div>
      <div className="dim dy">
        <span>Live model</span>
      </div>
      <dl className="tblock">
        <div>
          <dt>Object</dt>
          <dd>{name}</dd>
        </div>
        <div>
          <dt>Drawing</dt>
          <dd>Fig. {fig}</dd>
        </div>
        <div>
          <dt>Render</dt>
          <dd>WebGL</dd>
        </div>
      </dl>
    </div>
  );
}
