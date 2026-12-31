import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CONSENT_TEXT, DOC_KINDS, DOC_RULES, DocKind, EMPLOYMENT_LABEL, JobPosition, TrackedApplication, checkDocFile, fetchOpenJobs,
  formatBytes, submitApplication, trackApplication,
} from '../api/careersApi';

const NAME_RE = /^[\p{L} .'-]{2,80}$/u;
const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@"'\\]+@[^\s@"'\\]+\.[^\s@"'\\]{2,}$/;

export default function CareersPage() {
  const [jobs, setJobs] = useState<JobPosition[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState<JobPosition | null>(null);

  const load = () => {
    setError(null);
    fetchOpenJobs().then(setJobs).catch((e: Error) => setError(e.message));
  };
  useEffect(load, []);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-amber-500 p-6 text-white shadow-lg sm:p-12">
        <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">Careers at FoodMela</p>
        <h1 className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">Build Your Career With FoodMela</h1>
        <p className="mt-4 max-w-xl text-sm text-white/90 sm:text-base">
          Join our growing team and become part of a mission to make everyday food shopping easier.
        </p>
        <a
          href="#open-positions"
          className="mt-6 inline-flex items-center rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-700 shadow hover:bg-emerald-50"
        >
          Explore Opportunities
        </a>
      </section>

      <section id="open-positions" className="mt-10 scroll-mt-24">
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">Open positions</h2>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}{' '}
            <button type="button" onClick={load} className="font-semibold underline">Try again</button>
          </div>
        )}

        {!error && jobs === null && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />)}
          </div>
        )}

        {jobs && jobs.length === 0 && (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500 dark:border-slate-700">
            <div className="text-4xl">🙏</div>
            <p className="mt-3 font-semibold">No open vacancies right now.</p>
            <p className="text-sm">Check back soon. We add new positions regularly.</p>
          </div>
        )}

        {jobs && jobs.length > 0 && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => <JobCard key={job.id} job={job} onApply={() => setApplying(job)} />)}
          </div>
        )}
      </section>

      <TrackSection />

      {applying && <ApplyModal job={applying} onClose={() => setApplying(null)} />}
    </div>
  );
}

function JobCard({ job, onApply }: { job: JobPosition; onApply: () => void }) {
  const [showReq, setShowReq] = useState(false);
  const requirements = job.requirements.split('\n').map((r) => r.trim()).filter(Boolean);
  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{job.title}</h3>
          {job.department && <p className="text-sm text-slate-500">{job.department}</p>}
        </div>
        <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          {EMPLOYMENT_LABEL[job.employmentType] ?? job.employmentType}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
        {job.location && <span>📍 {job.location}</span>}
        {job.salary && <span>💰 {job.salary}</span>}
        {job.deadline && <span>⏳ Apply by {job.deadline}</span>}
      </div>

      {job.description && <p className="mt-3 line-clamp-4 text-sm text-slate-700 dark:text-slate-300">{job.description}</p>}

      {requirements.length > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setShowReq((v) => !v)}
            aria-expanded={showReq}
            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <span>Requirements ({requirements.length})</span>
            <span className={`transition-transform ${showReq ? 'rotate-180' : ''}`}>▾</span>
          </button>
          {showReq && (
            <ul className="list-disc space-y-1 border-t border-slate-200 px-6 py-3 text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300">
              {requirements.map((r) => <li key={r}>{r}</li>)}
            </ul>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onApply}
        className="mt-5 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 sm:mt-auto"
      >
        Apply Now
      </button>
    </article>
  );
}

interface FormState {
  fullName: string;
  mobile: string;
  email: string;
  currentLocation: string;
  qualification: string;
  experience: string;
  coverLetter: string;
  consent: boolean;
  website: string; // honeypot: must stay empty
}

type Files = Record<DocKind, File | null>;

