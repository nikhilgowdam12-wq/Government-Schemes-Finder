import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { Session, User } from '@supabase/supabase-js';
import { AdminLoginModal } from './components/AdminLoginModal.tsx';
import { AdminPortalView } from './components/AdminPortalView.tsx';
import { CitizenAlertsDrawer } from './components/CitizenAlertsDrawer.tsx';
import { DashboardSpotlightSection } from './components/DashboardSpotlightSection.tsx';
import { EligibilityAndReaderSection } from './components/EligibilityAndReaderSection.tsx';
import { PrintableChecklistModal } from './components/PrintableChecklistModal.tsx';
import { SavedSchemesView } from './components/SavedSchemesView.tsx';
import { SchemeDetailModal } from './components/SchemeDetailModal.tsx';
import { SchemeDivisionsSection } from './components/SchemeDivisionsSection.tsx';
import { SchemeRagChat } from './components/SchemeRagChat.tsx';
import { VidhanaSoudhaHero } from './components/VidhanaSoudhaHero.tsx';
import { SEED_SCHEMES, STANDARD_DIVISIONS } from './data/seedSchemes.ts';
import { getBrowserSupabaseClient } from './utils/browserSupabase.ts';
import {
  syncCitizenBasicProfile,
  type SupabaseUserLike,
} from './utils/citizenProfileSync.ts';
import type {
  CitizenProfileInput,
  EligibilityResult,
  Language,
  Scheme,
  SchemeLevel,
  SchemeNotification,
  SchemesApiResponse,
} from './types/scheme.ts';
import {
  evaluateAllSchemes,
  sortEligibilityResultsByPriority,
  type EvaluationSummary,
} from './utils/evaluator.ts';
import {
  loadCheckedDocumentsFromStorage,
  resetSchemeChecklistState,
  saveCheckedDocumentsToStorage,
  toggleDocumentCheckedState,
} from './utils/documentChecklist.ts';
import {
  loadSavedSchemesFromStorage,
  mergeSavedSchemeIds,
  saveSchemesToStorage,
  toggleSavedSchemeId,
} from './utils/savedSchemes.ts';
import { UI_TRANSLATIONS } from './utils/i18n.ts';

const PROFILE_STORAGE_KEY = 'vs_citizen_profile_id';

const INITIAL_PROFILE: CitizenProfileInput = {
  state: 'Karnataka',
  age: '',
  annual_income: '',
  gender: '',
  occupation: '',
  land_acres: '',
  is_student: '',
  has_disability: '',
};
const normalizedDivision = (value?: string | null): string =>
  (value ?? '').trim().replace(/\s*\/\s*/g, '/');
