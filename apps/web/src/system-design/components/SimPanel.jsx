import { fmtMs, fmtQps, sliderToQps } from '../engine/graph';

export default function SimPanel({
  bp,
  nodesById,
  slider,
  onSlider,
  qps,
  sim,
  failed,
  onFailPreset,
  onClearFail,
  onTrafficPreset,
}) {
  const over = sim.pathMs > bp.sla.p99;
  const hot = sim.bottlenecks.filter((b) => b.util > 0.7).slice(0, 3);
  const ratio = Math.min(1, sim.pathMs / (bp.sla.p99 * 2));
  const activeLesson = bp.failures.find((f) => failed.length === 1 && f.node === failed[0]);
  return (
    <section className="sdp-sim" aria-label="Traffic and failure simulator">
      <div className="sdp-sim__col">
        <div className="sdp-row sdp-row--between">
          <label htmlFor="sdp-qps" className="sdp-label">
            Traffic ramp
          </label>
          <span className="sdp-qps">{fmtQps(qps)} QPS</span>
        </div>
        <input
          id="sdp-qps"
          className="sdp-range"
          type="range"
          min="0"
          max="100"
          step="0.5"
          value={slider}
          onChange={(e) => onSlider(Number(e.target.value))}
          aria-valuetext={`${fmtQps(qps)} queries per second`}
        />
        <div className="sdp-scale">
          <span>100</span>
          <span>10k</span>
          <span>1M</span>
          <span>10M</span>
        </div>
        <div className="sdp-chips">
          {bp.traffic.map((t) => (
            <button
              key={t.label}
              type="button"
              className={`sdp-btn sdp-btn--chip${Math.abs(sliderToQps(slider) - t.qps) / t.qps < 0.03 ? ' is-active' : ''}`}
              onClick={() => onTrafficPreset(t.qps)}
            >
              {t.label} · {fmtQps(t.qps)}
            </button>
          ))}
        </div>
      </div>
      <div className="sdp-sim__col">
        <div className="sdp-row sdp-row--between">
          <span className="sdp-label">Slowest path</span>
          <span className={`sdp-ms${over ? ' is-bad' : ''}`}>
            {fmtMs(sim.pathMs)} <span className="sdp-muted">/ SLO {bp.sla.p99}ms</span>
          </span>
        </div>
        <div className={`sdp-meter${over ? ' is-bad' : ''}`} aria-hidden="true">
          <i style={{ width: `${ratio * 100}%` }} />
          <b style={{ left: '50%' }} />
        </div>
        <ol className="sdp-path">
          {sim.path.map((id, i) => (
            <li key={id + i}>{nodesById[id]?.label || id}</li>
          ))}
        </ol>
        <p className={`sdp-verdict${over ? ' is-bad' : ''}`}>
          {over
            ? `SLO breach by ${fmtMs(sim.pathMs - bp.sla.p99)}`
            : `Within SLO with ${fmtMs(bp.sla.p99 - sim.pathMs)} headroom`}
          {hot.length > 0 && (
            <>
              {' '}
              · Bottleneck: {hot.map((h) => `${h.label} ${Math.round(h.util * 100)}%`).join(', ')}
            </>
          )}
        </p>
      </div>
      <div className="sdp-sim__col">
        <div className="sdp-row sdp-row--between">
          <span className="sdp-label">Failure injection</span>
          <button
            type="button"
            className="sdp-btn sdp-btn--ghost"
            disabled={!failed.length}
            onClick={onClearFail}
          >
            Clear ({failed.length})
          </button>
        </div>
        <div className="sdp-chips">
          {bp.failures.map((f) => (
            <button
              key={f.label}
              type="button"
              className={`sdp-btn sdp-btn--chip sdp-btn--chipbad${failed.includes(f.node) ? ' is-active' : ''}`}
              onClick={() => onFailPreset(f.node)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="sdp-lesson">
          {failed.length
            ? activeLesson
              ? activeLesson.lesson
              : `Blast radius: ${sim.blast.downstream.length} downstream impacted, ${sim.blast.upstream.length} upstream retrying.`
            : 'Pick a preset, or select any node and press Inject failure, to light up the blast radius.'}
        </p>
      </div>
    </section>
  );
}
