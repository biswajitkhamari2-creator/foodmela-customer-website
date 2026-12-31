// Careers API client. Talks to the FoodMela backend (same server as /api/careers).
export const CAREERS_BASE = ((import.meta.env.VITE_CAREERS_API as string | undefined) || 'https://foodmela.online').replace(/\/$/, '');

export type EmploymentType = 'full_time' | 'part_time' | 'contract';

export interface JobPosition {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  salary: string;
  description: string;
  requirements: string;
  deadline: string;
}

export const EMPLOYMENT_LABEL: Record<EmploymentType, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
};

export const DOC_MAX_BYTES = 10 * 1024 * 1024;

export type DocKind = 'resume' | 'photo' | 'signature' | 'aadhaar';

// Which file types each document accepts. The server checks the same rules.
export const DOC_RULES: Record<DocKind, { label: string; hint: string; extensions: string[]; accept: string }> = {
  resume: {
    label: 'Resume / CV',
    hint: 'PDF, DOC or DOCX',
    extensions: ['pdf', 'doc', 'docx'],
    accept: '.pdf,.doc,.docx',
  },
  photo: {
    label: 'Passport photo',
    hint: 'JPG or PNG',
    extensions: ['jpg', 'jpeg', 'png'],
    accept: '.jpg,.jpeg,.png',
  },
  signature: {
    label: 'Signature',
    hint: 'JPG or PNG',
    extensions: ['jpg', 'jpeg', 'png'],
    accept: '.jpg,.jpeg,.png',
  },
  aadhaar: {
    label: 'Aadhaar card',
    hint: 'PDF, JPG or PNG',
    extensions: ['pdf', 'jpg', 'jpeg', 'png'],
    accept: '.pdf,.jpg,.jpeg,.png',
  },
};

export const DOC_KINDS: DocKind[] = ['resume', 'photo', 'signature', 'aadhaar'];

export const CONSENT_TEXT = 'I agree to allow FoodMela to use my submitted information for recruitment purposes.';

/** Same rules as the server. Returns an error message, or null when the file is acceptable. */
export function checkDocFile(file: File, kind: DocKind): string | null {
  const rule = DOC_RULES[kind];
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!rule.extensions.includes(ext)) return `${rule.label} must be ${rule.hint}`;
  if (file.size === 0) return `The ${rule.label.toLowerCase()} file is empty`;
  if (file.size > DOC_MAX_BYTES) return `${rule.label} must be 10 MB or smaller`;
  return null;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export async function fetchOpenJobs(): Promise<JobPosition[]> {
  const res = await fetch(`${CAREERS_BASE}/api/careers/jobs`);
  const data = (await res.json().catch(() => null)) as { jobs?: JobPosition[]; error?: string } | null;
  if (!res.ok || !data?.jobs) throw new Error(data?.error || 'Could not load vacancies');
  return data.jobs;
}

export interface ApplicationReceipt {
  applicationId: string;
  message: string;
}

/** Sends the application. Throws an Error whose message is shown to the applicant. */
export async function submitApplication(form: FormData): Promise<ApplicationReceipt> {
  let res: Response;
  try {
    res = await fetch(`${CAREERS_BASE}/api/careers/apply`, { method: 'POST', body: form });
  } catch {
    throw new Error('Could not reach FoodMela. Check your connection and try again.');
  }
  if (res.status === 413) throw new Error('The files are too large. Each file must be 10 MB or smaller.');
  const data = (await res.json().catch(() => null)) as (ApplicationReceipt & { error?: string }) | null;
  if (!res.ok || !data?.applicationId) {
    throw new Error(data?.error || 'Could not submit your application. Please try again.');
  }
  return data;
}

export interface TrackedApplication {
  applicationId: string;
  jobTitle: string;
  status: string;
  submittedAt: string;
  updatedAt: string;
  history: { status: string; at: string }[];
}

/** Looks up an application by its ID and the email or mobile used to apply. Throws with the reason shown to the candidate. */
export async function trackApplication(applicationId: string, contact: string): Promise<TrackedApplication> {
  const qs = new URLSearchParams({ applicationId: applicationId.trim(), contact: contact.trim() });
  let res: Response;
  try {
    res = await fetch(`${CAREERS_BASE}/api/careers/track?${qs.toString()}`);
  } catch {
    throw new Error('Could not reach FoodMela. Check your connection and try again.');
  }
  const data = (await res.json().catch(() => null)) as { application?: TrackedApplication; error?: string } | null;
  if (!res.ok || !data?.application) {
    throw new Error(data?.error || 'Could not check your application. Please try again.');
  }
  return data.application;
}