export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [schemes, setSchemes] = useState<Scheme[]>(SEED_SCHEMES);
  const [dbSource, setDbSource] = useState<'supabase' | 'fallback'>('fallback');
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [dbMessage, setDbMessage] = useState<string | null>(null);

  const [selectedDivision, setSelectedDivision] = useState<string>('ALL');
  const [profile, setProfile] = useState<CitizenProfileInput>(INITIAL_PROFILE);
  const [levelFilter, setLevelFilter] = useState<'all' | SchemeLevel>('all');
  const [evaluationResults, setEvaluationResults] = useState<
    EligibilityResult[] | null
  >(null);
  const [evaluationSummary, setEvaluationSummary] =
    useState<EvaluationSummary | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const [profileId, setProfileId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(PROFILE_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [email, setEmail] = useState('');
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [notifyBrowser, setNotifyBrowser] = useState(false);
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported',
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveMessage, setProfileSaveMessage] = useState<string | null>(
    null,
  );
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<SchemeNotification[]>([]);

  // In-memory Admin Portal session state (never persisted to browser storage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<
    'public' | 'eligibility' | 'saved' | 'admin'
  >(() => {
    if (typeof window === 'undefined') return 'public';
    if (window.location.hash === '#eligibility') return 'eligibility';
    if (window.location.hash === '#saved') return 'saved';
    return 'public';
  });
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  // Supabase Auth citizen session state for Citizen Alerts & Preferences
  const [citizenSession, setCitizenSession] = useState<Session | null>(null);
  const [citizenUser, setCitizenUser] = useState<User | null>(null);
  const [citizenAuthConfigured, setCitizenAuthConfigured] = useState(false);
  const [citizenDrawerOpen, setCitizenDrawerOpen] = useState(false);
  const [alertsToast, setAlertsToast] = useState<string | null>(null);
  const [detailScheme, setDetailScheme] = useState<Scheme | null>(null);
  const [printableSchemes, setPrintableSchemes] = useState<Scheme[] | null>(null);
  const [savedSchemeIds, setSavedSchemeIds] = useState<string[]>(() =>
    typeof window !== 'undefined'
      ? loadSavedSchemesFromStorage(window.localStorage)
      : [],
  );
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>(() =>
    typeof window !== 'undefined'
      ? loadCheckedDocumentsFromStorage(window.localStorage)
      : {},
  );

  const syncSavedSchemesRemote = (ids: string[], accessToken: string | undefined) => {
    if (!accessToken) return;
    fetch('/api/citizen/saved-schemes', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ savedSchemeIds: ids }),
    }).catch((err) => {
      console.warn(
        '[SavedSchemes] Background Supabase sync skipped:',
        err instanceof Error ? err.message : err,
      );
    });
  };

  const handleToggleSaveScheme = (schemeId: string) => {
    setSavedSchemeIds((prev) => {
      const next = toggleSavedSchemeId(prev, schemeId);
      if (typeof window !== 'undefined') {
        saveSchemesToStorage(next, window.localStorage);
      }
      syncSavedSchemesRemote(next, citizenSession?.access_token);
      return next;
    });
  };

  const handleClearAllSavedSchemes = () => {
    setSavedSchemeIds([]);
    if (typeof window !== 'undefined') {
      saveSchemesToStorage([], window.localStorage);
    }
    syncSavedSchemesRemote([], citizenSession?.access_token);
  };

  const handleToggleDocument = (docKey: string) => {
    setCheckedDocs((prev) => {
      const next = toggleDocumentCheckedState(prev, docKey);
      if (typeof window !== 'undefined') {
        saveCheckedDocumentsToStorage(next, window.localStorage);
      }
      return next;
    });
  };

  const handleResetSchemeChecklist = (scheme: Scheme) => {
    setCheckedDocs((prev) => {
      const next = resetSchemeChecklistState(prev, scheme);
      if (typeof window !== 'undefined') {
        saveCheckedDocumentsToStorage(next, window.localStorage);
      }
      return next;
    });
  };

  const t = UI_TRANSLATIONS[language];
  const languageRef = useRef<Language>(language);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    let mounted = true;
    let subscription: { unsubscribe: () => void } | null = null;
    const hadAuthCallback =
      typeof window !== 'undefined' &&
      (window.location.hash.includes('access_token=') ||
        new URLSearchParams(window.location.search).has('code') ||
        new URLSearchParams(window.location.search).has('token_hash'));

    getBrowserSupabaseClient().then(({ client, configured }) => {
      if (!mounted) return;
      setCitizenAuthConfigured(configured);
      if (!client) return;

      client.auth.getSession().then(({ data }) => {
        if (!mounted) return;
        setCitizenSession(data.session ?? null);
        setCitizenUser(data.session?.user ?? null);
        if (data.session?.user && data.session?.access_token) {
          void syncCitizenBasicProfile(
            data.session.user as SupabaseUserLike,
            data.session.access_token,
          );
        }
        if (data.session && hadAuthCallback) {
          setCitizenDrawerOpen(true);
        }
      });

      const { data: listener } = client.auth.onAuthStateChange(
        (event, nextSession) => {
          if (!mounted) return;
          setCitizenSession(nextSession ?? null);
          setCitizenUser(nextSession?.user ?? null);
          if (nextSession?.user && nextSession?.access_token) {
            void syncCitizenBasicProfile(
              nextSession.user as SupabaseUserLike,
              nextSession.access_token,
            );
          }
          if (event === 'SIGNED_IN' && nextSession && hadAuthCallback) {
            setCitizenDrawerOpen(true);
            if (nextSession.user?.email) {
              setAlertsToast(
                UI_TRANSLATIONS[languageRef.current].citizenSignedInReturningToast(
                  nextSession.user.email,
                ),
              );
            }
            try {
              window.history.replaceState({}, document.title, window.location.pathname);
            } catch {
              // Ignore history errors in restricted iframes
            }
          }
        },
      );
      subscription = listener.subscription;
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const token = citizenSession?.access_token;
    if (!token) return;
    let active = true;
    fetch('/api/citizen/saved-schemes', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { savedSchemeIds?: string[] } | null) => {
        if (!active || !Array.isArray(data?.savedSchemeIds)) return;
        setSavedSchemeIds((prev) => {
          const merged = mergeSavedSchemeIds(prev, data.savedSchemeIds ?? []);
          if (typeof window !== 'undefined') {
            saveSchemesToStorage(merged, window.localStorage);
          }
          if (merged.length !== (data.savedSchemeIds?.length ?? 0)) {
            syncSavedSchemesRemote(merged, token);
          }
          return merged;
        });
      })
      .catch((err) => {
        console.warn(
          '[SavedSchemes] Unable to load remote bookmarks:',
          err instanceof Error ? err.message : err,
        );
      });
    return () => {
      active = false;
    };
  }, [citizenSession?.access_token]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleHashChange = () => {
      if (window.location.hash === '#eligibility') {
        setActiveView((prev) => (prev === 'admin' ? prev : 'eligibility'));
      } else if (window.location.hash === '#saved') {
        setActiveView((prev) => (prev === 'admin' ? prev : 'saved'));
      } else {
        setActiveView((prev) =>
          prev === 'eligibility' || prev === 'saved' ? 'public' : prev,
        );
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!alertsToast) return;
    const timer = window.setTimeout(() => {
      setAlertsToast(null);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [alertsToast]);

  const handleOpenEligibilityView = () => {
    setActiveView('eligibility');
    if (typeof window !== 'undefined') {
      try {
        if (window.location.hash !== '#eligibility') {
          window.history.pushState(null, '', '#eligibility');
        }
      } catch {
        // Ignore history restrictions in sandboxed iframes
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenSavedSchemesView = () => {
    setActiveView('saved');
    if (typeof window !== 'undefined') {
      try {
        if (window.location.hash !== '#saved') {
          window.history.pushState(null, '', '#saved');
        }
      } catch {
        // Ignore history restrictions in sandboxed iframes
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigatePublicSection = (
    sectionId?: 'divisions' | 'scheme-chat',
  ) => {
    setActiveView('public');
    if (typeof window !== 'undefined') {
      try {
        const nextHash = sectionId ? `#${sectionId}` : '';
        window.history.pushState(
          null,
          '',
          `${window.location.pathname}${window.location.search}${nextHash}`,
        );
      } catch {
        // Ignore history restrictions in sandboxed iframes
      }
      if (sectionId) {
        requestAnimationFrame(() => {
          setTimeout(() => {
            document
              .getElementById(sectionId)
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 40);
        });
      } else {
        requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }
    }
  };

  useEffect(() => {
    let active = true;

    async function loadSchemesFromSupabase() {
      const { client, configured } = await getBrowserSupabaseClient();
      if (!active) return;

      setSupabaseConfigured(configured);

      if (!client || !configured) {
        setSchemes(SEED_SCHEMES);
        setDbSource('fallback');
        return;
      }

      const { data, error } = await client
        .from('schemes')
        .select('*');

      if (!active) return;

      if (error) {
        console.error('[Vidhana Soudha] Supabase schemes query failed:', error.message);
        setSchemes(SEED_SCHEMES);
        setDbSource('fallback');
        setDbMessage(t.dbFallbackFetchError);
        return;
      }

      if (Array.isArray(data) && data.length > 0) {
        const normalizedSchemes = (data as Scheme[]).map((s) => {
          let parsedCriteria: unknown = s.criteria;
          if (typeof parsedCriteria === 'string') {
            try {
              parsedCriteria = JSON.parse(parsedCriteria);
            } catch {
              parsedCriteria = [];
            }
          }
          const criteriaArray = Array.isArray(parsedCriteria)
            ? parsedCriteria
            : parsedCriteria && typeof parsedCriteria === 'object'
              ? Object.values(parsedCriteria)
              : [];
const safeCriteria = criteriaArray.map((item) => {
          const c = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            ...c,
            field: typeof c.field === 'string' ? c.field : '',
            label: typeof c.label === 'string' ? c.label : '',
            operator: typeof c.operator === 'string' ? c.operator : '',
            value: c.value ?? '',
          };
        });

        return {
          ...s,
          domain: normalizedDivision(s.domain),
          criteria: safeCriteria,
        };
        });
        setSchemes(normalizedSchemes);
        setDbSource('supabase');
        setDbMessage(null);
      } else {
        setSchemes(SEED_SCHEMES);
        setDbSource('fallback');
      }
    }

    void loadSchemesFromSupabase();

    return () => {
      active = false;
    };
  }, [t.dbFallbackFetchError]);

  // Restore saved citizen profile & notifications on mount if profileId exists
  useEffect(() => {
    if (!profileId) return;
    let active = true;
    fetch(`/api/profile/${encodeURIComponent(profileId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.profile) return;
        setProfile(data.profile.profile);
        setEmail(data.profile.email || '');
        setNotifyEmail(Boolean(data.profile.notifyEmail));
        setNotifyBrowser(Boolean(data.profile.notifyBrowser));
        if (Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {
        // Ignore if session storage reset
      });
    return () => {
      active = false;
    };
  }, [profileId]);

  const divisions = useMemo(() => {
    const normalizedStandard = STANDARD_DIVISIONS.map((d) =>
      normalizedDivision(d),
    );
    const standardSet = new Set<string>(normalizedStandard);
    const extras: string[] = [];
    for (const s of schemes) {
      const domain = normalizedDivision(s.domain);
      if (domain && !standardSet.has(domain) && !extras.includes(domain)) {
        extras.push(domain);
      }
    }
    return [...normalizedStandard, ...extras];
  }, [schemes]);

  useEffect(() => {
    if (selectedDivision !== 'ALL' && !divisions.includes(selectedDivision)) {
      setSelectedDivision('ALL');
    }
  }, [divisions, selectedDivision]);

  const handleCheckEligibility = async () => {
    setIsEvaluating(true);
    try {
      const isLocalDev =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1');

      if (isLocalDev) {
        try {
          const res = await fetch('/api/evaluate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profile, level: levelFilter }),
          });
          if (res.ok) {
            const data = await res.json();
            setEvaluationResults(sortEligibilityResultsByPriority(data.results));
            setEvaluationSummary(data.summary);
            if (data.source === 'supabase' || data.source === 'fallback') {
              setDbSource(data.source);
            }
            if (typeof data.supabaseConfigured === 'boolean') {
              setSupabaseConfigured(data.supabaseConfigured);
            }
            if (data.source === 'fallback' && data.message) {
              setDbMessage(data.message);
            } else if (data.source === 'supabase') {
              setDbMessage(null);
            }
            return;
          }
        } catch (err) {
          console.warn(
            '[Vidhana Soudha] Local /api/evaluate unavailable, using client evaluator:',
            err,
          );
        }
      }

      const local = evaluateAllSchemes(schemes, profile, levelFilter);
      setEvaluationResults(sortEligibilityResultsByPriority(local.results));
      setEvaluationSummary(local.summary);
    } catch (err) {
      console.error('[Vidhana Soudha] Eligibility evaluation failed:', err);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleResetProfile = () => {
    setProfile(INITIAL_PROFILE);
    setLevelFilter('all');
    setEvaluationResults(null);
    setEvaluationSummary(null);
    setProfileSaveMessage(null);
    setProfileSaveError(null);
  };

  const handleNotifyBrowserChange = async (enabled: boolean) => {
    setNotifyBrowser(enabled);
    setProfileSaveError(null);
    if (
      enabled &&
      typeof window !== 'undefined' &&
      'Notification' in window
    ) {
      try {
        const perm =
          window.Notification.permission === 'default'
            ? await window.Notification.requestPermission()
            : window.Notification.permission;
        setBrowserPermission(perm);
      } catch {
        setBrowserPermission(window.Notification.permission);
      }
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setProfileSaveError(null);
    setProfileSaveMessage(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId,
          profile,
          email,
          notifyEmail,
          notifyBrowser,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to save profile.');
      }

      setProfileId(data.profileId);
      try {
        window.localStorage.setItem(PROFILE_STORAGE_KEY, data.profileId);
      } catch {
        // Ignore storage errors in restricted iframes
      }

      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
      setProfileSaveMessage(
        t.profileSavedMsg(data.matchingSchemeCount ?? 0, data.savedTo),
      );
    } catch (err) {
      setProfileSaveError(
        err instanceof Error ? err.message : 'Unable to save profile.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCircularIngested = (
    ingestedScheme: Scheme,
    updatedSchemes: Scheme[],
    source: 'supabase' | 'fallback',
    matchedNotifications?: SchemeNotification[],
  ) => {
    setSchemes(updatedSchemes);
    setDbSource(source);
    if (source === 'supabase') {
      setDbMessage(null);
    }
    if (selectedDivision !== 'ALL') {
      setSelectedDivision(ingestedScheme.domain);
    }
    if (evaluationResults !== null) {
      const refreshed = evaluateAllSchemes(updatedSchemes, profile, levelFilter);
      setEvaluationResults(refreshed.results);
      setEvaluationSummary(refreshed.summary);
    }

    if (matchedNotifications && matchedNotifications.length > 0 && profileId) {
      const mine = matchedNotifications.filter(
        (n) => n.profile_id === profileId,
      );
      if (mine.length > 0) {
        setNotifications((prev) => {
          const existingIds = new Set(prev.map((p) => p.scheme_id));
          const merged = [...mine.filter((m) => !existingIds.has(m.scheme_id)), ...prev];
          return merged;
        });

        if (
          notifyBrowser &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          try {
            new window.Notification(`New Matching Scheme: ${ingestedScheme.name}`, {
              body: ingestedScheme.summary,
            });
          } catch {
            // Ignore notification errors in sandboxed iframes
          }
        }
      }
    }
  };

  const handleSchemesChanged = (
    updatedSchemes: Scheme[],
    source: 'supabase' | 'fallback',
  ) => {
    setSchemes(updatedSchemes);
    setDbSource(source);
    if (source === 'supabase') {
      setDbMessage(null);
    }
    if (evaluationResults !== null) {
      const refreshed = evaluateAllSchemes(updatedSchemes, profile, levelFilter);
      setEvaluationResults(refreshed.results);
      setEvaluationSummary(refreshed.summary);
    }
  };

  const handleOpenAdminPortal = () => {
    if (adminToken) {
      setActiveView('admin');
    } else {
      setLoginModalOpen(true);
    }
  };

  const handleAdminAuthenticated = (token: string) => {
    setAdminToken(token);
    setLoginModalOpen(false);
    setActiveView('admin');
  };

  const handleAdminUnauthorized = () => {
    setAdminToken(null);
    setActiveView('public');
    setLoginModalOpen(true);
  };

  const handleAdminLogout = async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
        });
      } catch {
        // Clear local session state regardless of network response
      }
    }
    setAdminToken(null);
    setActiveView('public');
  };

  const savedSchemes = useMemo(() => {
    const byId = new Map<string, Scheme>();
    for (const s of schemes) {
      byId.set(s.id, s);
    }
    return savedSchemeIds
      .map((id) => byId.get(id))
      .filter((s): s is Scheme => Boolean(s));
  }, [schemes, savedSchemeIds]);

  if (activeView === 'admin' && adminToken) {
    return (
      <>
        <AdminPortalView
          language={language}
          onLanguageChange={setLanguage}
          t={t}
          dbSource={dbSource}
          supabaseConfigured={supabaseConfigured}
          dbMessage={dbMessage}
          schemes={schemes}
          adminToken={adminToken}
          onCircularIngested={handleCircularIngested}
          onSchemesChanged={handleSchemesChanged}
          onReturnToPublic={() => setActiveView('public')}
          onLogout={handleAdminLogout}
          onUnauthorized={handleAdminUnauthorized}
        />
        <AdminLoginModal
          isOpen={loginModalOpen}
          onClose={() => setLoginModalOpen(false)}
          onAuthenticated={handleAdminAuthenticated}
          t={t}
        />
      </>
    );
  }

  const heroActiveView: 'public' | 'eligibility' | 'saved' =
    activeView === 'eligibility'
      ? 'eligibility'
      : activeView === 'saved'
        ? 'saved'
        : 'public';

  return (
    <div
      lang={language}
      className="min-h-screen bg-[#F9F7F3] text-[#1C1917]"
    >
      <VidhanaSoudhaHero
        language={language}
        onLanguageChange={setLanguage}
        t={t}
        dbSource={dbSource}
        supabaseConfigured={supabaseConfigured}
        dbMessage={dbMessage}
        schemeCount={schemes.length}
        isAdminAuthenticated={Boolean(adminToken)}
        onOpenAdminPortal={handleOpenAdminPortal}
        citizenUserEmail={citizenUser?.email ?? null}
        onOpenCitizenAlerts={() => setCitizenDrawerOpen(true)}
        activeView={heroActiveView}
        savedCount={savedSchemes.length}
        onOpenSavedSchemesView={handleOpenSavedSchemesView}
        onOpenEligibilityView={handleOpenEligibilityView}
        onNavigatePublicSection={handleNavigatePublicSection}
      />

      <main className={printableSchemes ? 'no-print' : ''}>
        {activeView === 'eligibility' ? (
          <EligibilityAndReaderSection
            profile={profile}
            onProfileChange={setProfile}
            levelFilter={levelFilter}
            onLevelFilterChange={setLevelFilter}
            onCheckEligibility={handleCheckEligibility}
            onResetProfile={handleResetProfile}
            onBackToDivisions={() => handleNavigatePublicSection()}
            evaluationResults={evaluationResults}
            evaluationSummary={evaluationSummary}
            isEvaluating={isEvaluating}
            email={email}
            onEmailChange={setEmail}
            notifyEmail={notifyEmail}
            onNotifyEmailChange={setNotifyEmail}
            notifyBrowser={notifyBrowser}
            onNotifyBrowserChange={handleNotifyBrowserChange}
            browserPermission={browserPermission}
            onSaveProfile={handleSaveProfile}
            savingProfile={savingProfile}
            profileSaveMessage={profileSaveMessage}
            profileSaveError={profileSaveError}
            notifications={notifications}
            language={language}
            t={t}
            checkedDocs={checkedDocs}
            onToggleDocument={handleToggleDocument}
            onResetChecklist={handleResetSchemeChecklist}
            savedSchemeIds={savedSchemeIds}
            onToggleSaveScheme={handleToggleSaveScheme}
          />
        ) : activeView === 'saved' ? (
          <SavedSchemesView
            savedSchemes={savedSchemes}
            language={language}
            t={t}
            checkedDocs={checkedDocs}
            onToggleDocument={handleToggleDocument}
            onResetChecklist={handleResetSchemeChecklist}
            onToggleSaveScheme={handleToggleSaveScheme}
            onClearAllSaved={handleClearAllSavedSchemes}
            onViewSchemeDetails={setDetailScheme}
            onOpenPrintChecklist={(list) => setPrintableSchemes(list)}
            onBackToMain={() => handleNavigatePublicSection()}
            onBrowseDivisions={() => handleNavigatePublicSection('divisions')}
            onOpenEligibilityView={handleOpenEligibilityView}
            evaluationResults={evaluationResults}
          />
        ) : (
          <>
            <DashboardSpotlightSection
              schemes={schemes}
              language={language}
              t={t}
              onViewSchemeDetails={setDetailScheme}
              checkedDocs={checkedDocs}
              onResetChecklist={handleResetSchemeChecklist}
              savedSchemeIds={savedSchemeIds}
              onToggleSaveScheme={handleToggleSaveScheme}
            />

            <SchemeDivisionsSection
              schemes={schemes}
              divisions={divisions}
              selectedDivision={selectedDivision}
              onSelectDivision={setSelectedDivision}
              language={language}
              t={t}
              onViewSchemeDetails={setDetailScheme}
              checkedDocs={checkedDocs}
              onToggleDocument={handleToggleDocument}
              onResetChecklist={handleResetSchemeChecklist}
              savedSchemeIds={savedSchemeIds}
              onToggleSaveScheme={handleToggleSaveScheme}
            />

            <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-8">
              <SchemeRagChat language={language} t={t} />
            </section>
          </>
        )}
      </main>

      <footer className="no-print border-t border-[#E5E0D8] bg-[#FBF9F5] py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 text-xs text-[#78716C] sm:flex-row sm:items-center sm:px-8">
          <span>{t.heroTitle}</span>
          <span>
            {t.heroEyebrow}
          </span>
        </div>
      </footer>

      <AdminLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={handleAdminAuthenticated}
        t={t}
      />

      <CitizenAlertsDrawer
        isOpen={citizenDrawerOpen}
        onClose={() => setCitizenDrawerOpen(false)}
        session={citizenSession}
        user={citizenUser}
        authConfigured={citizenAuthConfigured}
        divisions={divisions}
        appLanguage={language}
        onLanguageChange={setLanguage}
        t={t}
        onSaveSuccess={(message) => {
          setCitizenDrawerOpen(false);
          setAlertsToast(message);
          if (activeView === 'eligibility') {
            handleNavigatePublicSection();
          }
        }}
        onSignInToast={(message) => {
          setAlertsToast(message);
        }}
      />

      {alertsToast && (
        <div
          role="status"
          data-testid="citizen-prefs-saved-toast"
          className={`no-print fixed bottom-5 z-[60] flex max-w-[calc(100vw-2.5rem)] items-center gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-semibold text-[#14532D] shadow-lg ${
            citizenDrawerOpen ? 'left-5' : 'right-5'
          }`}
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#15803D]"
            aria-hidden="true"
          />
          <span>{alertsToast}</span>
          <button
            type="button"
            onClick={() => setAlertsToast(null)}
            aria-label={t.dismissNotificationLabel}
            className="ml-1 rounded p-0.5 text-[#14532D]/70 transition-colors hover:bg-[#DCFCE7] hover:text-[#14532D]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <SchemeDetailModal
        scheme={detailScheme}
        onClose={() => setDetailScheme(null)}
        language={language}
        t={t}
        checkedDocs={checkedDocs}
        onToggleDocument={handleToggleDocument}
        onResetChecklist={handleResetSchemeChecklist}
        onCheckEligibility={handleOpenEligibilityView}
        isSaved={detailScheme ? savedSchemeIds.includes(detailScheme.id) : false}
        onToggleSaveScheme={handleToggleSaveScheme}
        onPrintChecklist={(scheme) => setPrintableSchemes([scheme])}
      />

      <PrintableChecklistModal
        schemes={printableSchemes}
        onClose={() => setPrintableSchemes(null)}
        language={language}
        t={t}
        checkedDocs={checkedDocs}
        evaluationResults={evaluationResults}
      />
    </div>
  );
}
