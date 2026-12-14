import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Lock, LogOut, RefreshCw, Trash2, X } from 'lucide-react';
import { PortraitWork } from '../types/gallery';
import {
  approveLiveSubmission,
  completeCuratorNewPassword,
  deleteLiveSubmission,
  fetchPendingSubmissions,
  getStorageRuntimeInfo,
  signInCurator,
} from '../services/storageAdapter';

interface CuratorDrawerProps {
  isOpen: boolean;
  localPendingWorks: PortraitWork[];
  onClose: () => void;
  onApproveLocal: (id: string) => void;
  onDeleteLocal: (id: string) => void;
  onLiveGalleryUpdated: () => Promise<void>;
}

export function CuratorDrawer({
  isOpen,
  localPendingWorks,
  onClose,
  onApproveLocal,
  onDeleteLocal,
  onLiveGalleryUpdated,
}: CuratorDrawerProps) {
  const runtime = getStorageRuntimeInfo();
  const isLiveAws = runtime.mode === 'aws-s3';

  // Curator JWT is intentionally kept in React state memory only (never localStorage)
  const [curatorToken, setCuratorToken] = useState<string | null>(null);
  const [challengeSession, setChallengeSession] = useState<{
    session: string;
    username: string;
  } | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [queueLoading, setQueueLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [livePending, setLivePending] = useState<PortraitWork[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadLiveQueue = useCallback(async (token: string) => {
    setQueueLoading(true);
    setErrorMessage(null);
    try {
      const items = await fetchPendingSubmissions(token);
      setLivePending(items);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load pending queue.';
      setErrorMessage(msg);
      if (msg.toLowerCase().includes('expired')) {
        setCuratorToken(null);
      }
    } finally {
      setQueueLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    if (isLiveAws && curatorToken) {
      void loadLiveQueue(curatorToken);
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, isLiveAws, curatorToken, loadLiveQueue]);

  const handleSignIn = async (event: FormEvent) => {
    event.preventDefault();
    setAuthLoading(true);
    setErrorMessage(null);

    try {
      const result = await signInCurator(email, password);
      setPassword('');

      if (result.status === 'new_password_required') {
        setChallengeSession({ session: result.session, username: result.username });
        return;
      }

      setCuratorToken(result.idToken);
      await loadLiveQueue(result.idToken);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteNewPassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!challengeSession) return;
    setAuthLoading(true);
    setErrorMessage(null);

    try {
      const idToken = await completeCuratorNewPassword(
        challengeSession.username,
        newPassword,
        challengeSession.session
      );
      setChallengeSession(null);
      setNewPassword('');
      setCuratorToken(idToken);
      await loadLiveQueue(idToken);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    setCuratorToken(null);
    setChallengeSession(null);
    setLivePending([]);
    setPassword('');
    setNewPassword('');
    setErrorMessage(null);
  };

  const handleApproveLive = async (id: string) => {
    if (!curatorToken) return;
    setBusyId(id);
    setErrorMessage(null);
    try {
      await approveLiveSubmission(id, curatorToken);
      setLivePending((prev) => prev.filter((item) => item.id !== id));
      await onLiveGalleryUpdated();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteLive = async (id: string) => {
    if (!curatorToken) return;
    setBusyId(id);
    setErrorMessage(null);
    try {
      await deleteLiveSubmission(id, curatorToken);
      setLivePending((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Deletion failed.');
    } finally {
      setBusyId(null);
    }
  };

  const displayedQueue = isLiveAws ? livePending : localPendingWorks;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="curator-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="curator-drawer-title"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040406]/90 p-4 backdrop-blur-md sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg border border-white/[0.09] bg-[#0D0D11] p-5 sm:p-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <p className="text-xs font-medium text-[#C8A2C8]">
                  {isLiveAws ? 'AWS Cognito Protected Moderation' : 'Local Prototype Queue'}
                </p>
                <h2
                  id="curator-drawer-title"
                  className="mt-1 font-display text-3xl font-normal text-[#F5F2EC]"
                >
                  Curator Review Studio
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {isLiveAws && curatorToken && (
                  <>
                    <button
                      type="button"
                      onClick={() => void loadLiveQueue(curatorToken)}
                      disabled={queueLoading}
                      aria-label="Refresh pending queue"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.08] text-[#B8B3C0] transition-colors hover:border-white/20 hover:text-white"
                    >
                      <RefreshCw className={`h-4 w-4 ${queueLoading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/[0.08] px-3 py-2 text-xs text-[#B8B3C0] transition-colors hover:border-white/20 hover:text-white whitespace-nowrap"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      Sign Out
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close curator studio"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.08] text-[#B8B3C0] transition-colors hover:border-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="mt-4 rounded-md border border-[#E598A8]/30 bg-[#231319] px-4 py-3 text-xs text-[#F2B8C4]"
              >
                {errorMessage}
              </p>
            )}

            {/* Live AWS Mode: Cognito Sign-In Gate or First-Login Password Setup */}
            {isLiveAws && !curatorToken ? (
              challengeSession ? (
                <form
                  onSubmit={handleCompleteNewPassword}
                  className="mx-auto my-8 max-w-md space-y-5"
                >
                  <div className="flex items-start gap-3 text-xs leading-relaxed text-[#A8A3B1]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A2C8]" aria-hidden="true" />
                    <p>
                      First-time Curator sign-in: choose a permanent password (12+ characters with
                      uppercase, lowercase, number, and symbol) to finish activating your account.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="curator-new-password"
                      className="block text-xs font-medium text-[#CFCAD6]"
                    >
                      New Permanent Password
                    </label>
                    <input
                      id="curator-new-password"
                      type="password"
                      required
                      minLength={12}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-2 h-11 w-full rounded-md border border-white/[0.1] bg-[#121218] px-3.5 text-sm text-[#F4F2ED] focus:border-[#C8A2C8] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="min-h-[44px] w-full rounded-md bg-[#C8A2C8] px-5 py-2.5 text-sm font-semibold text-[#100D12] transition-colors hover:bg-[#DFC7E2] disabled:opacity-50"
                  >
                    {authLoading ? 'Activating Account…' : 'Set Password & Sign In'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignIn} className="mx-auto my-8 max-w-md space-y-5">
                  <div className="flex items-start gap-3 text-xs leading-relaxed text-[#A8A3B1]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A2C8]" aria-hidden="true" />
                    <p>
                      Sign in with your admin-provisioned AWS Cognito curator account to inspect
                      private staging submissions. Session tokens remain in memory only.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="curator-email"
                      className="block text-xs font-medium text-[#CFCAD6]"
                    >
                      Curator Email
                    </label>
                    <input
                      id="curator-email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="curator@yourdomain.com"
                      className="mt-2 h-11 w-full rounded-md border border-white/[0.1] bg-[#121218] px-3.5 text-sm text-[#F4F2ED] placeholder:text-[#6B6674] focus:border-[#C8A2C8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="curator-password"
                      className="block text-xs font-medium text-[#CFCAD6]"
                    >
                      Password
                    </label>
                    <input
                      id="curator-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-2 h-11 w-full rounded-md border border-white/[0.1] bg-[#121218] px-3.5 text-sm text-[#F4F2ED] focus:border-[#C8A2C8] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="min-h-[44px] w-full rounded-md bg-[#C8A2C8] px-5 py-2.5 text-sm font-semibold text-[#100D12] transition-colors hover:bg-[#DFC7E2] disabled:opacity-50"
                  >
                    {authLoading ? 'Authenticating with Cognito…' : 'Sign In as Curator'}
                  </button>
                </form>
              )
            ) : (
              <div className="mt-6">
                {!isLiveAws && (
                  <p className="mb-6 rounded-md border border-white/[0.08] bg-[#121218] px-4 py-3 text-xs leading-relaxed text-[#A8A3B1]">
                    Running in local browser prototype mode. Deploy{' '}
                    <code className="font-mono text-[#DFC7E2]">infrastructure/cloudformation.yaml</code>{' '}
                    and set <code className="font-mono text-[#DFC7E2]">VITE_AWS_API_ENDPOINT</code> +{' '}
                    <code className="font-mono text-[#DFC7E2]">VITE_COGNITO_CLIENT_ID</code> to enable
                    live Cognito-authenticated S3 staging moderation.
                  </p>
                )}

                {queueLoading ? (
                  <p className="py-12 text-center text-sm text-[#9D98A6]">
                    Loading encrypted staging submissions…
                  </p>
                ) : displayedQueue.length === 0 ? (
                  <div className="rounded-lg border border-white/[0.08] bg-[#111116] px-6 py-14 text-center">
                    <p className="font-display text-2xl italic text-[#EAE6EE]">
                      The curation queue is clear.
                    </p>
                    <p className="mt-2 text-xs text-[#9D98A6]">
                      New 18+ anonymous portraits waiting for approval will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
                    {displayedQueue.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between rounded-lg border border-white/[0.08] bg-[#121218] p-4"
                      >
                        <div className="polaroid-paper mx-auto w-full max-w-[270px] rounded-[3px] p-3 pb-6">
                          <div className="polaroid-aperture aspect-square w-full overflow-hidden bg-[#151419]">
                            <img
                              src={item.imageUrl}
                              alt={`Pending portrait ${item.archiveNumber}`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <p className="mt-3 font-display text-base italic leading-snug text-[#1F1C22]">
                            “{item.caption}”
                          </p>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-[#5B5560]">
                            <span className="font-mono tabular-nums">{item.archiveNumber}</span>
                            <span>{item.chapter}</span>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-4">
                          <span className="text-[11px] text-[#9D98A6]">
                            18+ Verified · {item.locationLabel}
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() =>
                                isLiveAws
                                  ? void handleApproveLive(item.id)
                                  : onApproveLocal(item.id)
                              }
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#C8A2C8] px-3 py-1.5 text-xs font-semibold text-[#100D12] transition-colors hover:bg-[#DFC7E2] disabled:opacity-50 whitespace-nowrap"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() =>
                                isLiveAws
                                  ? void handleDeleteLive(item.id)
                                  : onDeleteLocal(item.id)
                              }
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#D6D2DC] transition-colors hover:border-[#E598A8]/50 hover:text-[#F2B8C4] disabled:opacity-50 whitespace-nowrap"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Purge
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
