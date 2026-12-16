import { useEffect, useState } from "react";
import {
  attachEvidence,
  createIssues,
  fetchInspection,
  getCreatedIssues,
  getProjects,
  resolvePlayback,
  submitInspection,
  uploadCapture,
  type CreatedIssue,
  type JiraProject,
} from "./api";
import { captureFrame } from "./frame";
import { compressVideo, needsCompression } from "./compress-video";
import { fitBoxToContain } from "./overlay";
import type { Defect, Inspection } from "./types";

const MAX_FILES = 4;
const TRADES = [
  "Plumber",
  "Electrician",
  "Carpenter",
  "Heating engineer",
  "Gas engineer",
  "Painter",
  "Plasterer",
  "Roofer",
  "Tiler",
  "Joiner",
  "Window fitter",
  "Bricklayer",
  "Welder",
  "Scaffolder",
  "Gardener",
  "Cleaner",
  "General",
];

type Phase = "idle" | "working" | "done" | "error";

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function DefectCard({ defect }: { defect: Defect }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    resolvePlayback(defect.playbackUrl)
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(null));
    return () => {
      live = false;
    };
  }, [defect.playbackUrl]);
  const isVideo = defect.mimeType.startsWith("video/");
  const isImage = defect.mimeType.startsWith("image/");
  return (
    <article className="defect">
      {(isVideo || isImage) && src && (
        <div className="media-wrap">
          {isVideo ? (
            <video src={src} controls playsInline preload="metadata" />
          ) : (
            <img src={src} alt={defect.description || "Inspection capture"} />
          )}
          {defect.regions.map((region, i) => {
            const box = fitBoxToContain(region);
            return (
              <span
                key={i}
                className="region"
                style={{
                  left: `${box.left * 100}%`,
                  top: `${box.top * 100}%`,
                  width: `${box.width * 100}%`,
                  height: `${box.height * 100}%`,
                }}
                title={region.label}
              />
            );
          })}
        </div>
      )}
      <div className="defect-body">
        {defect.trade && <span className="badge trade">{defect.trade}</span>}
        {defect.description && <p className="description">{defect.description}</p>}
        {defect.transcript && (
          <p className="transcript">Heard: {defect.transcript}</p>
        )}
        {!defect.description && !defect.transcript && (
          <p className="muted">No AI findings for this capture yet.</p>
        )}
      </div>
    </article>
  );
}

const ATTACH_MAX_BYTES = 25 * 1024 * 1024;