function DocPicker({ kind, file, error, onPick, onRemove }: {
  kind: DocKind;
  file: File | null;
  error?: string;
  onPick: (f: File) => void;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const rule = DOC_RULES[kind];
  return (
    <div>
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">{rule.label} *</p>
      {file ? (
        <div className="mt-1 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">📎 {file.name}</p>
            <p className="text-xs text-slate-500">{formatBytes(file.size)}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => input.current?.click()} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-white dark:border-slate-700">Replace</button>
            <button type="button" onClick={onRemove} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-white dark:border-red-900">Remove</button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={`mt-1 flex w-full flex-col items-center rounded-xl border-2 border-dashed p-4 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800 ${error ? 'border-red-400' : 'border-slate-300 dark:border-slate-700'}`}
        >
          <span className="text-xl">⬆️</span>
          <span className="mt-1 font-semibold">Choose a file</span>
          <span className="text-xs">{rule.hint} · up to 10 MB</span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={rule.accept}
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ''; }}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </div>
  );
}

function ApplyModal({ job, onClose }: { job: JobPosition; onClose: () => void }) {
  const [form, setForm] = useState<FormState>({
    fullName: '', mobile: '', email: '', currentLocation: '', qualification: '', experience: '',
    coverLetter: '', consent: false, website: '',
  });
  const [files, setFiles] = useState<Files>({ resume: null, photo: null, signature: null, aadhaar: null });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ applicationId: string; message: string } | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const pickFile = (kind: DocKind, f: File) => {
    const problem = checkDocFile(f, kind);
    setErrors((e) => ({ ...e, [kind]: problem || '' }));
    setFiles((cur) => ({ ...cur, [kind]: problem ? null : f }));
  };

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (!NAME_RE.test(form.fullName.trim())) e.fullName = 'Enter your full name (letters only)';
    if (!MOBILE_RE.test(form.mobile.replace(/\s/g, ''))) e.mobile = 'Enter a valid 10-digit mobile number';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Enter a valid email address';
    for (const kind of DOC_KINDS) {
      const f = files[kind];
      if (!f) e[kind] = `Upload your ${DOC_RULES[kind].label.toLowerCase()} (${DOC_RULES[kind].hint}, up to 10 MB)`;
      else {
        const problem = checkDocFile(f, kind);
        if (problem) e[kind] = problem;
      }
    }
    if (!form.consent) e.consent = 'Please agree before submitting';
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError(null);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    const data = new FormData();
    data.append('fullName', form.fullName.trim());
    data.append('mobile', form.mobile.replace(/\s/g, ''));
    data.append('email', form.email.trim());
    data.append('jobId', job.id);
    data.append('currentLocation', form.currentLocation.trim());
    data.append('qualification', form.qualification.trim());
    data.append('experience', form.experience.trim());
    data.append('coverLetter', form.coverLetter.trim());
    data.append('consent', 'true');
    data.append('website', form.website);
    for (const kind of DOC_KINDS) {
      const f = files[kind];
      if (f) data.append(kind, f, f.name);
    }
    setSubmitting(true);
    try {
      setReceipt(await submitApplication(data));
    } catch (err) {
      setServerError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls = (key: string) =>
    `mt-1 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-slate-800 ${
      errors[key] ? 'border-red-400' : 'border-slate-300 dark:border-slate-700'
    }`;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Apply for ${job.title}`}>
      <div className="flex max-h-[95vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:max-w-xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Apply</p>
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{job.title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
        </div>

        {receipt ? (
          <div className="overflow-y-auto p-6 text-center">
            <div className="text-5xl">🎉</div>
            <p className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">{receipt.message}</p>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Your application ID</p>
            <p className="mt-1 rounded-lg bg-emerald-50 py-2 font-mono text-base font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{receipt.applicationId}</p>
            <p className="mt-3 text-xs text-slate-500">Keep this ID for your records.</p>
            <button type="button" onClick={onClose} className="mt-6 w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700">Done</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="overflow-y-auto px-5 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Full name *
                <input className={inputCls('fullName')} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" maxLength={80} />
                {errors.fullName && <span className="mt-1 block text-xs text-red-600">{errors.fullName}</span>}
              </label>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Mobile number *
                <input className={inputCls('mobile')} value={form.mobile} onChange={(e) => set('mobile', e.target.value)} inputMode="numeric" autoComplete="tel" maxLength={12} />
                {errors.mobile && <span className="mt-1 block text-xs text-red-600">{errors.mobile}</span>}
              </label>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 sm:col-span-2">
                Email address *
                <input className={inputCls('email')} value={form.email} onChange={(e) => set('email', e.target.value)} type="email" autoComplete="email" maxLength={120} />
                {errors.email && <span className="mt-1 block text-xs text-red-600">{errors.email}</span>}
              </label>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Position applied for
                <input className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800" value={job.title} readOnly />
              </label>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Current location
                <input className={inputCls('currentLocation')} value={form.currentLocation} onChange={(e) => set('currentLocation', e.target.value)} maxLength={120} />
              </label>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Educational qualification
                <input className={inputCls('qualification')} value={form.qualification} onChange={(e) => set('qualification', e.target.value)} maxLength={120} />
              </label>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Work experience
                <input className={inputCls('experience')} value={form.experience} onChange={(e) => set('experience', e.target.value)} maxLength={500} placeholder="e.g. 2 years at a store" />
              </label>
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 sm:col-span-2">
                Cover letter
                <textarea className={inputCls('coverLetter')} rows={3} value={form.coverLetter} onChange={(e) => set('coverLetter', e.target.value)} maxLength={2000} />
              </label>
            </div>

            <div className="mt-5 space-y-4">
              <p className="text-xs text-slate-500">Documents: each file must be 10 MB or smaller.</p>
              {DOC_KINDS.map((kind) => (
                <DocPicker
                  key={kind}
                  kind={kind}
                  file={files[kind]}
                  error={errors[kind]}
                  onPick={(f) => pickFile(kind, f)}
                  onRemove={() => setFiles((cur) => ({ ...cur, [kind]: null }))}
                />
              ))}
            </div>

            {/* Honeypot: hidden from people, filled in by spam bots. */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
              <label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set('website', e.target.value)} /></label>
            </div>

            <label className="mt-5 flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-emerald-600" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} />
              <span>{CONSENT_TEXT}</span>
            </label>
            {errors.consent && <span className="mt-1 block text-xs text-red-600">{errors.consent}</span>}

            {serverError && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{serverError}</div>}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit Application'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function TrackSection() {
  const [applicationId, setApplicationId] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedApplication | null>(null);

  const check = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(null);
    setResult(null);
    if (!/^FMA-\d{6}-[0-9A-F]{6}$/i.test(applicationId.trim())) {
      setError('Enter your application ID, for example FMA-261211-C96B5F');
      return;
    }
    if (!contact.trim()) {
      setError('Enter the email or mobile number you applied with');
      return;
    }
    setBusy(true);
    try {
      setResult(await trackApplication(applicationId, contact));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const when = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  };

  return (
    <section id="track-application" className="mt-12 scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
      <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">Track your application</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Enter the application ID you received and the email or mobile number you applied with.</p>

      <form onSubmit={check} noValidate className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Application ID
          <input
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-sm uppercase outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800"
            placeholder="FMA-261211-C96B5F"
            value={applicationId}
            onChange={(e) => setApplicationId(e.target.value)}
            maxLength={20}
          />
        </label>
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Email or mobile
          <input
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-slate-700 dark:bg-slate-800"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            maxLength={120}
          />
        </label>
        <button type="submit" disabled={busy} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
          {busy ? 'Checking…' : 'Check status'}
        </button>
      </form>

      {error && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {result && (
        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">{result.applicationId}</p>
          <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">{result.jobTitle}</p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">Current status: <span className="font-bold">{result.status}</span></p>
          <p className="text-xs text-slate-500">Submitted {when(result.submittedAt)}</p>
          <ol className="mt-4 space-y-2 border-l-2 border-emerald-300 pl-4">
            {result.history.map((h, i) => (
              <li key={i} className="text-sm">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{h.status}</span>
                <span className="block text-xs text-slate-500">{when(h.at)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
