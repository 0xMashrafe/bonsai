import { useState } from 'react';
import { AlertTriangle, Check, LoaderCircle, Send } from 'lucide-react';
import { buildReportPayload, ensureReportPermission, githubIssueUrl, REPORT_ENDPOINT, reportPreview, reportTooLarge } from '../../../lib/report';
import type { ActivityEntry } from '../../../lib/types';
import { Sheet } from './ui';

export function ReportIssue({ activity, onClose, notify }: {
  activity: ActivityEntry[];
  onClose: () => void;
  notify: (message: string, tone?: 'success' | 'warning' | 'neutral') => void;
}) {
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sent' | 'failed' | 'permission'>('idle');
  const payload = buildReportPayload(activity, note);
  const preview = reportPreview(payload);
  const issueUrl = githubIssueUrl(payload);

  const send = async () => {
    if (reportTooLarge(payload)) {
      notify('That report is too large. Shorten the note and try again.', 'warning');
      return;
    }
    setSending(true);
    setStatus('idle');
    try {
      const allowed = await ensureReportPermission();
      if (!allowed) { setStatus('permission'); return; }
      const response = await fetch(REPORT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error('Report service unavailable');
      setStatus('sent');
      notify('Report sent. Thank you for helping.', 'success');
    } catch {
      setStatus('failed');
    } finally {
      setSending(false);
    }
  };

  return <Sheet title="Report an issue" description="You choose what is shared. Nothing is sent until you press Send report." onClose={onClose}>
    <div className="report-preview">
      <div className="report-preview-head"><AlertTriangle size={13} /><span>This is the exact text that will be sent</span></div>
      <pre aria-label="Report preview">{preview}</pre>
    </div>
    <label className="field-label" htmlFor="report-note">Anything else we should know?</label>
    <textarea id="report-note" className="text-input report-note" maxLength={1000} placeholder="What happened just before the issue?" value={note} onChange={event => setNote(event.target.value)} />
    {status === 'sent' && <p className="report-status success"><Check size={13} />Sent. No account data was included.</p>}
    {status === 'permission' && <p className="report-status warning">Report sharing needs your permission. You can still open it on GitHub.</p>}
    {status === 'failed' && <p className="report-status warning">The report service is unavailable. You can open it on GitHub instead.</p>}
    <div className="report-actions">
      <button type="button" className="button button-primary" disabled={sending} onClick={() => void send()}>
        {sending ? <LoaderCircle size={13} className="spin" /> : <Send size={13} />}Send report
      </button>
      <a className="button button-secondary" href={issueUrl} target="_blank" rel="noreferrer">Open on GitHub</a>
    </div>
    <p className="settings-note">Handles, profile links, email addresses, and bios are removed before sending. There is no automatic error reporting.</p>
  </Sheet>;
}