function JiraCard({ inspection, files }: { inspection: Inspection; files: File[] }) {
  const [projects, setProjects] = useState<JiraProject[]>([]);
  const [projectKey, setProjectKey] = useState("");
  const [issues, setIssues] = useState<CreatedIssue[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    getProjects()
      .then((list) => {
        if (!live) return;
        setProjects(list);
        setProjectKey(list[0]?.key ?? "");
      })
      .catch(
        (err) =>
          live &&
          setError(
            `Could not load Jira projects: ${err instanceof Error ? err.message : "unknown error"}`
          )
      );
    getCreatedIssues(inspection.id)
      .then((existing) => live && setIssues(existing))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [inspection.id]);

  async function onCreate() {
    if (busy || !projectKey) return;
    setBusy(true);
    setError("");
    setNote("");
    try {
      const created = await createIssues(inspection.id, projectKey);
      setIssues(created);
      // Native file evidence where the original capture is still at hand
      // and small enough; every issue already links its clip.
      let attached = 0;
      let skipped = 0;
      for (let i = 0; i < created.length; i++) {
        const file = files.length === inspection.defects.length ? files[i] : undefined;
        if (!file || file.size > ATTACH_MAX_BYTES) {
          skipped += 1;
          continue;
        }
        if (await attachEvidence(created[i].key, file)) attached += 1;
        else skipped += 1;
      }
      setNote(
        attached > 0
          ? `${attached} capture${attached === 1 ? "" : "s"} attached as evidence${skipped > 0 ? `, ${skipped} linked instead` : ""}.`
          : "Clips linked on each issue as evidence."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Issue creation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card jira">
      <h2 className="section-title" style={{ marginTop: 0 }}>
        Jira issues
      </h2>
      {issues.length > 0 ? (
        <ul className="issues">
          {issues.map((issue) => (
            <li key={issue.mediaId}>
              <a href={issue.url} target="_blank" rel="noreferrer">
                {issue.key}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">
          File one issue per defect ({inspection.defects.length}), with evidence,
          trade labels, and priority from severity.
        </p>
      )}
      <div className="jira-actions">
        <select
          value={projectKey}
          onChange={(e) => setProjectKey(e.target.value)}
          disabled={busy || projects.length === 0}
          aria-label="Jira project"
        >
          {projects.map((p) => (
            <option key={p.key} value={p.key}>
              {p.name} ({p.key})
            </option>
          ))}
        </select>
        <button type="button" className="primary" onClick={onCreate} disabled={busy || !projectKey}>
          {busy ? "Creating…" : issues.length > 0 ? "Sync Jira issues" : "Create Jira issues"}
        </button>
      </div>
      {note && <p className="progress">{note}</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default function App() {
  const [propertyAddress, setPropertyAddress] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [description, setDescription] = useState("");
  const [narration, setNarration] = useState("");
  const [hintedTrade, setHintedTrade] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Inspection | null>(null);

  const busy = phase === "working";

  function onFiles(chosen: FileList | null) {
    if (!chosen) return;
    const next = [...files];
    for (const file of Array.from(chosen)) {
      if (next.length >= MAX_FILES) break;
      if (!/^(video|image|audio)\//.test(file.type)) continue;
      next.push(file);
    }
    setFiles(next);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setResult(null);
    if (!propertyAddress.trim()) {
      setError("Enter the property address.");
      return;
    }
    if (files.length === 0) {
      setError("Attach at least one video, photo, or voice note.");
      return;
    }
    setPhase("working");
    try {
      const blobs = [];
      const frames: string[] = [];
      let index = 0;
      for (const original of files) {
        index += 1;
        const label = `Capture ${index} of ${files.length}`;
        let file = original;
        if (needsCompression(original)) {
          setProgress(`${label}: compressing…`);
          file = await compressVideo(original);
        }
        let frame: Blob | null = null;
        if (file.type.startsWith("video/")) {
          setProgress(`${label}: grabbing a still frame…`);
          frame = await captureFrame(file);
        }
        setProgress(`${label}: uploading…`);
        blobs.push(await uploadCapture(file, (p) => setProgress(`${label}: uploading ${p}%…`)));
        if (file.type.startsWith("video/")) {
          if (frame) {
            const uploaded = await uploadCapture(
              new File([frame], "frame.jpg", { type: "image/jpeg" })
            );
            frames.push(uploaded.url);
          } else {
            frames.push("");
          }
        }
      }
      setProgress("AI is analysing the inspection (transcribing, spotting defects, triaging)…");
      const submitted = await submitInspection({
        propertyAddress: propertyAddress.trim(),
        priority,
        description: description.trim(),
        narration: narration.trim(),
        hintedTrade,
        blobs,
        frames: frames.filter(Boolean),
      });
      setProgress("Report ready — loading results…");
      setResult(await fetchInspection(submitted.id));
      setPhase("done");
      setProgress("");
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : "Submission failed.");
    }
  }

  const sections = result
    ? ["site_condition", "hazards", "materials", "next_steps"].map((key) => ({
        key,
        label: key.replace(/_/g, " "),
        items: result.checklist.filter((item) => item.section === key),
      }))
    : [];

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">VergeCare · AI property maintenance</p>
          <h1>New inspection</h1>
          <p className="lede">
            Film the issue, say what you see, and get defects, trades, and a
            snag list back on this page.
          </p>
        </div>
      </header>

      <section className="card">
        <form onSubmit={onSubmit}>
          <div className="grid">
            <label className="field wide">
              Property address
              <input
                value={propertyAddress}
                onChange={(e) => setPropertyAddress(e.target.value)}
                placeholder="12 Acacia Avenue, Flat 3"
                disabled={busy}
              />
            </label>
            <label className="field">
              Priority
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as typeof priority)}
                disabled={busy}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <label className="field">
              Trade hint <span className="muted">(optional)</span>
              <select
                value={hintedTrade}
                onChange={(e) => setHintedTrade(e.target.value)}
                disabled={busy}
              >
                <option value="">Let AI decide</option>
                {TRADES.map((trade) => (
                  <option key={trade} value={trade}>
                    {trade}
                  </option>
                ))}
              </select>
            </label>
            <label className="field wide">
              What is the issue? <span className="muted">(optional)</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Bathroom tap dripping for a week…"
                rows={2}
                disabled={busy}
              />
            </label>
            <label className="field wide">
              Spoken note <span className="muted">(optional — also transcribed from clips)</span>
              <textarea
                value={narration}
                onChange={(e) => setNarration(e.target.value)}
                placeholder="Mould patch behind the sink…"
                rows={2}
                disabled={busy}
              />
            </label>
            <label className="field wide">
              Captures <span className="muted">(up to {MAX_FILES} videos, photos, or voice notes)</span>
              <input
                type="file"
                accept="video/*,image/*,audio/*"
                multiple
                onChange={(e) => onFiles(e.target.files)}
                disabled={busy}
              />
            </label>
          </div>
          {files.length > 0 && (
            <ul className="files">
              {files.map((file, i) => (
                <li key={`${file.name}-${i}`}>
                  <span>{file.name}</span>
                  <span className="muted">{formatBytes(file.size)}</span>
                  {!busy && (
                    <button
                      type="button"
                      className="link"
                      onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="actions">
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "Analysing…" : "Analyse inspection"}
            </button>
            {busy && <span className="spinner" aria-hidden />}
          </div>
          {busy && progress && <p className="progress">{progress}</p>}
          {error && <p className="error">{error}</p>}
        </form>
      </section>

      {result && (
        <section className="results">
          <div className="card summary">
            <p className="eyebrow">Inspection result</p>
            <h2>{result.title}</h2>
            <p className="muted inspection-id">Inspection {result.id}</p>
            <div className="badges">
              <span className="badge status">{result.status}</span>
              {[...new Set(result.defects.map((d) => d.trade).filter(Boolean))].map(
                (trade) => (
                  <span key={trade as string} className="badge trade">
                    {trade as string}
                  </span>
                )
              )}
              {result.defects.every((d) => !d.trade) && result.trade && (
                <span className="badge trade">{result.trade}</span>
              )}
              {result.severity && (
                <span className={`badge severity-${result.severity}`}>
                  {result.severity} severity
                </span>
              )}
            </div>
          </div>

          <JiraCard inspection={result} files={files} />

          <h2 className="section-title">Defects</h2>
          {result.defects.length === 0 && (
            <p className="muted">No captures on this inspection.</p>
          )}
          {result.defects.map((defect) => (
            <DefectCard key={defect.mediaId} defect={defect} />
          ))}

          <h2 className="section-title">Snag list</h2>
          <div className="card">
            {sections.map((section) => (
              <div key={section.key} className="snag-section">
                <h3>{section.label}</h3>
                <ul className="snags">
                  {section.items.map((item) => (
                    <li key={item.id}>
                      <span className={item.checked ? "checked" : ""}>
                        {item.checked ? "☑" : "☐"} {item.label}
                      </span>
                      {item.note && <span className="muted"> — {item.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {result.report && (
              <div className="report-notes">
                <h3>Report notes</h3>
                <p>{result.report.notes}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
