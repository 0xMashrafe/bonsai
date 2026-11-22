import { Check, ChevronRight, X } from 'lucide-react';
import type { OnboardingState } from '../../../lib/types';
import { IconButton } from './ui';

export function Onboarding({ state, onDismiss, onNext }: { state: OnboardingState; onDismiss: () => void; onNext: () => void }) {
  if (state.dismissed || state.dryRun) return null;
  const steps = [
    { label: 'Open Following', done: state.visitedFollowing },
    { label: 'Scan', done: state.scanned },
    { label: 'Curate', done: state.curated },
    { label: 'Dry Run', done: state.dryRun },
  ];
  const complete = steps.filter(step => step.done).length;
  const next = steps.findIndex(step => !step.done);
  const actions = ['Open Following', 'Start scan', 'Review profiles', 'Try Dry Run'];
  return <section className="onboarding" aria-label="Getting started">
    <div className="onboarding-top"><span>First run <strong>{complete}/4</strong></span><IconButton label="Dismiss setup guide" onClick={onDismiss}><X size={14} /></IconButton></div>
    <ol className="onboarding-steps">{steps.map((step, index) => <li key={step.label} className={`${step.done ? 'done' : ''} ${index === next ? 'current' : ''}`}><span className="step-dot">{step.done ? <Check size={11} strokeWidth={2.4} /> : index + 1}</span><span>{step.label}</span></li>)}</ol>
    <button className="onboarding-next" onClick={onNext}>{actions[next]}<ChevronRight size={14} /></button>
  </section>;
}
