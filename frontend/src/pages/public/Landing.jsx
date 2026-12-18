import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, FileSearch, GitBranch, ArrowRight, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import api from '../../services/api';

const VALUE_PROPS = [
  {
    icon: Lock,
    title: 'AES-256 Encryption at Rest',
    description: 'Every evidence file is encrypted before it ever touches disk, with keys held server-side only.',
  },
  {
    icon: FileSearch,
    title: 'SHA-256 Integrity Verification',
    description: 'Backend-computed cryptographic fingerprints let you prove evidence has never been tampered with.',
  },
  {
    icon: GitBranch,
    title: 'Unbroken Chain of Custody',
    description: 'Every access, transfer, and verification event is timestamped and permanently recorded.',
  },
];

function SystemStatus() {
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let isMounted = true;
    api
      .get('/health')
      .then(() => isMounted && setStatus('online'))
      .catch(() => isMounted && setStatus('offline'));
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-surface-border bg-surface-900/60 px-4 py-1.5 text-xs font-medium text-text-secondary">
      {status === 'loading' && <Loader2 className="h-3.5 w-3.5 animate-spin text-text-muted" />}
      {status === 'online' && <CheckCircle2 className="h-3.5 w-3.5 text-success-400" />}
      {status === 'offline' && <XCircle className="h-3.5 w-3.5 text-danger-400" />}
      <span>
        {status === 'loading' && 'Checking platform status…'}
        {status === 'online' && 'All systems operational'}
        {status === 'offline' && 'API unreachable — is the backend running?'}
      </span>
    </div>
  );
}

export default function Landing() {
  return (
    <div>
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 text-center sm:px-6 sm:pt-20 sm:pb-24">
        <div className="mb-5 flex justify-center sm:mb-6">
          <SystemStatus />
        </div>
        <h1 className="mx-auto max-w-3xl text-3xl font-semibold tracking-tight text-text-primary sm:text-5xl">
          Secure Digital Evidence Vault &amp; Chain of Custody
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-text-secondary sm:mt-6 sm:text-lg">
          An enterprise-grade platform for police departments, cyber crime units, legal firms, and corporate
          investigation teams to preserve, verify, and track digital evidence from intake to case closure.
        </p>
        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:mt-10 sm:flex-row sm:items-center sm:gap-4">
          <Link
            to="/register"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-accent-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-accent-400 active:scale-[0.98]"
          >
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-surface-border px-6 py-3 text-sm font-semibold text-text-primary transition-all hover:border-cyan-400/60 active:scale-[0.98]"
          >
            See How It Works
          </a>
        </div>
      </section>

      <section className="border-t border-surface-border bg-surface-900/40">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-12 sm:grid-cols-3 sm:gap-8 sm:px-6 sm:py-16">
          {VALUE_PROPS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-xl border border-surface-border bg-surface-900 p-5 sm:p-6">
              <div className="mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-400/10 sm:mb-4">
                <Icon className="h-5 w-5 text-cyan-400" />
              </div>
              <h3 className="text-base font-semibold text-text-primary">{title}</h3>
              <p className="mt-1.5 text-sm text-text-secondary sm:mt-2">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-12 text-center sm:px-6 sm:py-16">
        <ShieldCheck className="mx-auto h-8 w-8 text-cyan-400" />
        <h2 className="mt-4 text-2xl font-semibold text-text-primary">
          Evidence integrity, from upload to investigation report.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-text-secondary">
          Upload → SHA-256 fingerprint → AES-256 encryption → secure storage → custody transfer → verification →
          audit trail → report.
        </p>
      </section>
    </div>
  );
}
