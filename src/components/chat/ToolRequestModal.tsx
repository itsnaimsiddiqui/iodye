'use client';

import React, { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, Sparkles, ExternalLink, AlertCircle } from 'lucide-react';

interface ToolRequestModalProps {
  isOpen: boolean;
  initialQuery?: string;
  onClose: () => void;
}

const GITHUB_ISSUES_BASE_URL = 'https://github.com/itsnaimsiddiqui/iodye/issues/new';

export function ToolRequestModal({ isOpen, initialQuery = '', onClose }: ToolRequestModalProps) {
  const [toolName, setToolName] = useState(initialQuery);
  const [details, setDetails] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [deliveredRemotely, setDeliveredRemotely] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const web3FormsKey = process.env.NEXT_PUBLIC_WEB3FORMS_KEY;
  const customEndpoint = process.env.NEXT_PUBLIC_TOOL_REQUEST_ENDPOINT;

  // Sync form state whenever modal opens with a new query
  useEffect(() => {
    if (isOpen) {
      setToolName(initialQuery || '');
      setDetails('');
      setSubmitted(false);
      setDeliveredRemotely(false);
      setSubmitError(null);
    }
  }, [isOpen, initialQuery]);

  if (!isOpen) return null;

  const buildGitHubIssueUrl = () => {
    const title = `[Tool Request] ${toolName.trim() || 'New Tool'}`;
    const bodyLines = [
      `### Requested Tool`,
      toolName.trim(),
      '',
      `### What it should do`,
      details.trim() || '_No additional details provided._',
      '',
      email.trim() ? `**Contact:** ${email.trim()}` : '',
      `_Submitted via iodye.com_`,
    ].filter(Boolean);

    const params = new URLSearchParams({
      title,
      body: bodyLines.join('\n'),
    });
    return `${GITHUB_ISSUES_BASE_URL}?${params.toString()}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);

    const payload = {
      toolName: toolName.trim(),
      details: details.trim(),
      email: email.trim(),
      timestamp: new Date().toISOString(),
    };

    // Always keep a local browser backup
    try {
      const requests = JSON.parse(localStorage.getItem('iodye_tool_requests') || '[]');
      requests.push({ id: Date.now(), ...payload });
      localStorage.setItem('iodye_tool_requests', JSON.stringify(requests));
    } catch {
      // Ignore storage errors
    }

    let remoteSuccess = false;

    try {
      if (web3FormsKey) {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            access_key: web3FormsKey,
            subject: `[iodye Tool Request] ${payload.toolName}`,
            from_name: 'iodye Tool Request',
            replyto: payload.email || undefined,
            tool_name: payload.toolName,
            details: payload.details || 'N/A',
            user_email: payload.email || 'Not provided',
          }),
        });
        const data = (await res.json()) as { success?: boolean; message?: string };
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Unable to send request right now.');
        }
        remoteSuccess = true;
      } else if (customEndpoint) {
        const res = await fetch(customEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          throw new Error('Unable to send request right now.');
        }
        remoteSuccess = true;
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? `${err.message} You can still send it directly via GitHub Issue below.`
          : 'Could not reach the request service. You can submit via GitHub Issue below.'
      );
      setIsSubmitting(false);
      return;
    }

    setDeliveredRemotely(remoteSuccess);
    setSubmitted(true);
    setIsSubmitting(false);

    if (remoteSuccess) {
      setTimeout(() => {
        setSubmitted(false);
        onClose();
      }, 2400);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden p-6 space-y-5 animate-slide-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold text-base">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>Request a Tool</span>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 flex flex-col items-center justify-center text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 animate-bounce" />
            <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {deliveredRemotely ? 'Request Sent!' : 'Request Saved!'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
              {deliveredRemotely
                ? 'Thank you! Your request has been delivered to our team to review for future tools.'
                : 'Your request is noted. For fastest review by the developer, you can also post it directly to our GitHub tool queue:'}
            </p>

            {!deliveredRemotely && (
              <div className="flex flex-col w-full gap-2 pt-2">
                <a
                  href={buildGitHubIssueUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onClose()}
                  className="inline-flex items-center justify-center gap-1.5 w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-sm transition"
                >
                  <span>Post Directly to GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {submitError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Tool or Feature Name
              </label>
              <input
                type="text"
                required
                value={toolName}
                onChange={(e) => setToolName(e.target.value)}
                placeholder="e.g. JSON Formatter, PDF Merger, Image Resizer..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                What should this tool do? (Optional)
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Briefly describe what you'd like to accomplish..."
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Your Email (Optional, to be notified when released)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <a
                href={buildGitHubIssueUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 transition"
                title="Submit via GitHub Issues"
              >
                <span>GitHub Issue</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-sm transition disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Sending...' : 'Submit Request'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
