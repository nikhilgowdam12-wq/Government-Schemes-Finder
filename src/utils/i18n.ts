import type { CriterionField, CriterionOperator, Language, Scheme, SchemeLevel } from '../types/scheme.ts';
import {
  formatLocaleDate,
  localizeClauseReference,
  localizeDivisionName,
  localizeDocumentLabel,
  localizeSchemeContent,
  localizeStateName,
} from './schemeLocalization.ts';

export {
  formatLocaleDate,
  localizeClauseReference,
  localizeDivisionName,
  localizeDocumentLabel,
  localizeStateName,
};

export interface UiDictionary {
  brandTitle: string;
  primaryNavAriaLabel: string;
  heroPhotoAlt: string;
  heroPhotoCaption: string;
  dismissNotificationLabel: string;
  dbFallbackFetchError: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  dbConnected: string;
  dbFallback: string;
  dbLiveLabel: (count: number) => string;
  dbFallbackLabel: (count: number) => string;
  languageLabel: string;
  navDivisions: string;
  navEligibility: string;
  navReader: string;
  navAssistant: string;
  navReference: string;

  divisionsTitle: string;
  divisionsSubtitle: string;
  allSchemesTab: string;
  divisionLabels: Record<string, string>;
  divisionDescriptions: Record<string, string>;
  schemeCountBadge: (count: number) => string;
  divisionExpandCta: string;
  divisionCollapseCta: string;
  allDivisionsBackBtn: (count: number) => string;
  switchDivisionLabel: string;
  levelLabels: Record<SchemeLevel, string>;
  criteriaCountLabel: (count: number) => string;
  requiredDocsTitle: string;
  docsReadyProgressLabel: (ready: number, total: number) => string;
  readyToApplyBadge: string;
  resetChecklistBtn: string;
  officialPortalCta: string;
  noSchemesInDivision: string;

  statsTotalSchemes: string;
  statsStateSchemes: string;
  statsCentralSchemes: string;
  statsDivisions: string;

  recentSchemesTitle: string;
  recentSchemesSubtitle: string;
  viewDetailsDocsBtn: string;
  updatedLabel: string;

  catalogSearchPlaceholder: string;
  catalogLevelFilterLabel: string;
  catalogLevelAll: string;
  catalogLevelState: string;
  catalogLevelCentral: string;
  catalogCitizenGroupLabel: string;
  citizenGroupLabels: Record<
    'all' | 'health' | 'students' | 'women' | 'farmers' | 'disability' | 'msme',
    string
  >;
  clearFiltersBtn: string;
  showingCountLabel: (shown: number, total: number) => string;
  noMatchingSchemes: string;
  schemeDetailsClausesTitle: string;
  schemeDetailsCheckEligibility: string;
  schemeDetailsCloseBtn: string;

  evaluatorTitle: string;
  evaluatorSubtitle: string;
  fields: Record<CriterionField, string>;
  fieldPlaceholders: Partial<Record<CriterionField, string>>;
  genderOptions: {
    unspecified: string;
    female: string;
    male: string;
    other: string;
  };
  booleanOptions: {
    unspecified: string;
    yes: string;
    no: string;
  };
  levelFilterLabel: string;
  levelFilterAll: string;
  checkEligibilityBtn: string;
  resetProfileBtn: string;
  summaryEligible: string;
  summaryNeedsInfo: string;
  summaryIneligible: string;
  verdictLabels: {
    eligible: string;
    needs_more_info: string;
    ineligible: string;
  };
  perYearSuffix: string;
  occupationOptions: {
    unspecified: string;
    student: string;
    farmer: string;
    artisan: string;
    entrepreneur: string;
    'daily wage worker': string;
    homemaker: string;
    unemployed: string;
    other: string;
    otherPlaceholder: string;
  };
  missingFieldsActionTitle: string;
  ineligibleMismatchesTitle: string;
  yoursLabel: string;
  requiredLabel: string;
  landPresetLabel: (acres: string) => string;
  clauseCitationsTitle: string;
  missingFieldsTitle: string;
  evaluatePromptHint: string;
  backToDivisionsBtn: string;
  eligibilityResultsHeading: string;
  eligibleGroupTitle: string;
  needsMoreInfoGroupTitle: string;
  notEligibleGroupTitle: string;
  showIneligibleBtn: (count: number) => string;
  hideIneligibleBtn: (count: number) => string;

  readerTitle: string;
  readerSubtitle: string;
  readerUploadLabel: string;
  readerUploadHint: string;
  readerUrlLabel: string;
  readerUrlPlaceholder: string;
  readerIngestPdfBtn: string;
  readerIngestUrlBtn: string;
  readerLoading: string;
  readerSuccessPrefix: string;

  referenceTitle: string;
  referenceSubtitle: string;
  referenceCols: {
    field: string;
    operators: string;
    activeRules: string;
    purpose: string;
  };
  fieldPurposes: Record<CriterionField, string>;
  operatorLabels: Record<CriterionOperator, string>;
  viewSqlBtn: string;
  hideSqlBtn: string;

  profilePrefsTitle: string;
  notifyEmailLabel: string;
  notifyEmailPlaceholder: string;
  notifyBrowserLabel: string;
  browserPermissionGranted: string;
  browserPermissionDenied: string;
  browserPermissionDefault: string;
  saveProfileBtn: string;
  savingProfileBtn: string;
  profileSavedMsg: (count: number, store: 'supabase' | 'fallback') => string;
  notificationsInboxTitle: string;
  noNotificationsYet: string;

  chatTitle: string;
  chatSubtitle: string;
  chatPlaceholder: string;
  chatSendBtn: string;
  chatThinking: string;
  chatCitationsLabel: string;
  chatExamplePrompts: string[];
  chatWelcome: string;

  adminLoginBtn: string;
  adminPortalBtn: string;
  adminPortalTitle: string;
  adminPortalSubtitle: string;
  adminReturnPublicBtn: string;
  adminLogoutBtn: string;
  adminSetupTitle: string;
  adminSetupSubtitle: string;
  adminLoginTitle: string;
  adminLoginSubtitle: string;
  adminPasscodeLabel: string;
  adminPasscodeConfirmLabel: string;
  adminSetupSubmitBtn: string;
  adminLoginSubmitBtn: string;
  adminSchemeTableTitle: string;
  adminSchemeTableSubtitle: string;
  adminSearchPlaceholder: string;
  adminEditBtn: string;
  adminDeleteBtn: string;
  adminConfirmDeleteBtn: string;
  adminCancelBtn: string;
  adminSaveChangesBtn: string;
  adminCriteriaReviewTitle: string;
  adminAddSchemeBtn: string;
  adminPublishTitle: string;
  adminPublishBtn: string;
  adminDispatchAlertsBtn: string;

  citizenAlertsBtn: string;
  citizenSignedInBadge: string;
  citizenAccountActiveShortLabel: string;
  citizenAccountActiveBadgeLabel: string;
  citizenAuthMethodGoogle: string;
  citizenAuthMethodOtp: string;
  citizenContinueGoogleBtn: string;
  citizenAuthOrDivider: string;
  citizenDrawerTitle: string;
  citizenDrawerSubtitle: string;
  citizenSignInTitle: string;
  citizenSignInSubtitle: string;
  citizenAuthEmailLabel: string;
  citizenSendOtpBtn: string;
  citizenOtpSentHint: string;
  citizenOtpCodeLabel: string;
  citizenVerifyOtpBtn: string;
  citizenUseAnotherEmailBtn: string;
  citizenSignOutBtn: string;
  citizenPrefEmailLabel: string;
  citizenPrefLangLabel: string;
  citizenPrefDomainsLabel: string;
  citizenPrefDomainsHint: string;
  citizenPrefLevelsLabel: string;
  citizenPrefEmailToggle: string;
  citizenPrefSaveBtn: string;
  citizenPrefSavedMsg: string;
  citizenPrefSavedToast: string;
  citizenSignedInWelcomeToast: (email: string) => string;
  citizenSignedInReturningToast: (email: string) => string;
  citizenPrefSaveErrorMsg: string;
  citizenPrefLoadErrorMsg: string;
  citizenAuthUnavailableMsg: string;
  citizenAlertHistoryTitle: string;
  citizenAlertHistoryEmpty: string;
  citizenAlertStatusLabels: Record<
    'sent' | 'logged_provider_unconfigured' | 'failed',
    string
  >;

  navSavedSchemes: string;
  saveSchemeBtn: string;
  savedSchemeBtn: string;
  savedSchemesTitle: string;
  savedSchemesSubtitle: string;
  savedSchemesEmptyTitle: string;
  savedSchemesEmptyDesc: string;
  browseDivisionsBtn: string;
  removeSavedBtn: string;
  clearAllSavedBtn: string;
  printChecklistBtn: string;
  printNowActionBtn: string;
  closePrintPreviewBtn: string;
  printViewTitle: string;
  printViewSubtitle: string;
  printGeneratedOn: string;
  printEligibilityStatusLabel: string;
  printEligibilityNotChecked: string;
  printCheckedDocsHeading: string;
  printRemainingDocsHeading: string;
  printNoneDocs: string;
  printCenterNoteTitle: string;
  printCenterNoteBody: string;
  overallDocsReadinessLabel: (ready: number, total: number) => string;

  criterionStatusLabels: Record<'passed' | 'failed' | 'missing', string>;
  presetsAriaSuffix: string;
  chatErrorFallback: string;
  citizenAuthEmailRequiredMsg: string;
  citizenOtpInvalidMsg: string;
  citizenSignOutErrorMsg: string;
  citizenPrefInvalidEmailMsg: string;
  citizenPrefEmailRequiredMsg: string;
  citizenPrefLevelRequiredMsg: string;
  citizenPrefLoadingMsg: string;
  adminPasscodeTooShortMsg: string;
  adminPasscodesMismatchMsg: string;
  adminPasscodeRequiredMsg: string;
  adminAuthFailedMsg: string;
  adminCheckingConfigMsg: string;
}

const EN_DICT: UiDictionary = {
  brandTitle: 'Vidhana Soudha',
  primaryNavAriaLabel: 'Primary sections',
  heroPhotoAlt: 'Vidhana Soudha — Karnataka State Legislature building in Bengaluru',
  heroPhotoCaption:
    "VIDHANA SOUDHA • BENGALURU • GOVERNMENT WORK IS GOD'S WORK",
  dismissNotificationLabel: 'Dismiss notification',
  dbFallbackFetchError:
    'Unable to fetch schemes from backend; showing Local Seed Fallback.',
  heroEyebrow: 'Government of Karnataka & Union Welfare Compendium',
  heroTitle: 'Vidhana Soudha — Karnataka & Central Scheme Finder',
  heroSubtitle:
    'Browse verified state and central welfare divisions, evaluate citizen eligibility deterministically against policy clauses, and explore required documents in English, ಕನ್ನಡ, or हिन्दी.',
  dbConnected: 'Supabase Live',
  dbFallback: 'Local Seed Fallback',
  dbLiveLabel: (count: number) =>
    `Supabase Live (${count} ${count === 1 ? 'scheme' : 'schemes'})`,
  dbFallbackLabel: (count: number) =>
    `Local Seed Fallback (${count} ${count === 1 ? 'scheme' : 'schemes'})`,
  languageLabel: 'Language',
  navDivisions: 'Scheme Divisions',
  navEligibility: 'Check Eligibility',
  navReader: 'Circular Reader',
  navAssistant: 'Scheme Assistant',
  navReference: 'Criteria Reference',

  divisionsTitle: 'Scheme Divisions',
  divisionsSubtitle:
    'Select a welfare division to inspect scheme summaries, required documents, official portals, and active eligibility rules.',
  allSchemesTab: 'All Schemes',
  divisionLabels: {
    Health: 'Health',
    Disability: 'Disability',
    'Women & Child Welfare': 'Women & Child Welfare',
    'Agriculture & Rural Development': 'Agriculture & Rural Development',
    'Education & Scholarships': 'Education & Scholarships',
    'MSME/Entrepreneurship': 'MSME / Entrepreneurship',
  },
  divisionDescriptions: {
    Health:
      'Cashless hospital care, cardiac emergency support, and health insurance coverage.',
    Disability:
      'Monthly maintenance pensions, assistive mobility aids, and specialized care for PwD.',
    'Women & Child Welfare':
      'Direct monthly financial assistance, maternity benefits, free transit, and enterprise credit.',
    'Agriculture & Rural Development':
      'Farmer income support, crop insurance, borewell irrigation, and cultivation inputs.',
    'Education & Scholarships':
      'Post-matric tuition reimbursements, hostel stipends, and farmer-family scholarships.',
    'MSME/Entrepreneurship':
      'Artisan toolkit grants, collateral-free business credit, and industrial subsidies.',
  },
  schemeCountBadge: (count: number) =>
    `${count} ${count === 1 ? 'Scheme' : 'Schemes'}`,
  divisionExpandCta: 'View Schemes',
  divisionCollapseCta: 'Hide Schemes',
  allDivisionsBackBtn: (count: number) => `← All Divisions (${count})`,
  switchDivisionLabel: 'Switch division:',
  levelLabels: {
    state: 'State',
    central: 'Central',
  },
  criteriaCountLabel: (count: number) =>
    `${count} ${count === 1 ? 'criterion' : 'criteria'}`,
  requiredDocsTitle: 'Required Documents',
  docsReadyProgressLabel: (ready: number, total: number) =>
    `${ready} of ${total} documents ready`,
  readyToApplyBadge: 'Ready to Apply',
  resetChecklistBtn: 'Reset Checklist',
  officialPortalCta: 'Official Portal',
  noSchemesInDivision: 'No schemes are currently listed under this division.',

  statsTotalSchemes: 'Total Verified Schemes',
  statsStateSchemes: 'Karnataka State Schemes',
  statsCentralSchemes: 'Central Schemes',
  statsDivisions: 'Welfare Divisions',

  recentSchemesTitle: 'Recently Published Schemes',
  recentSchemesSubtitle:
    'The three newest verified schemes in the registry with required documents and portal links.',
  viewDetailsDocsBtn: 'View Details & Documents',
  updatedLabel: 'Updated',

  catalogSearchPlaceholder: 'Search schemes by name, benefit, or keyword...',
  catalogLevelFilterLabel: 'Government Level',
  catalogLevelAll: 'All',
  catalogLevelState: 'Karnataka State',
  catalogLevelCentral: 'Central',
  catalogCitizenGroupLabel: 'Citizen Group',
  citizenGroupLabels: {
    all: 'All',
    health: 'Health',
    students: 'Students',
    women: 'Women',
    farmers: 'Farmers',
    disability: 'Disability',
    msme: 'MSME',
  },
  clearFiltersBtn: 'Clear filters',
  showingCountLabel: (shown: number, total: number) =>
    `Showing ${shown} of ${total} schemes`,
  noMatchingSchemes:
    'No schemes match your current search or filter selection.',
  schemeDetailsClausesTitle: 'Policy Eligibility Provisions',
  schemeDetailsCheckEligibility: 'Check My Eligibility',
  schemeDetailsCloseBtn: 'Close',

  evaluatorTitle: 'Eligibility Criteria & Citizen Evaluator',
  evaluatorSubtitle:
    'Enter citizen details below. Unspecified fields are never guessed—schemes requiring them are flagged under Needs More Info with exact missing fields.',
  fields: {
    state: 'State of Residence',
    age: 'Age (Years)',
    annual_income: 'Annual Household Income (INR)',
    gender: 'Gender',
    occupation: 'Occupation',
    land_acres: 'Agricultural Land (Acres)',
    is_student: 'Currently a Student?',
    has_disability: 'Person with Disability (PwD)?',
  },
  fieldPlaceholders: {
    state: 'e.g., Karnataka',
    age: 'e.g., 32',
    annual_income: 'e.g., 120000',
    occupation: 'e.g., farmer, student, entrepreneur',
    land_acres: 'e.g., 2.5',
  },
  genderOptions: {
    unspecified: 'Not specified',
    female: 'Female',
    male: 'Male',
    other: 'Other',
  },
  booleanOptions: {
    unspecified: 'Not specified',
    yes: 'Yes',
    no: 'No',
  },
  levelFilterLabel: 'Scheme Level',
  levelFilterAll: 'All Levels',
  checkEligibilityBtn: 'Check Eligibility',
  resetProfileBtn: 'Reset',
  summaryEligible: 'Eligible',
  summaryNeedsInfo: 'Needs More Info',
  summaryIneligible: 'Not Eligible',
  verdictLabels: {
    eligible: 'Eligible',
    needs_more_info: 'Needs More Info',
    ineligible: 'Not Eligible',
  },
  perYearSuffix: '/ year',
  occupationOptions: {
    unspecified: 'Not specified',
    student: 'Student',
    farmer: 'Farmer',
    artisan: 'Artisan / Traditional Craftsperson',
    entrepreneur: 'Entrepreneur / MSME',
    'daily wage worker': 'Daily Wage / Unorganized Worker',
    homemaker: 'Homemaker',
    unemployed: 'Unemployed',
    other: 'Other',
    otherPlaceholder: 'Enter occupation (e.g., weaver, fisherman)',
  },
  missingFieldsActionTitle: 'Missing fields (click to fill)',
  ineligibleMismatchesTitle: 'Exact rule mismatches',
  yoursLabel: 'yours',
  requiredLabel: 'required',
  landPresetLabel: (acres: string) =>
    acres === '1' ? '1 Acre' : `${acres} Acres`,
  clauseCitationsTitle: 'Clause Citations',
  missingFieldsTitle: 'Missing Fields Required',
  evaluatePromptHint:
    'Fill in the citizen profile above and click "Check Eligibility" to evaluate schemes.',
  backToDivisionsBtn: '← Back to Main Page',
  eligibilityResultsHeading: 'Evaluation Results',
  eligibleGroupTitle: 'Eligible Schemes (Verified Matches)',
  needsMoreInfoGroupTitle: 'Needs More Info',
  notEligibleGroupTitle: 'Not Eligible',
  showIneligibleBtn: (count: number) =>
    `Show Not Eligible Schemes (${count})`,
  hideIneligibleBtn: (count: number) =>
    `Hide Not Eligible Schemes (${count})`,

  readerTitle: 'Automatic Government Circular Reader',
  readerSubtitle:
    'Upload a government scheme PDF circular or paste an official circular webpage / PDF URL. Structured rules and translations are extracted automatically and added to the live catalog.',
  readerUploadLabel: 'Upload Scheme PDF Circular',
  readerUploadHint: 'PDF up to 10 MB',
  readerUrlLabel: 'Official Circular Webpage or PDF URL',
  readerUrlPlaceholder: 'https://karnataka.gov.in/.../scheme-circular.pdf',
  readerIngestPdfBtn: 'Extract & Save PDF',
  readerIngestUrlBtn: 'Fetch & Save URL',
  readerLoading: 'Reading circular and extracting structured rules…',
  readerSuccessPrefix: 'Ingested and added to live catalog:',

  referenceTitle: 'Available Criteria Reference',
  referenceSubtitle:
    'Supported profile attributes, comparison operators, and live policy rules currently active across loaded schemes.',
  referenceCols: {
    field: 'Criterion Field',
    operators: 'Supported Operators',
    activeRules: 'Active Rules in Loaded Schemes',
    purpose: 'Evaluation Purpose',
  },
  fieldPurposes: {
    state: 'Verifies state domicile or all-India applicability.',
    age: 'Checks minimum or maximum applicant age thresholds.',
    annual_income: 'Enforces BPL, non-taxpayer, or annual family income ceilings in INR.',
    gender: 'Targets women-led household or gender-specific welfare schemes.',
    occupation: 'Matches farmers, artisans, entrepreneurs, or specific livelihoods.',
    land_acres: 'Validates cultivable landholding size for agricultural subsidies.',
    is_student: 'Confirms post-matric enrollment or distinguishes non-student promoters.',
    has_disability: 'Identifies certified Persons with Disabilities (PwD / UDID) eligibility.',
  },
  operatorLabels: {
    eq: 'eq (=)',
    ne: 'ne (≠)',
    in: 'in (list)',
    gt: 'gt (>)',
    gte: 'gte (≥)',
    lt: 'lt (<)',
    lte: 'lte (≤)',
  },
  viewSqlBtn: 'View Supabase SQL Schema',
  hideSqlBtn: 'Hide Supabase SQL Schema',

  profilePrefsTitle: 'Save Profile & New Scheme Alerts',
  notifyEmailLabel: 'Email notifications for new matching schemes',
  notifyEmailPlaceholder: 'citizen@example.com',
  notifyBrowserLabel: 'Browser notifications for new matching schemes',
  browserPermissionGranted: 'Browser permission granted',
  browserPermissionDenied: 'Browser notifications blocked in settings',
  browserPermissionDefault: 'Will prompt for browser permission',
  saveProfileBtn: 'Save Profile & Alert Preferences',
  savingProfileBtn: 'Saving…',
  profileSavedMsg: (count: number, store: 'supabase' | 'fallback') =>
    `Profile saved to ${store === 'supabase' ? 'Supabase' : 'session storage'}. Currently matches ${count} scheme(s).`,
  notificationsInboxTitle: 'Matched New Scheme Alerts',
  noNotificationsYet: 'No new circular alerts yet. Alerts appear here when newly ingested schemes match your saved profile.',

  chatTitle: 'Scheme Assistant (Database-Grounded RAG)',
  chatSubtitle:
    'Ask questions about required documents, eligibility clauses, or benefits. Answers are retrieved directly from public.schemes.',
  chatPlaceholder: 'e.g., What documents do I need for a farmer loan or input support?',
  chatSendBtn: 'Ask Assistant',
  chatThinking: 'Searching scheme records and drafting answer…',
  chatCitationsLabel: 'Mapped Database Schemes',
  chatExamplePrompts: [
    'What documents do I need for a farmer loan or input support?',
    'Who is eligible for the Gruha Lakshmi monthly assistance?',
    'Which schemes cover persons with disabilities in Karnataka?',
  ],
  chatWelcome:
    'Ask any question about Karnataka State or Central schemes in our database, such as required documents, income ceilings, or portal links.',

  adminLoginBtn: 'Admin Login',
  adminPortalBtn: 'Admin Portal',
  adminPortalTitle: 'Admin Portal — Circular Ingestion & Scheme Registry',
  adminPortalSubtitle:
    'Ingest official government circulars into public.schemes, review extracted criteria and translations, and update or remove scheme records.',
  adminReturnPublicBtn: 'Public View',
  adminLogoutBtn: 'Logout / Return to Public Site',
  adminSetupTitle: 'First-Run Admin Setup',
  adminSetupSubtitle:
    'No ADMIN_PASSWORD secret is configured yet. Choose an initial admin passcode (8+ characters) to secure the Admin Portal. Setting ADMIN_PASSWORD in environment secrets overrides this passcode.',
  adminLoginTitle: 'Admin Portal Sign-In',
  adminLoginSubtitle:
    'Enter the server admin passcode to access circular ingestion and scheme registry management.',
  adminPasscodeLabel: 'Admin Passcode',
  adminPasscodeConfirmLabel: 'Confirm Admin Passcode',
  adminSetupSubmitBtn: 'Claim Admin Passcode & Enter Portal',
  adminLoginSubmitBtn: 'Sign In to Admin Portal',
  adminSchemeTableTitle: 'Scheme Registry Management',
  adminSchemeTableSubtitle:
    'Review extracted eligibility clauses, edit scheme details or criteria, and delete outdated records in public.schemes.',
  adminSearchPlaceholder: 'Search schemes by name, division, or ID…',
  adminEditBtn: 'Edit',
  adminDeleteBtn: 'Delete',
  adminConfirmDeleteBtn: 'Confirm Delete',
  adminCancelBtn: 'Cancel',
  adminSaveChangesBtn: 'Save Changes',
  adminCriteriaReviewTitle: 'Extracted Criteria Clauses',
  adminAddSchemeBtn: 'Publish New Scheme',
  adminPublishTitle: 'Publish New Scheme & Dispatch Alerts',
  adminPublishBtn: 'Publish Scheme & Dispatch',
  adminDispatchAlertsBtn: 'Dispatch Alerts',

  citizenAlertsBtn: 'Citizen Alerts / Login',
  citizenSignedInBadge: 'Signed In',
  citizenAccountActiveShortLabel: 'Active',
  citizenAccountActiveBadgeLabel: 'Signed in · Active Session',
  citizenAuthMethodGoogle: 'Google Account',
  citizenAuthMethodOtp: 'Email OTP',
  citizenContinueGoogleBtn: 'Continue with Google',
  citizenAuthOrDivider: 'or sign in with email OTP',
  citizenDrawerTitle: 'Citizen Scheme Alerts & Preferences',
  citizenDrawerSubtitle:
    'Sign in with your email to choose welfare divisions, levels, and email notifications for newly published schemes.',
  citizenSignInTitle: 'Citizen Sign-In',
  citizenSignInSubtitle:
    'Enter your email address to receive a one-time verification code (OTP).',
  citizenAuthEmailLabel: 'Email Address',
  citizenSendOtpBtn: 'Send Verification Code (OTP)',
  citizenOtpSentHint:
    'Enter the 6 to 8 digit verification code sent to your email:',
  citizenOtpCodeLabel: 'Verification Code (6–8 digits)',
  citizenVerifyOtpBtn: 'Verify Code & Sign In',
  citizenUseAnotherEmailBtn: 'Use a different email',
  citizenSignOutBtn: 'Sign Out',
  citizenPrefEmailLabel: 'Alert Email',
  citizenPrefLangLabel: 'Preferred Notification Language',
  citizenPrefDomainsLabel: 'Preferred Scheme Divisions',
  citizenPrefDomainsHint:
    'Select specific divisions or leave all unchecked to receive alerts for every division.',
  citizenPrefLevelsLabel: 'Government Levels',
  citizenPrefEmailToggle: 'Email Notifications',
  citizenPrefSaveBtn: 'Save Alert Preferences',
  citizenPrefSavedMsg: 'Your alert preferences have been saved.',
  citizenPrefSavedToast: 'Alert preferences saved',
  citizenSignedInWelcomeToast: (email: string) =>
    `Signed in! A registration confirmation email has been sent to ${email}.`,
  citizenSignedInReturningToast: (email: string) => `Signed in as ${email}.`,
  citizenPrefSaveErrorMsg:
    'Unable to save your alert preferences right now. Please try again shortly.',
  citizenPrefLoadErrorMsg:
    'Unable to load your saved alert preferences right now. Please try again shortly.',
  citizenAuthUnavailableMsg:
    'Citizen sign-in is temporarily unavailable. Please try again shortly.',
  citizenAlertHistoryTitle: 'Dispatched Alert Log',
  citizenAlertHistoryEmpty:
    'No scheme notifications have been dispatched to your account yet.',
  citizenAlertStatusLabels: {
    sent: 'Email alert sent',
    logged_provider_unconfigured: 'Alert recorded (email delivery pending setup)',
    failed: 'Unable to deliver this alert',
  },

  navSavedSchemes: 'Saved Schemes',
  saveSchemeBtn: 'Save Scheme',
  savedSchemeBtn: 'Saved',
  savedSchemesTitle: 'Saved Schemes & Document Readiness',
  savedSchemesSubtitle:
    'Review your bookmarked welfare schemes, track required documents across applications, and print a clean readiness checklist.',
  savedSchemesEmptyTitle: 'No schemes saved yet',
  savedSchemesEmptyDesc:
    'Save any scheme from the catalog, division views, or Eligibility Evaluator to compare required documents and prepare a printable checklist.',
  browseDivisionsBtn: 'Browse Scheme Divisions',
  removeSavedBtn: 'Remove',
  clearAllSavedBtn: 'Clear All',
  printChecklistBtn: 'Print / Save Checklist',
  printNowActionBtn: 'Print / Save PDF',
  closePrintPreviewBtn: 'Back to Checklist',
  printViewTitle: 'Document Readiness & Application Checklist',
  printViewSubtitle: 'Vidhana Soudha — Karnataka & Central Welfare Scheme Summary',
  printGeneratedOn: 'Prepared on',
  printEligibilityStatusLabel: 'Eligibility Status',
  printEligibilityNotChecked: 'Not yet evaluated (use Check Eligibility)',
  printCheckedDocsHeading: 'Checked Documents (Ready)',
  printRemainingDocsHeading: 'Remaining Documents to Collect',
  printNoneDocs: 'None',
  printCenterNoteTitle: 'Official Portal & Application Center Note',
  printCenterNoteBody:
    'Apply online via the official portal listed above or visit your nearest Grama One, Karnataka One, Bangalore One, or Seva Sindhu Citizen Service Center with original documents and an Aadhaar-linked bank passbook.',
  overallDocsReadinessLabel: (ready: number, total: number) =>
    `${ready} of ${total} documents checked across saved schemes`,

  criterionStatusLabels: {
    passed: 'Passed',
    failed: 'Failed',
    missing: 'Missing',
  },
  presetsAriaSuffix: 'presets',
  chatErrorFallback: 'Unable to answer question right now.',
  citizenAuthEmailRequiredMsg: 'Please enter your email address.',
  citizenOtpInvalidMsg:
    'Please enter the 6 to 8 digit verification code from your email.',
  citizenSignOutErrorMsg: 'Unable to sign out right now. Please try again.',
  citizenPrefInvalidEmailMsg: 'Please enter a valid email address.',
  citizenPrefEmailRequiredMsg:
    'An email address is required when Email Alerts are enabled.',
  citizenPrefLevelRequiredMsg:
    'Select at least one scheme level (State or Central) to receive alerts.',
  citizenPrefLoadingMsg: 'Loading preferences…',
  adminPasscodeTooShortMsg: 'Admin passcode must be at least 8 characters.',
  adminPasscodesMismatchMsg: 'Passcodes do not match.',
  adminPasscodeRequiredMsg: 'Please enter the admin passcode.',
  adminAuthFailedMsg: 'Authentication failed.',
  adminCheckingConfigMsg: 'Checking admin configuration…',
};

const KN_DICT: UiDictionary = {
  brandTitle: 'ವಿಧಾನ ಸೌಧ',
  primaryNavAriaLabel: 'ಪ್ರಮುಖ ವಿಭಾಗಗಳು',
  heroPhotoAlt: 'ವಿಧಾನ ಸೌಧ — ಬೆಂಗಳೂರಿನಲ್ಲಿರುವ ಕರ್ನಾಟಕ ರಾಜ್ಯ ಶಾಸಕಾಂಗ ಭವನ',
  heroPhotoCaption: 'ವಿಧಾನ ಸೌಧ • ಬೆಂಗಳೂರು • ಸರ್ಕಾರದ ಕೆಲಸ ದೇವರ ಕೆಲಸ',
  dismissNotificationLabel: 'ಅಧಿಸೂಚನೆಯನ್ನು ಮುಚ್ಚಿ',
  dbFallbackFetchError:
    'ಸರ್ವರ್‌ನಿಂದ ಲೈವ್ ಯೋಜನೆಗಳನ್ನು ತರಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ; ಸ್ಥಳೀಯ ಸೀಡ್ ಪಟ್ಟಿಯನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.',
  heroEyebrow: 'ಕರ್ನಾಟಕ ಸರ್ಕಾರ ಮತ್ತು ಕೇಂದ್ರ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳ ಸಂಗ್ರಹ',
  heroTitle: 'ವಿಧಾನ ಸೌಧ — ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಯೋಜನೆಗಳ ಹುಡುಕಾಟ',
  heroSubtitle:
    'ರಾಜ್ಯ ಮತ್ತು ಕೇಂದ್ರ ಕಲ್ಯಾಣ ವಿಭಾಗಗಳನ್ನು ವೀಕ್ಷಿಸಿ, ನಿಯಮಗಳ ಆಧಾರದ ಮೇಲೆ ಅರ್ಹತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಗತ್ಯ ದಾಖಲೆಗಳನ್ನು ಕನ್ನಡ, English ಅಥವಾ हिन्दी ಯಲ್ಲಿ ನೋಡಿ.',
  dbConnected: 'Supabase ಲೈವ್',
  dbFallback: 'ಸ್ಥಳೀಯ ಸೀಡ್ ಫಾಲ್‌ಬ್ಯಾಕ್',
  dbLiveLabel: (count: number) => `Supabase ಲೈವ್ (${count} ಯೋಜನೆಗಳು)`,
  dbFallbackLabel: (count: number) => `ಸ್ಥಳೀಯ ಸೀಡ್ ಫಾಲ್‌ಬ್ಯಾಕ್ (${count} ಯೋಜನೆಗಳು)`,
  languageLabel: 'ಭಾಷೆ',
  navDivisions: 'ಯೋಜನಾ ವಿಭಾಗಗಳು',
  navEligibility: 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ',
  navReader: 'ಸುತ್ತೋಲೆ ಓದುಗ',
  navAssistant: 'ಯೋಜನಾ ಸಹಾಯಕ',
  navReference: 'ಮಾನದಂಡ ಉಲ್ಲೇಖ',

  divisionsTitle: 'ಯೋಜನಾ ವಿಭಾಗಗಳು',
  divisionsSubtitle:
    'ಯೋಜನೆಗಳ ಸಾರಾಂಶ, ಅಗತ್ಯ ದಾಖಲೆಗಳು, ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಮತ್ತು ಅರ್ಹತಾ ನಿಯಮಗಳನ್ನು ನೋಡಲು ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
  allSchemesTab: 'ಎಲ್ಲಾ ಯೋಜನೆಗಳು',
  divisionLabels: {
    Health: 'ಆರೋಗ್ಯ',
    Disability: 'ವಿಕಲಚೇತನರ ಕಲ್ಯಾಣ',
    'Women & Child Welfare': 'ಮಹಿಳಾ ಮತ್ತು ಮಕ್ಕಳ ಕಲ್ಯಾಣ',
    'Agriculture & Rural Development': 'ಕೃಷಿ ಮತ್ತು ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ',
    'Education & Scholarships': 'ಶಿಕ್ಷಣ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿವೇತನ',
    'MSME/Entrepreneurship': 'ಎಂಎಸ್‌ಎಂಇ / ಉದ್ಯಮಶೀಲತೆ',
  },
  divisionDescriptions: {
    Health:
      'ನಗದು ರಹಿತ ಆಸ್ಪತ್ರೆ ಚಿಕಿತ್ಸೆ, ತುರ್ತು ಹೃದಯ ಆರೈಕೆ ಮತ್ತು ಆರೋಗ್ಯ ವಿಮಾ ಸೌಲಭ್ಯಗಳು.',
    Disability:
      'ವಿಕಲಚೇತನರಿಗೆ ಮಾಸಿಕ ಪಿಂಚಣಿ, ಸಹಾಯಕ ಸಾಧನಗಳು ಮತ್ತು ವಿಶೇಷ ಆರೋಗ್ಯ ರಕ್ಷಣೆ.',
    'Women & Child Welfare':
      'ಮಹಿಳಾ ಯಜಮಾನಿಯರಿಗೆ ಮಾಸಿಕ ನೆರವು, ಮಾತೃ ವಂದನಾ, ಉಚಿತ ಬಸ್ ಪ್ರಯಾಣ ಮತ್ತು ಉದ್ಯಮ ಸಾಲ.',
    'Agriculture & Rural Development':
      'ರೈತ ಆದಾಯ ನೆರವು, ಬೆಳೆ ವಿಮೆ, ನೀರಾವರಿ ಸೌಲಭ್ಯ ಮತ್ತು ಕೃಷಿ ಪರಿಕರ ಸಹಾಯಧನ.',
    'Education & Scholarships':
      'ಮೆಟ್ರಿಕ್ ನಂತರದ ಶುಲ್ಕ ಮರುಪಾವತಿ, ವಿದ್ಯಾಸಿರಿ ಭತ್ಯೆ ಮತ್ತು ರೈತ ಮಕ್ಕಳ ವಿದ್ಯಾರ್ಥಿವೇತನ.',
    'MSME/Entrepreneurship':
      'ಕುಶಲಕರ್ಮಿಗಳಿಗೆ ಕಿಟ್ ನೆರವು, ಮುದ್ರಾ ವ್ಯಾಪಾರ ಸಾಲ ಮತ್ತು ಕೈಗಾರಿಕಾ ಸಬ್ಸಿಡಿ.',
  },
  schemeCountBadge: (count: number) => `${count} ಯೋಜನೆಗಳು`,
  divisionExpandCta: 'ಯೋಜನೆಗಳನ್ನು ನೋಡಿ',
  divisionCollapseCta: 'ಮರೆಮಾಡಿ',
  allDivisionsBackBtn: (count: number) => `← ಎಲ್ಲಾ ವಿಭಾಗಗಳು (${count})`,
  switchDivisionLabel: 'ವಿಭಾಗ ಬದಲಿಸಿ:',
  levelLabels: {
    state: 'ರಾಜ್ಯ',
    central: 'ಕೇಂದ್ರ',
  },
  criteriaCountLabel: (count: number) => `${count} ನಿಯಮಗಳು`,
  requiredDocsTitle: 'ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು',
  docsReadyProgressLabel: (ready: number, total: number) =>
    `${total} ರಿಂದ ${ready} ದಾಖಲೆಗಳು ಸಿದ್ಧ`,
  readyToApplyBadge: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಲು ಸಿದ್ಧ',
  resetChecklistBtn: 'ಪಟ್ಟಿಯನ್ನು ಮರುಹೊಂದಿಸಿ',
  officialPortalCta: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್',
  noSchemesInDivision: 'ಈ ವಿಭಾಗದಲ್ಲಿ ಸದ್ಯಕ್ಕೆ ಯಾವುದೇ ಯೋಜನೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',

  statsTotalSchemes: 'ಒಟ್ಟು ಪರಿಶೀಲಿಸಿದ ಯೋಜನೆಗಳು',
  statsStateSchemes: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ ಯೋಜನೆಗಳು',
  statsCentralSchemes: 'ಕೇಂದ್ರ ಯೋಜನೆಗಳು',
  statsDivisions: 'ಕಲ್ಯಾಣ ವಿಭಾಗಗಳು',

  recentSchemesTitle: 'ಇತ್ತೀಚೆಗೆ ಪ್ರಕಟವಾದ ಯೋಜನೆಗಳು',
  recentSchemesSubtitle:
    'ಅಗತ್ಯ ದಾಖಲೆಗಳು ಮತ್ತು ಅಧಿಕೃತ ಲಿಂಕ್‌ಗಳೊಂದಿಗೆ ನೋಂದಣಿಯಲ್ಲಿನ 3 ಹೊಸ ಯೋಜನೆಗಳು.',
  viewDetailsDocsBtn: 'ವಿವರಗಳು ಮತ್ತು ದಾಖಲೆಗಳನ್ನು ನೋಡಿ',
  updatedLabel: 'ನವೀಕರಿಸಲಾಗಿದೆ',

  catalogSearchPlaceholder: 'ಹೆಸರು, ಪ್ರಯೋಜನ ಅಥವಾ ಕೀವರ್ಡ್ ಮೂಲಕ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ...',
  catalogLevelFilterLabel: 'ಸರ್ಕಾರದ ಮಟ್ಟ',
  catalogLevelAll: 'ಎಲ್ಲಾ',
  catalogLevelState: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ',
  catalogLevelCentral: 'ಕೇಂದ್ರ',
  catalogCitizenGroupLabel: 'ನಾಗರಿಕ ಗುಂಪು',
  citizenGroupLabels: {
    all: 'ಎಲ್ಲಾ',
    health: 'ಆರೋಗ್ಯ',
    students: 'ವಿದ್ಯಾರ್ಥಿಗಳು',
    women: 'ಮಹಿಳೆಯರು',
    farmers: 'ರೈತರು',
    disability: 'ವಿಕಲಚೇತನರು',
    msme: 'ಎಂಎಸ್‌ಎಂಇ',
  },
  clearFiltersBtn: 'ಫಿಲ್ಟರ್ ತೆರವುಗೊಳಿಸಿ',
  showingCountLabel: (shown: number, total: number) =>
    `${total} ಯೋಜನೆಗಳಲ್ಲಿ ${shown} ತೋರಿಸಲಾಗುತ್ತಿದೆ`,
  noMatchingSchemes:
    'ನಿಮ್ಮ ಹುಡುಕಾಟ ಅಥವಾ ಫಿಲ್ಟರ್ ಆಯ್ಕೆಗೆ ಯಾವುದೇ ಯೋಜನೆಗಳು ಹೊಂದಾಣಿಕೆಯಾಗಲಿಲ್ಲ.',
  schemeDetailsClausesTitle: 'ನೀತಿ ಅರ್ಹತಾ ನಿಯಮಗಳು',
  schemeDetailsCheckEligibility: 'ನನ್ನ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ',
  schemeDetailsCloseBtn: 'ಮುಚ್ಚಿ',

  evaluatorTitle: 'ಅರ್ಹತಾ ಮಾನದಂಡ ಮತ್ತು ನಾಗರಿಕ ಮೌಲ್ಯಮಾಪಕ',
  evaluatorSubtitle:
    'ನಾಗರಿಕರ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ. ಖಾಲಿ ಬಿಟ್ಟ ವಿವರಗಳನ್ನು ಊಹಿಸಲಾಗುವುದಿಲ್ಲ—ಅಗತ್ಯವಿರುವ ಮಾಹಿತಿ ಇಲ್ಲದಿದ್ದರೆ ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯವಿದೆ ಎಂದು ತೋರಿಸಲಾಗುತ್ತದೆ.',
  fields: {
    state: 'ನಿವಾಸ ರಾಜ್ಯ',
    age: 'ವಯಸ್ಸು (ವರ್ಷಗಳು)',
    annual_income: 'ವಾರ್ಷಿಕ ಕುಟುಂಬದ ಆದಾಯ (INR)',
    gender: 'ಲಿಂಗ',
    occupation: 'ವೃತ್ತಿ',
    land_acres: 'ಕೃಷಿ ಭೂಮಿ (ಎಕರೆ)',
    is_student: 'ಪ್ರಸ್ತುತ ವಿದ್ಯಾರ್ಥಿಯೇ?',
    has_disability: 'ವಿಕಲಚೇತನರೇ (PwD)?',
  },
  fieldPlaceholders: {
    state: 'ಉದಾ: Karnataka',
    age: 'ಉದಾ: 32',
    annual_income: 'ಉದಾ: 120000',
    occupation: 'ಉದಾ: farmer, student, entrepreneur',
    land_acres: 'ಉದಾ: 2.5',
  },
  genderOptions: {
    unspecified: 'ನಿರ್ದಿಷ್ಟಪಡಿಸಿಲ್ಲ',
    female: 'ಮಹಿಳೆ',
    male: 'ಪುರುಷ',
    other: 'ಇತರೆ',
  },
  booleanOptions: {
    unspecified: 'ನಿರ್ದಿಷ್ಟಪಡಿಸಿಲ್ಲ',
    yes: 'ಹೌದು',
    no: 'ಇಲ್ಲ',
  },
  levelFilterLabel: 'ಯೋಜನೆಯ ಮಟ್ಟ',
  levelFilterAll: 'ಎಲ್ಲಾ ಮಟ್ಟಗಳು',
  checkEligibilityBtn: 'ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ',
  resetProfileBtn: 'ಮರುಹೊಂದಿಸಿ',
  summaryEligible: 'ಅರ್ಹರು',
  summaryNeedsInfo: 'ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯ',
  summaryIneligible: 'ಅರ್ಹರಲ್ಲ',
  verdictLabels: {
    eligible: 'ಅರ್ಹರು',
    needs_more_info: 'ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯ',
    ineligible: 'ಅರ್ಹರಲ್ಲ',
  },
  perYearSuffix: '/ ವರ್ಷ',
  occupationOptions: {
    unspecified: 'ನಿರ್ದಿಷ್ಟಪಡಿಸಿಲ್ಲ',
    student: 'ವಿದ್ಯಾರ್ಥಿ',
    farmer: 'ರೈತ',
    artisan: 'ಕುಶಲಕರ್ಮಿ / ಸಾಂಪ್ರದಾಯಿಕ ಕಲಾವಿದ',
    entrepreneur: 'ಉದ್ಯಮಿ / ಎಂಎಸ್‌ಎಂಇ',
    'daily wage worker': 'ದಿನಗೂಲಿ / ಅಸಂಘಟಿತ ಕಾರ್ಮಿಕ',
    homemaker: 'ಗೃಹಿಣಿ',
    unemployed: 'ನಿರುದ್ಯೋಗಿ',
    other: 'ಇತರೆ',
    otherPlaceholder: 'ವೃತ್ತಿಯನ್ನು ನಮೂದಿಸಿ (ಉದಾ: ನೇಕಾರ, ಮೀನುಗಾರ)',
  },
  missingFieldsActionTitle: 'ಭರ್ತಿ ಮಾಡಬೇಕಾದ ವಿವರಗಳು (ಕ್ಲಿಕ್ ಮಾಡಿ)',
  ineligibleMismatchesTitle: 'ಹೊಂದಾಣಿಕೆಯಾಗದ ನಿಯಮಗಳು',
  yoursLabel: 'ನಿಮ್ಮದು',
  requiredLabel: 'ಅಗತ್ಯ',
  landPresetLabel: (acres: string) => `${acres} ಎಕರೆ`,
  clauseCitationsTitle: 'ನಿಯಮದ ಉಲ್ಲೇಖಗಳು',
  missingFieldsTitle: 'ಅಗತ್ಯವಿರುವ ಖಾಲಿ ವಿವರಗಳು',
  evaluatePromptHint:
    'ಮೇಲಿನ ನಾಗರಿಕರ ವಿವರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ "ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ" ಕ್ಲಿಕ್ ಮಾಡಿ.',
  backToDivisionsBtn: '← ಮುಖ್ಯ ಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ',
  eligibilityResultsHeading: 'ಮೌಲ್ಯಮಾಪನ ಫಲಿತಾಂಶಗಳು',
  eligibleGroupTitle: 'ಅರ್ಹ ಯೋಜನೆಗಳು (ದೃಢೀಕೃತ ಹೊಂದಾಣಿಕೆ)',
  needsMoreInfoGroupTitle: 'ಹೆಚ್ಚಿನ ಮಾಹಿತಿ ಅಗತ್ಯ',
  notEligibleGroupTitle: 'ಅರ್ಹರಲ್ಲದ ಯೋಜನೆಗಳು',
  showIneligibleBtn: (count: number) =>
    `ಅರ್ಹರಲ್ಲದ ಯೋಜನೆಗಳನ್ನು ತೋರಿಸಿ (${count})`,
  hideIneligibleBtn: (count: number) =>
    `ಅರ್ಹರಲ್ಲದ ಯೋಜನೆಗಳನ್ನು ಮರೆಮಾಡಿ (${count})`,

  readerTitle: 'ಸ್ವಯಂಚಾಲಿತ ಸರ್ಕಾರಿ ಸುತ್ತೋಲೆ ಓದುಗ',
  readerSubtitle:
    'ಸರ್ಕಾರಿ ಯೋಜನೆಯ PDF ಸುತ್ತೋಲೆಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಅಧಿಕೃತ ವೆಬ್‌ಪುಟ / PDF URL ನೀಡಿ. ನಿಯಮಗಳು ಮತ್ತು ಭಾಷಾಂತರಗಳು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸೇರುತ್ತವೆ.',
  readerUploadLabel: 'ಯೋಜನೆ PDF ಸುತ್ತೋಲೆ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
  readerUploadHint: '10 MB ವರೆಗಿನ PDF',
  readerUrlLabel: 'ಅಧಿಕೃತ ಸುತ್ತೋಲೆ ವೆಬ್‌ಪುಟ ಅಥವಾ PDF URL',
  readerUrlPlaceholder: 'https://karnataka.gov.in/.../scheme-circular.pdf',
  readerIngestPdfBtn: 'PDF ಓದಿ ಮತ್ತು ಉಳಿಸಿ',
  readerIngestUrlBtn: 'URL ತಂದು ಉಳಿಸಿ',
  readerLoading: 'ಸುತ್ತೋಲೆಯನ್ನು ಓದಿ ನಿಯಮಗಳನ್ನು ಹೊರತೆಗೆಯಲಾಗುತ್ತಿದೆ…',
  readerSuccessPrefix: 'ಪಟ್ಟಿಗೆ ಸೇರಿಸಲಾದ ಹೊಸ ಯೋಜನೆ:',

  referenceTitle: 'ಲಭ್ಯವಿರುವ ಮಾನದಂಡಗಳ ಉಲ್ಲೇಖ',
  referenceSubtitle:
    'ಲೋಡ್ ಆಗಿರುವ ಯೋಜನೆಗಳಲ್ಲಿ ಸಕ್ರಿಯವಾಗಿರುವ ಬೆಂಬಲಿತ ಮಾನದಂಡಗಳು, ಆಪರೇಟರ್‌ಗಳು ಮತ್ತು ಉದ್ದೇಶಗಳು.',
  referenceCols: {
    field: 'ಮಾನದಂಡ ಕ್ಷೇತ್ರ',
    operators: 'ಬೆಂಬಲಿತ ಆಪರೇಟರ್‌ಗಳು',
    activeRules: 'ಸಕ್ರಿಯ ನಿಯಮಗಳು',
    purpose: 'ಮೌಲ್ಯಮಾಪನ ಉದ್ದೇಶ',
  },
  fieldPurposes: {
    state: 'ರಾಜ್ಯ ನಿವಾಸ ಅಥವಾ ಅಖಿಲ ಭಾರತ ಅನ್ವಯಿಕತೆಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ.',
    age: 'ಕನಿಷ್ಠ ಅಥವಾ ಗರಿಷ್ಠ ವಯೋಮಿತಿಯನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ.',
    annual_income: 'ವಾರ್ಷಿಕ ಕುಟುಂಬದ ಆದಾಯ ಮಿತಿಯನ್ನು (INR) ಪರಿಶೀಲಿಸುತ್ತದೆ.',
    gender: 'ಮಹಿಳಾ ಪ್ರಧಾನ ಅಥವಾ ಲಿಂಗ-ನಿರ್ದಿಷ್ಟ ಯೋಜನೆಗಳನ್ನು ಗುರುತಿಸುತ್ತದೆ.',
    occupation: 'ರೈತರು, ಕುಶಲಕರ್ಮಿಗಳು ಅಥವಾ ಉದ್ಯಮಿಗಳ ವೃತ್ತಿಯನ್ನು ಹೊಂದಿಸುತ್ತದೆ.',
    land_acres: 'ಕೃಷಿ ಸಹಾಯಧನಕ್ಕಾಗಿ ಭೂ ಹಿಡುವಳಿ ವಿಸ್ತೀರ್ಣವನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ.',
    is_student: 'ವಿದ್ಯಾರ್ಥಿ ದಾಖಲಾತಿ ಅಥವಾ ಉದ್ಯಮಿ ಸ್ಥಿತಿಯನ್ನು ದೃಢಪಡಿಸುತ್ತದೆ.',
    has_disability: 'ಪ್ರಮಾಣಿತ ವಿಕಲಚೇತನ (PwD / UDID) ಅರ್ಹತೆಯನ್ನು ಗುರುತಿಸುತ್ತದೆ.',
  },
  operatorLabels: {
    eq: 'eq (=)',
    ne: 'ne (≠)',
    in: 'in (ಪಟ್ಟಿ)',
    gt: 'gt (>)',
    gte: 'gte (≥)',
    lt: 'lt (<)',
    lte: 'lte (≤)',
  },
  viewSqlBtn: 'Supabase SQL ಸ್ಕೀಮಾ ನೋಡಿ',
  hideSqlBtn: 'Supabase SQL ಸ್ಕೀಮಾ ಮರೆಮಾಡಿ',

  profilePrefsTitle: 'ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ ಮತ್ತು ಹೊಸ ಯೋಜನೆ ಎಚ್ಚರಿಕೆಗಳು',
  notifyEmailLabel: 'ಹೊಸ ಹೊಂದಾಣಿಕೆಯ ಯೋಜನೆಗಳಿಗೆ ಇಮೇಲ್ ಎಚ್ಚರಿಕೆ',
  notifyEmailPlaceholder: 'citizen@example.com',
  notifyBrowserLabel: 'ಹೊಸ ಹೊಂದಾಣಿಕೆಯ ಯೋಜನೆಗಳಿಗೆ ಬ್ರೌಸರ್ ಅಧಿಸೂಚನೆ',
  browserPermissionGranted: 'ಬ್ರೌಸರ್ ಅನುಮತಿ ನೀಡಲಾಗಿದೆ',
  browserPermissionDenied: 'ಬ್ರೌಸರ್ ಅಧಿಸೂಚನೆಗಳನ್ನು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ',
  browserPermissionDefault: 'ಬ್ರೌಸರ್ ಅನುಮತಿ ಕೇಳಲಾಗುವುದು',
  saveProfileBtn: 'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಎಚ್ಚರಿಕೆಗಳನ್ನು ಉಳಿಸಿ',
  savingProfileBtn: 'ಉಳಿಸಲಾಗುತ್ತಿದೆ…',
  profileSavedMsg: (count: number, store: 'supabase' | 'fallback') =>
    `ಪ್ರೊಫೈಲ್ ${store === 'supabase' ? 'Supabase' : 'ಸೆಷನ್ ಸಂಗ್ರಹಣೆ'} ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಪ್ರಸ್ತುತ ${count} ಯೋಜನೆಗಳಿಗೆ ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತದೆ.`,
  notificationsInboxTitle: 'ಹೊಸ ಹೊಂದಾಣಿಕೆಯ ಯೋಜನೆ ಎಚ್ಚರಿಕೆಗಳು',
  noNotificationsYet: 'ಇನ್ನೂ ಯಾವುದೇ ಹೊಸ ಸುತ್ತೋಲೆ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ. ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ಗೆ ಹೊಂದಾಣಿಕೆಯಾಗುವ ಹೊಸ ಯೋಜನೆ ಸೇರಿಸಿದಾಗ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',

  chatTitle: 'ಯೋಜನಾ ಸಹಾಯಕ (ಡೇಟಾಬೇಸ್ ಆಧಾರಿತ RAG)',
  chatSubtitle:
    'ಅಗತ್ಯ ದಾಖಲೆಗಳು, ಅರ್ಹತಾ ನಿಯಮಗಳು ಅಥವಾ ಪ್ರಯೋಜನಗಳ ಬಗ್ಗೆ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ. ಉತ್ತರಗಳನ್ನು ನೇರವಾಗಿ public.schemes ನಿಂದ ಪಡೆಯಲಾಗುತ್ತದೆ.',
  chatPlaceholder: 'ಉದಾ: ರೈತ ಸಾಲ ಅಥವಾ ಕೃಷಿ ನೆರವಿಗೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?',
  chatSendBtn: 'ಸಹಾಯಕರನ್ನು ಕೇಳಿ',
  chatThinking: 'ಯೋಜನೆ ದಾಖಲೆಗಳನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ…',
  chatCitationsLabel: 'ಹೊಂದಾಣಿಕೆಯಾದ ಡೇಟಾಬೇಸ್ ಯೋಜನೆಗಳು',
  chatExamplePrompts: [
    'ರೈತ ಸಾಲ ಅಥವಾ ಕೃಷಿ ನೆರವಿಗೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?',
    'ಗೃಹ ಲಕ್ಷ್ಮಿ ಮಾಸಿಕ ನೆರವಿಗೆ ಯಾರು ಅರ್ಹರು?',
    'ಕರ್ನಾಟಕದಲ್ಲಿ ವಿಕಲಚೇತನರಿಗೆ ಯಾವ ಯೋಜನೆಗಳಿವೆ?',
  ],
  chatWelcome:
    'ನಮ್ಮ ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿರುವ ಕರ್ನಾಟಕ ರಾಜ್ಯ ಅಥವಾ ಕೇಂದ್ರ ಯೋಜನೆಗಳ ದಾಖಲೆಗಳು, ಆದಾಯ ಮಿತಿ ಅಥವಾ ಪೋರ್ಟಲ್ ಲಿಂಕ್‌ಗಳ ಬಗ್ಗೆ ಯಾವುದೇ ಪ್ರಶ್ನೆ ಕೇಳಿ.',

  adminLoginBtn: 'ನಿರ್ವಾಹಕ ಲಾಗಿನ್',
  adminPortalBtn: 'ನಿರ್ವಾಹಕ ಪೋರ್ಟಲ್',
  adminPortalTitle: 'ನಿರ್ವಾಹಕ ಪೋರ್ಟಲ್ — ಸುತ್ತೋಲೆ ಸೇರ್ಪಡೆ ಮತ್ತು ಯೋಜನೆ ನಿರ್ವಹಣೆ',
  adminPortalSubtitle:
    'ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಸುತ್ತೋಲೆಗಳನ್ನು public.schemes ಗೆ ಸೇರಿಸಿ, ಮಾನದಂಡಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಯೋಜನೆಗಳನ್ನು ತಿದ್ದುಪಡಿ ಅಥವಾ ಅಳಿಸಿ.',
  adminReturnPublicBtn: 'ಸಾರ್ವಜನಿಕ ನೋಟ',
  adminLogoutBtn: 'ಲಾಗ್‌ಔಟ್ / ಸಾರ್ವಜನಿಕ ತಾಣಕ್ಕೆ ಹಿಂತಿರುಗಿ',
  adminSetupTitle: 'ಮೊದಲ ಬಾರಿಗೆ ನಿರ್ವಾಹಕ ಪಾಸ್‌ಕೋಡ್ ರಚಿಸಿ',
  adminSetupSubtitle:
    'ADMIN_PASSWORD ಇನ್ನೂ ಹೊಂದಿಸಲಾಗಿಲ್ಲ. ನಿರ್ವಾಹಕ ಪೋರ್ಟಲ್ ಸುರಕ್ಷಿತಗೊಳಿಸಲು ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳ ಪಾಸ್‌ಕೋಡ್ ಆಯ್ಕೆಮಾಡಿ.',
  adminLoginTitle: 'ನಿರ್ವಾಹಕ ಪೋರ್ಟಲ್ ಲಾಗಿನ್',
  adminLoginSubtitle:
    'ಸುತ್ತೋಲೆ ಓದುಗ ಮತ್ತು ಯೋಜನೆ ನಿರ್ವಹಣೆಗೆ ಪ್ರವೇಶಿಸಲು ನಿರ್ವಾಹಕ ಪಾಸ್‌ಕೋಡ್ ನಮೂದಿಸಿ.',
  adminPasscodeLabel: 'ನಿರ್ವಾಹಕ ಪಾಸ್‌ಕೋಡ್',
  adminPasscodeConfirmLabel: 'ಪಾಸ್‌ಕೋಡ್ ದೃಢೀಕರಿಸಿ',
  adminSetupSubmitBtn: 'ಪಾಸ್‌ಕೋಡ್ ಉಳಿಸಿ ಮತ್ತು ಪ್ರವೇಶಿಸಿ',
  adminLoginSubmitBtn: 'ಪೋರ್ಟಲ್‌ಗೆ ಲಾಗಿನ್ ಆಗಿ',
  adminSchemeTableTitle: 'ಯೋಜನೆಗಳ ನೋಂದಣಿ ನಿರ್ವಹಣೆ',
  adminSchemeTableSubtitle:
    'ಹೊರತೆಗೆದ ಅರ್ಹತಾ ನಿಯಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಯೋಜನೆಗಳನ್ನು ತಿದ್ದುಪಡಿ ಮಾಡಿ ಅಥವಾ ಅಳಿಸಿ.',
  adminSearchPlaceholder: 'ಹೆಸರು, ವಿಭಾಗ ಅಥವಾ ID ಮೂಲಕ ಹುಡುಕಿ…',
  adminEditBtn: 'ತಿದ್ದುಪಡಿ',
  adminDeleteBtn: 'ಅಳಿಸಿ',
  adminConfirmDeleteBtn: 'ಅಳಿಸುವುದನ್ನು ದೃಢೀಕರಿಸಿ',
  adminCancelBtn: 'ರದ್ದುಮಾಡಿ',
  adminSaveChangesBtn: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
  adminCriteriaReviewTitle: 'ಅರ್ಹತಾ ನಿಯಮಗಳು',
  adminAddSchemeBtn: 'ಹೊಸ ಯೋಜನೆ ಪ್ರಕಟಿಸಿ',
  adminPublishTitle: 'ಹೊಸ ಯೋಜನೆ ಪ್ರಕಟಿಸಿ ಮತ್ತು ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಿ',
  adminPublishBtn: 'ಯೋಜನೆ ಪ್ರಕಟಿಸಿ',
  adminDispatchAlertsBtn: 'ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಿ',

  citizenAlertsBtn: 'ನಾಗರಿಕ ಎಚ್ಚರಿಕೆ / ಲಾಗಿನ್',
  citizenSignedInBadge: 'ಸೈನ್ ಇನ್ ಆಗಿದೆ',
  citizenAccountActiveShortLabel: 'ಸಕ್ರಿಯ',
  citizenAccountActiveBadgeLabel: 'ಸೈನ್ ಇನ್ ಆಗಿದೆ · ಸಕ್ರಿಯ ಖಾತೆ',
  citizenAuthMethodGoogle: 'Google ಖಾತೆ',
  citizenAuthMethodOtp: 'ಇಮೇಲ್ OTP',
  citizenContinueGoogleBtn: 'Google ಮೂಲಕ ಮುಂದುವರಿಸಿ',
  citizenAuthOrDivider: 'ಅಥವಾ ಇಮೇಲ್ OTP ಮೂಲಕ ಸೈನ್ ಇನ್ ಆಗಿ',
  citizenDrawerTitle: 'ನಾಗರಿಕ ಯೋಜನೆ ಎಚ್ಚರಿಕೆ ಮತ್ತು ಆದ್ಯತೆಗಳು',
  citizenDrawerSubtitle:
    'ಹೊಸ ಯೋಜನೆಗಳ ಇಮೇಲ್ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಪಡೆಯಲು ನಿಮ್ಮ ಇಮೇಲ್‌ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
  citizenSignInTitle: 'ನಾಗರಿಕ ಸೈನ್-ಇನ್',
  citizenSignInSubtitle:
    'ಒಂದು-ಬಾರಿಯ ದೃಢೀಕರಣ ಕೋಡ್ (OTP) ಪಡೆಯಲು ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.',
  citizenAuthEmailLabel: 'ಇಮೇಲ್ ವಿಳಾಸ',
  citizenSendOtpBtn: 'ದೃಢೀಕರಣ ಕೋಡ್ (OTP) ಕಳುಹಿಸಿ',
  citizenOtpSentHint:
    'ನಿಮ್ಮ ಇಮೇಲ್‌ಗೆ ಕಳುಹಿಸಿದ 6 ರಿಂದ 8 ಅಂಕಿಗಳ ದೃಢೀಕರಣ ಕೋಡ್ ನಮೂದಿಸಿ:',
  citizenOtpCodeLabel: 'ದೃಢೀಕರಣ ಕೋಡ್ (6–8 ಅಂಕಿಗಳು)',
  citizenVerifyOtpBtn: 'ಕೋಡ್ ದೃಢೀಕರಿಸಿ ಮತ್ತು ಸೈನ್ ಇನ್ ಆಗಿ',
  citizenUseAnotherEmailBtn: 'ಬೇರೆ ಇಮೇಲ್ ಬಳಸಿ',
  citizenSignOutBtn: 'ಸೈನ್ ಔಟ್',
  citizenPrefEmailLabel: 'ಎಚ್ಚರಿಕೆ ಇಮೇಲ್',
  citizenPrefLangLabel: 'ಆದ್ಯತೆಯ ಭಾಷೆ',
  citizenPrefDomainsLabel: 'ಆಯ್ಕೆಯ ಯೋಜನಾ ವಿಭಾಗಗಳು',
  citizenPrefDomainsHint:
    'ನಿರ್ದಿಷ್ಟ ವಿಭಾಗಗಳನ್ನು ಆರಿಸಿ ಅಥವಾ ಎಲ್ಲಾ ವಿಭಾಗಗಳಿಗೆ ಖಾಲಿ ಬಿಡಿ.',
  citizenPrefLevelsLabel: 'ಸರ್ಕಾರದ ಮಟ್ಟಗಳು',
  citizenPrefEmailToggle: 'ಇಮೇಲ್ ಅಧಿಸೂಚನೆಗಳು',
  citizenPrefSaveBtn: 'ಆದ್ಯತೆಗಳನ್ನು ಉಳಿಸಿ',
  citizenPrefSavedMsg: 'ನಿಮ್ಮ ಎಚ್ಚರಿಕೆ ಆದ್ಯತೆಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.',
  citizenPrefSavedToast: 'ಎಚ್ಚರಿಕೆ ಆದ್ಯತೆಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ',
  citizenSignedInWelcomeToast: (email: string) =>
    `ಸೈನ್ ಇನ್ ಆಗಿದೆ! ${email} ಗೆ ನೋಂದಣಿ ದೃಢೀಕರಣ ಇಮೇಲ್ ಕಳುಹಿಸಲಾಗಿದೆ.`,
  citizenSignedInReturningToast: (email: string) => `${email} ಆಗಿ ಸೈನ್ ಇನ್ ಆಗಿದೆ.`,
  citizenPrefSaveErrorMsg:
    'ನಿಮ್ಮ ಎಚ್ಚರಿಕೆ ಆದ್ಯತೆಗಳನ್ನು ಈಗ ಉಳಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  citizenPrefLoadErrorMsg:
    'ನಿಮ್ಮ ಉಳಿಸಿದ ಆದ್ಯತೆಗಳನ್ನು ಈಗ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  citizenAuthUnavailableMsg:
    'ನಾಗರಿಕ ಸೈನ್-ಇನ್ ಸದ್ಯಕ್ಕೆ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  citizenAlertHistoryTitle: 'ಕಳುಹಿಸಿದ ಎಚ್ಚರಿಕೆ ಲಾಗ್',
  citizenAlertHistoryEmpty: 'ನಿಮ್ಮ ಖಾತೆಗೆ ಇನ್ನೂ ಯಾವುದೇ ಯೋಜನೆ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಕಳುಹಿಸಲಾಗಿಲ್ಲ.',
  citizenAlertStatusLabels: {
    sent: 'ಇಮೇಲ್ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಲಾಗಿದೆ',
    logged_provider_unconfigured: 'ಎಚ್ಚರಿಕೆ ದಾಖಲಾಗಿದೆ (ಇಮೇಲ್ ವಿತರಣೆ ಬಾಕಿ)',
    failed: 'ಈ ಎಚ್ಚರಿಕೆಯನ್ನು ತಲುಪಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
  },

  navSavedSchemes: 'ಉಳಿಸಿದ ಯೋಜನೆಗಳು',
  saveSchemeBtn: 'ಯೋಜನೆ ಉಳಿಸಿ',
  savedSchemeBtn: 'ಉಳಿಸಲಾಗಿದೆ',
  savedSchemesTitle: 'ಉಳಿಸಿದ ಯೋಜನೆಗಳು ಮತ್ತು ದಾಖಲೆ ಸಿದ್ಧತೆ',
  savedSchemesSubtitle:
    'ನೀವು ಬುಕ್‌ಮಾರ್ಕ್ ಮಾಡಿದ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯ ದಾಖಲೆಗಳನ್ನು ಗುರುತಿಸಿ ಮತ್ತು ಮುದ್ರಿಸಬಹುದಾದ ಪಟ್ಟಿಯನ್ನು ಸಿದ್ಧಪಡಿಸಿ.',
  savedSchemesEmptyTitle: 'ಇನ್ನೂ ಯಾವುದೇ ಯೋಜನೆಯನ್ನು ಉಳಿಸಲಾಗಿಲ್ಲ',
  savedSchemesEmptyDesc:
    'ಅಗತ್ಯ ದಾಖಲೆಗಳನ್ನು ಹೋಲಿಸಲು ಮತ್ತು ಮುದ್ರಿಸಬಹುದಾದ ಪಟ್ಟಿಯನ್ನು ಸಿದ್ಧಪಡಿಸಲು ಕ್ಯಾಟಲಾಗ್, ವಿಭಾಗಗಳು ಅಥವಾ ಅರ್ಹತೆ ಮೌಲ್ಯಮಾಪಕದಿಂದ ಯಾವುದೇ ಯೋಜನೆಯನ್ನು ಉಳಿಸಿ.',
  browseDivisionsBtn: 'ಯೋಜನಾ ವಿಭಾಗಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
  removeSavedBtn: 'ತೆಗೆದುಹಾಕಿ',
  clearAllSavedBtn: 'ಎಲ್ಲವನ್ನೂ ತೆರವುಗೊಳಿಸಿ',
  printChecklistBtn: 'ಪಟ್ಟಿಯನ್ನು ಮುದ್ರಿಸಿ / ಉಳಿಸಿ',
  printNowActionBtn: 'ಮುದ್ರಿಸಿ / PDF ಉಳಿಸಿ',
  closePrintPreviewBtn: 'ಪಟ್ಟಿಗೆ ಹಿಂತಿರುಗಿ',
  printViewTitle: 'ದಾಖಲೆ ಸಿದ್ಧತೆ ಮತ್ತು ಅರ್ಜಿ ಪರಿಶೀಲನಾ ಪಟ್ಟಿ',
  printViewSubtitle: 'ವಿಧಾನ ಸೌಧ — ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳ ಸಾರಾಂಶ',
  printGeneratedOn: 'ಸಿದ್ಧಪಡಿಸಿದ ದಿನಾಂಕ',
  printEligibilityStatusLabel: 'ಅರ್ಹತೆ ಸ್ಥಿತಿ',
  printEligibilityNotChecked: 'ಇನ್ನೂ ಪರಿಶೀಲಿಸಲಾಗಿಲ್ಲ (ಅರ್ಹತೆ ಪರಿಶೀಲನೆ ಬಳಸಿ)',
  printCheckedDocsHeading: 'ಸಿದ್ಧವಿರುವ ದಾಖಲೆಗಳು (ಗುರುತಿಸಿದವು)',
  printRemainingDocsHeading: 'ಸಂಗ್ರಹಿಸಬೇಕಾದ ಬಾಕಿ ದಾಖಲೆಗಳು',
  printNoneDocs: 'ಯಾವುದೂ ಇಲ್ಲ',
  printCenterNoteTitle: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಮತ್ತು ಸೇವಾ ಕೇಂದ್ರದ ಟಿಪ್ಪಣಿ',
  printCenterNoteBody:
    'ಮೇಲಿನ ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಮೂಲಕ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಅಥವಾ ಮೂಲ ದಾಖಲೆಗಳು ಮತ್ತು ಆಧಾರ್-ಲಿಂಕ್ ಮಾಡಿದ ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್‌ನೊಂದಿಗೆ ಹತ್ತಿರದ ಗ್ರಾಮ ಒನ್, ಕರ್ನಾಟಕ ಒನ್, ಬೆಂಗಳೂರು ಒನ್ ಅಥವಾ ಸೇವಾ ಸಿಂಧು ಕೇಂದ್ರಕ್ಕೆ ಭೇಟಿ ನೀಡಿ.',
  overallDocsReadinessLabel: (ready: number, total: number) =>
    `ಉಳಿಸಿದ ಯೋಜನೆಗಳಲ್ಲಿ ${total} ರಲ್ಲಿ ${ready} ದಾಖಲೆಗಳು ಸಿದ್ಧ`,

  criterionStatusLabels: {
    passed: 'ಅರ್ಹ',
    failed: 'ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ',
    missing: 'ಮಾಹಿತಿ ಅಗತ್ಯ',
  },
  presetsAriaSuffix: 'ಪೂರ್ವನಿಗದಿತ ಆಯ್ಕೆಗಳು',
  chatErrorFallback: 'ಸದ್ಯಕ್ಕೆ ಪ್ರಶ್ನೆಗೆ ಉತ್ತರಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.',
  citizenAuthEmailRequiredMsg: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.',
  citizenOtpInvalidMsg:
    'ನಿಮ್ಮ ಇಮೇಲ್‌ಗೆ ಬಂದ 6 ರಿಂದ 8 ಅಂಕಿಗಳ ದೃಢೀಕರಣ ಕೋಡ್ ನಮೂದಿಸಿ.',
  citizenSignOutErrorMsg:
    'ಸದ್ಯಕ್ಕೆ ಸೈನ್ ಔಟ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  citizenPrefInvalidEmailMsg: 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ.',
  citizenPrefEmailRequiredMsg:
    'ಇಮೇಲ್ ಅಧಿಸೂಚನೆಗಳು ಸಕ್ರಿಯವಾಗಿರುವಾಗ ಇಮೇಲ್ ವಿಳಾಸ ಅಗತ್ಯವಿದೆ.',
  citizenPrefLevelRequiredMsg:
    'ಎಚ್ಚರಿಕೆಗಳನ್ನು ಪಡೆಯಲು ಕನಿಷ್ಠ ಒಂದು ಯೋಜನೆಯ ಮಟ್ಟವನ್ನು (ರಾಜ್ಯ ಅಥವಾ ಕೇಂದ್ರ) ಆಯ್ಕೆಮಾಡಿ.',
  citizenPrefLoadingMsg: 'ಆದ್ಯತೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…',
  adminPasscodeTooShortMsg:
    'ನಿರ್ವಾಹಕ ಪಾಸ್‌ಕೋಡ್ ಕನಿಷ್ಠ 8 ಅಕ್ಷರಗಳನ್ನು ಹೊಂದಿರಬೇಕು.',
  adminPasscodesMismatchMsg: 'ಪಾಸ್‌ಕೋಡ್‌ಗಳು ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ.',
  adminPasscodeRequiredMsg: 'ದಯವಿಟ್ಟು ನಿರ್ವಾಹಕ ಪಾಸ್‌ಕೋಡ್ ನಮೂದಿಸಿ.',
  adminAuthFailedMsg: 'ದೃಢೀಕರಣ ವಿಫಲವಾಗಿದೆ.',
  adminCheckingConfigMsg: 'ನಿರ್ವಾಹಕ ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…',
};

const HI_DICT: UiDictionary = {
  brandTitle: 'विधान सौधा',
  primaryNavAriaLabel: 'मुख्य अनुभाग',
  heroPhotoAlt: 'विधान सौधा — बेंगलुरु स्थित कर्नाटक राज्य विधानमंडल भवन',
  heroPhotoCaption: 'विधान सौधा • बेंगलुरु • सरकारी कार्य ईश्वर का कार्य है',
  dismissNotificationLabel: 'सूचना बंद करें',
  dbFallbackFetchError:
    'सर्वर से लाइव योजनाएं लोड नहीं हो सकीं; स्थानीय सीड सूची दिखाई जा रही है।',
  heroEyebrow: 'कर्नाटक सरकार एवं केंद्रीय कल्याण योजना संग्रह',
  heroTitle: 'विधान सौधा — कर्नाटक एवं केंद्रीय योजना खोजक',
  heroSubtitle:
    'सत्यापित राज्य और केंद्रीय कल्याण विभागों को देखें, नीति खंडों के आधार पर पात्रता की जांच करें, और आवश्यक दस्तावेज़ हिन्दी, ಕನ್ನಡ या English में जानें।',
  dbConnected: 'Supabase लाइव',
  dbFallback: 'स्थानीय सीड फ़ॉलबैक',
  dbLiveLabel: (count: number) => `Supabase लाइव (${count} योजनाएं)`,
  dbFallbackLabel: (count: number) => `स्थानीय सीड फ़ॉलबैक (${count} योजनाएं)`,
  languageLabel: 'भाषा',
  navDivisions: 'योजना विभाग',
  navEligibility: 'पात्रता जांच',
  navReader: 'परिपत्र रीडर',
  navAssistant: 'योजना सहायक',
  navReference: 'मानदंड संदर्भ',

  divisionsTitle: 'योजना विभाग',
  divisionsSubtitle:
    'योजनाओं का सारांश, आवश्यक दस्तावेज़, आधिकारिक पोर्टल और पात्रता नियम देखने के लिए एक विभाग चुनें।',
  allSchemesTab: 'सभी योजनाएं',
  divisionLabels: {
    Health: 'स्वास्थ्य',
    Disability: 'दिव्यांग कल्याण',
    'Women & Child Welfare': 'महिला एवं बाल विकास',
    'Agriculture & Rural Development': 'कृषि एवं ग्रामीण विकास',
    'Education & Scholarships': 'शिक्षा एवं छात्रवृत्ति',
    'MSME/Entrepreneurship': 'एमएसएमई / उद्यमिता',
  },
  divisionDescriptions: {
    Health:
      'कैशलेस अस्पताल उपचार, आपातकालीन हृदय देखभाल और परिवार स्वास्थ्य बीमा।',
    Disability:
      'दिव्यांगजनों के लिए मासिक पेंशन, सहायक उपकरण और विशेष स्वास्थ्य कवरेज।',
    'Women & Child Welfare':
      'मासिक वित्तीय सहायता, मातृत्व लाभ, निःशुल्क बस यात्रा और महिला उद्यमिता ऋण।',
    'Agriculture & Rural Development':
      'किसान आय सहायता, फसल बीमा, सिंचाई सहायता और कृषि इनपुट सब्सिडी।',
    'Education & Scholarships':
      'पोस्ट-मैट्रिक शुल्क प्रतिपूर्ति, छात्रावास भत्ता और किसान परिवार छात्रवृत्ति।',
    'MSME/Entrepreneurship':
      'कारीगर टूलकिट सहायता, बिना गारंटी व्यापार ऋण और औद्योगिक निवेश सब्सिडी।',
  },
  schemeCountBadge: (count: number) =>
    `${count} ${count === 1 ? 'योजना' : 'योजनाएं'}`,
  divisionExpandCta: 'योजनाएं देखें',
  divisionCollapseCta: 'छिपाएं',
  allDivisionsBackBtn: (count: number) => `← सभी विभाग (${count})`,
  switchDivisionLabel: 'विभाग बदलें:',
  levelLabels: {
    state: 'राज्य',
    central: 'केंद्रीय',
  },
  criteriaCountLabel: (count: number) => `${count} मानदंड`,
  requiredDocsTitle: 'आवश्यक दस्तावेज़',
  docsReadyProgressLabel: (ready: number, total: number) =>
    `${total} में से ${ready} दस्तावेज़ तैयार`,
  readyToApplyBadge: 'आवेदन के लिए तैयार',
  resetChecklistBtn: 'चेकलिस्ट रीसेट करें',
  officialPortalCta: 'आधिकारिक पोर्टल',
  noSchemesInDivision: 'इस विभाग में वर्तमान में कोई योजना सूचीबद्ध नहीं है।',

  statsTotalSchemes: 'कुल सत्यापित योजनाएं',
  statsStateSchemes: 'कर्नाटक राज्य योजनाएं',
  statsCentralSchemes: 'केंद्रीय योजनाएं',
  statsDivisions: 'कल्याण विभाग',

  recentSchemesTitle: 'हाल ही में प्रकाशित योजनाएं',
  recentSchemesSubtitle:
    'आवश्यक दस्तावेज़ों और पोर्टल लिंक के साथ रजिस्ट्री में शामिल 3 नवीनतम योजनाएं।',
  viewDetailsDocsBtn: 'विवरण और दस्तावेज़ देखें',
  updatedLabel: 'अपडेट किया गया',

  catalogSearchPlaceholder: 'नाम, लाभ या कीवर्ड द्वारा योजनाएं खोजें...',
  catalogLevelFilterLabel: 'सरकार का स्तर',
  catalogLevelAll: 'सभी',
  catalogLevelState: 'कर्नाटक राज्य',
  catalogLevelCentral: 'केंद्रीय',
  catalogCitizenGroupLabel: 'नागरिक समूह',
  citizenGroupLabels: {
    all: 'सभी',
    health: 'स्वास्थ्य',
    students: 'छात्र',
    women: 'महिलाएं',
    farmers: 'किसान',
    disability: 'दिव्यांगजन',
    msme: 'एमएसएमई',
  },
  clearFiltersBtn: 'फ़िल्टर साफ़ करें',
  showingCountLabel: (shown: number, total: number) =>
    `${total} में से ${shown} योजनाएं दिखाई जा रही हैं`,
  noMatchingSchemes:
    'आपकी वर्तमान खोज या फ़िल्टर चयन से कोई योजना मेल नहीं खाती।',
  schemeDetailsClausesTitle: 'नीति पात्रता प्रावधान',
  schemeDetailsCheckEligibility: 'मेरी पात्रता जांचें',
  schemeDetailsCloseBtn: 'बंद करें',

  evaluatorTitle: 'पात्रता मानदंड और नागरिक मूल्यांकनकर्ता',
  evaluatorSubtitle:
    'नीचे नागरिक विवरण दर्ज करें। खाली छोड़े गए विवरणों का अनुमान नहीं लगाया जाता—आवश्यक फ़ील्ड अनुपलब्ध होने पर "अधिक जानकारी आवश्यक" दिखाया जाता है।',
  fields: {
    state: 'निवास राज्य',
    age: 'आयु (वर्ष)',
    annual_income: 'वार्षिक पारिवारिक आय (INR)',
    gender: 'लिंग',
    occupation: 'व्यवसाय',
    land_acres: 'कृषि भूमि (एकड़)',
    is_student: 'क्या वर्तमान में छात्र हैं?',
    has_disability: 'दिव्यांग व्यक्ति (PwD)?',
  },
  fieldPlaceholders: {
    state: 'उदा. Karnataka',
    age: 'उदा. 32',
    annual_income: 'उदा. 120000',
    occupation: 'उदा. farmer, student, entrepreneur',
    land_acres: 'उदा. 2.5',
  },
  genderOptions: {
    unspecified: 'निर्दिष्ट नहीं',
    female: 'महिला',
    male: 'पुरुष',
    other: 'अन्य',
  },
  booleanOptions: {
    unspecified: 'निर्दिष्ट नहीं',
    yes: 'हाँ',
    no: 'नहीं',
  },
  levelFilterLabel: 'योजना स्तर',
  levelFilterAll: 'सभी स्तर',
  checkEligibilityBtn: 'पात्रता जांचें',
  resetProfileBtn: 'रीसेट करें',
  summaryEligible: 'पात्र',
  summaryNeedsInfo: 'अधिक जानकारी आवश्यक',
  summaryIneligible: 'अपात्र',
  verdictLabels: {
    eligible: 'पात्र',
    needs_more_info: 'अधिक जानकारी आवश्यक',
    ineligible: 'अपात्र',
  },
  perYearSuffix: '/ वर्ष',
  occupationOptions: {
    unspecified: 'निर्दिष्ट नहीं',
    student: 'छात्र',
    farmer: 'किसान',
    artisan: 'कारीगर / पारंपरिक शिल्पकार',
    entrepreneur: 'उद्यमी / एमएसएमई',
    'daily wage worker': 'दैनिक मजदूर / असंगठित श्रमिक',
    homemaker: 'गृहिणी',
    unemployed: 'बेरोजगार',
    other: 'अन्य',
    otherPlaceholder: 'व्यवसाय दर्ज करें (उदा. बुनकर, मछुआरा)',
  },
  missingFieldsActionTitle: 'अनुपलब्ध विवरण (भरने के लिए क्लिक करें)',
  ineligibleMismatchesTitle: 'नियम असंगति विवरण',
  yoursLabel: 'आपका मान',
  requiredLabel: 'आवश्यक',
  landPresetLabel: (acres: string) => `${acres} एकड़`,
  clauseCitationsTitle: 'नियम संदर्भ',
  missingFieldsTitle: 'आवश्यक अनुपलब्ध विवरण',
  evaluatePromptHint:
    'ऊपर नागरिक प्रोफ़ाइल भरें और परिणाम देखने के लिए "पात्रता जांचें" पर क्लिक करें।',
  backToDivisionsBtn: '← मुख्य पृष्ठ पर लौटें',
  eligibilityResultsHeading: 'मूल्यांकन परिणाम',
  eligibleGroupTitle: 'पात्र योजनाएं (सत्यापित मिलान)',
  needsMoreInfoGroupTitle: 'अधिक जानकारी आवश्यक',
  notEligibleGroupTitle: 'अपात्र योजनाएं',
  showIneligibleBtn: (count: number) => `अपात्र योजनाएं दिखाएं (${count})`,
  hideIneligibleBtn: (count: number) => `अपात्र योजनाएं छिपाएं (${count})`,

  readerTitle: 'स्वचालित सरकारी परिपत्र रीडर',
  readerSubtitle:
    'सरकारी योजना PDF परिपत्र अपलोड करें या आधिकारिक परिपत्र वेबपेज / PDF URL पेस्ट करें। नियम और अनुवाद स्वतः निकाले और सहेजे जाते हैं।',
  readerUploadLabel: 'योजना PDF परिपत्र अपलोड करें',
  readerUploadHint: '10 MB तक PDF',
  readerUrlLabel: 'आधिकारिक परिपत्र वेबपेज या PDF URL',
  readerUrlPlaceholder: 'https://karnataka.gov.in/.../scheme-circular.pdf',
  readerIngestPdfBtn: 'PDF निकालें और सहेजें',
  readerIngestUrlBtn: 'URL लाएं और सहेजें',
  readerLoading: 'परिपत्र पढ़ा जा रहा है और नियम निकाले जा रहे हैं…',
  readerSuccessPrefix: 'लाइव कैटलॉग में जोड़ा गया:',

  referenceTitle: 'उपलब्ध मानदंड संदर्भ',
  referenceSubtitle:
    'समर्थित प्रोफ़ाइल फ़ील्ड, ऑपरेटर और लोड की गई योजनाओं में सक्रिय नियम।',
  referenceCols: {
    field: 'मानदंड फ़ील्ड',
    operators: 'समर्थित ऑपरेटर',
    activeRules: 'सक्रिय नियम',
    purpose: 'मूल्यांकन उद्देश्य',
  },
  fieldPurposes: {
    state: 'राज्य निवास या अखिल भारतीय पात्रता की पुष्टि करता है।',
    age: 'न्यूनतम या अधिकतम आयु सीमा की जांच करता है।',
    annual_income: 'INR में वार्षिक पारिवारिक आय सीमा लागू करता है।',
    gender: 'महिला-प्रमुख या लिंग-विशिष्ट योजनाओं की पहचान करता है।',
    occupation: 'किसानों, कारीगरों या उद्यमियों के व्यवसाय का मिलान करता है।',
    land_acres: 'कृषि सब्सिडी के लिए कृषि भूमि क्षेत्र की जांच करता है।',
    is_student: 'छात्र नामांकन या गैर-छात्र उद्यमी स्थिति की पुष्टि करता है।',
    has_disability: 'प्रमाणित दिव्यांगजन (PwD / UDID) पात्रता की पहचान करता है।',
  },
  operatorLabels: {
    eq: 'eq (=)',
    ne: 'ne (≠)',
    in: 'in (सूची)',
    gt: 'gt (>)',
    gte: 'gte (≥)',
    lt: 'lt (<)',
    lte: 'lte (≤)',
  },
  viewSqlBtn: 'Supabase SQL स्कीमा देखें',
  hideSqlBtn: 'Supabase SQL स्कीमा छिपाएं',

  profilePrefsTitle: 'प्रोफ़ाइल सहेजें और नई योजना अलर्ट',
  notifyEmailLabel: 'नई मेल खाने वाली योजनाओं के लिए ईमेल अलर्ट',
  notifyEmailPlaceholder: 'citizen@example.com',
  notifyBrowserLabel: 'नई मेल खाने वाली योजनाओं के लिए ब्राउज़र सूचनाएं',
  browserPermissionGranted: 'ब्राउज़र अनुमति प्राप्त',
  browserPermissionDenied: 'ब्राउज़र सूचनाएं अवरुद्ध हैं',
  browserPermissionDefault: 'ब्राउज़र अनुमति मांगी जाएगी',
  saveProfileBtn: 'प्रोफ़ाइल और अलर्ट सहेजें',
  savingProfileBtn: 'सहेजा जा रहा है…',
  profileSavedMsg: (count: number, store: 'supabase' | 'fallback') =>
    `प्रोफ़ाइल ${store === 'supabase' ? 'Supabase' : 'सत्र संग्रहण'} में सहेजी गई। वर्तमान में ${count} योजनाओं से मेल खाती है।`,
  notificationsInboxTitle: 'मेल खाने वाली नई योजना अलर्ट',
  noNotificationsYet: 'अभी तक कोई नया परिपत्र अलर्ट नहीं है। जब आपकी प्रोफ़ाइल से मेल खाने वाली नई योजना जोड़ी जाएगी, तो अलर्ट यहाँ दिखेंगे।',

  chatTitle: 'योजना सहायक (डेटाबेस-आधारित RAG)',
  chatSubtitle:
    'आवश्यक दस्तावेज़, पात्रता नियम या लाभों के बारे में पूछें। उत्तर सीधे public.schemes से प्राप्त होते हैं।',
  chatPlaceholder: 'उदा. किसान ऋण या कृषि सहायता के लिए मुझे किन दस्तावेज़ों की आवश्यकता है?',
  chatSendBtn: 'सहायक से पूछें',
  chatThinking: 'योजना रिकॉर्ड खोजे जा रहे हैं…',
  chatCitationsLabel: 'मैप की गई डेटाबेस योजनाएं',
  chatExamplePrompts: [
    'किसान ऋण या कृषि सहायता के लिए मुझे किन दस्तावेज़ों की आवश्यकता है?',
    'गृह लक्ष्मी मासिक सहायता के लिए कौन पात्र है?',
    'कर्नाटक में दिव्यांगजनों के लिए कौन सी योजनाएं हैं?',
  ],
  chatWelcome:
    'हमारे डेटाबेस में कर्नाटक राज्य या केंद्रीय योजनाओं के दस्तावेज़, आय सीमा या आधिकारिक पोर्टल के बारे में कोई भी प्रश्न पूछें।',

  adminLoginBtn: 'एडमिन लॉगिन',
  adminPortalBtn: 'एडमिन पोर्टल',
  adminPortalTitle: 'एडमिन पोर्टल — परिपत्र अंतर्ग्रहण और योजना प्रबंधन',
  adminPortalSubtitle:
    'आधिकारिक सरकारी परिपत्रों को public.schemes में जोड़ें, निकाले गए मानदंड और अनुवाद जांचें, और योजनाएं संपादित या हटाएं।',
  adminReturnPublicBtn: 'सार्वजनिक दृश्य',
  adminLogoutBtn: 'लॉगआउट / सार्वजनिक साइट पर लौटें',
  adminSetupTitle: 'प्रथम-बार एडमिन सेटअप',
  adminSetupSubtitle:
    'ADMIN_PASSWORD अभी कॉन्फ़िगर नहीं है। एडमिन पोर्टल को सुरक्षित करने के लिए कम से कम 8 वर्णों का पासकोड चुनें।',
  adminLoginTitle: 'एडमिन पोर्टल साइन-इन',
  adminLoginSubtitle:
    'परिपत्र रीडर और योजना रजिस्ट्री प्रबंधन तक पहुंचने के लिए एडमिन पासकोड दर्ज करें।',
  adminPasscodeLabel: 'एडमिन पासकोड',
  adminPasscodeConfirmLabel: 'पासकोड की पुष्टि करें',
  adminSetupSubmitBtn: 'पासकोड सेट करें और प्रवेश करें',
  adminLoginSubmitBtn: 'एडमिन पोर्टल में साइन इन करें',
  adminSchemeTableTitle: 'योजना रजिस्ट्री प्रबंधन',
  adminSchemeTableSubtitle:
    'पात्रता नियमों की समीक्षा करें, योजना विवरण संपादित करें या पुराने रिकॉर्ड हटाएं।',
  adminSearchPlaceholder: 'नाम, विभाग या ID से योजनाएं खोजें…',
  adminEditBtn: 'संपादित करें',
  adminDeleteBtn: 'हटाएं',
  adminConfirmDeleteBtn: 'हटाने की पुष्टि करें',
  adminCancelBtn: 'रद्द करें',
  adminSaveChangesBtn: 'परिवर्तन सहेजें',
  adminCriteriaReviewTitle: 'पात्रता मानदंड खंड',
  adminAddSchemeBtn: 'नई योजना प्रकाशित करें',
  adminPublishTitle: 'नई योजना प्रकाशित करें और अलर्ट भेजें',
  adminPublishBtn: 'योजना प्रकाशित करें',
  adminDispatchAlertsBtn: 'अलर्ट भेजें',

  citizenAlertsBtn: 'नागरिक अलर्ट / लॉगिन',
  citizenSignedInBadge: 'साइन इन',
  citizenAccountActiveShortLabel: 'सक्रिय',
  citizenAccountActiveBadgeLabel: 'साइन इन · सक्रिय सत्र',
  citizenAuthMethodGoogle: 'Google खाता',
  citizenAuthMethodOtp: 'ईमेल OTP',
  citizenContinueGoogleBtn: 'Google के साथ जारी रखें',
  citizenAuthOrDivider: 'या ईमेल OTP से साइन इन करें',
  citizenDrawerTitle: 'नागरिक योजना अलर्ट और प्राथमिकताएं',
  citizenDrawerSubtitle:
    'नई योजनाओं के ईमेल अलर्ट प्राप्त करने के लिए अपने ईमेल से साइन इन करें।',
  citizenSignInTitle: 'नागरिक साइन-इन',
  citizenSignInSubtitle:
    'वन-टाइम सत्यापन कोड (OTP) प्राप्त करने के लिए अपना ईमेल पता दर्ज करें।',
  citizenAuthEmailLabel: 'ईमेल पता',
  citizenSendOtpBtn: 'सत्यापन कोड (OTP) भेजें',
  citizenOtpSentHint:
    'अपने ईमेल पर भेजा गया 6 से 8 अंकों का सत्यापन कोड दर्ज करें:',
  citizenOtpCodeLabel: 'सत्यापन कोड (6–8 अंक)',
  citizenVerifyOtpBtn: 'कोड सत्यापित करें और साइन इन करें',
  citizenUseAnotherEmailBtn: 'दूसरा ईमेल उपयोग करें',
  citizenSignOutBtn: 'साइन आउट',
  citizenPrefEmailLabel: 'अलर्ट ईमेल',
  citizenPrefLangLabel: 'पसंदीदा सूचना भाषा',
  citizenPrefDomainsLabel: 'पसंदीदा योजना विभाग',
  citizenPrefDomainsHint:
    'विशिष्ट विभाग चुनें या सभी विभागों के लिए खाली छोड़ दें।',
  citizenPrefLevelsLabel: 'सरकार के स्तर',
  citizenPrefEmailToggle: 'ईमेल सूचनाएं',
  citizenPrefSaveBtn: 'अलर्ट प्राथमिकताएं सहेजें',
  citizenPrefSavedMsg: 'आपकी अलर्ट प्राथमिकताएं सहेज ली गई हैं।',
  citizenPrefSavedToast: 'अलर्ट प्राथमिकताएं सहेजी गईं',
  citizenSignedInWelcomeToast: (email: string) =>
    `साइन इन हो गया! ${email} पर पंजीकरण पुष्टिकरण ईमेल भेज दिया गया है।`,
  citizenSignedInReturningToast: (email: string) =>
    `${email} के रूप में साइन इन किया गया।`,
  citizenPrefSaveErrorMsg:
    'अभी आपकी अलर्ट प्राथमिकताएं सहेजी नहीं जा सकीं। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
  citizenPrefLoadErrorMsg:
    'अभी आपकी सहेजी गई प्राथमिकताएं लोड नहीं हो सकीं। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
  citizenAuthUnavailableMsg:
    'नागरिक साइन-इन अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
  citizenAlertHistoryTitle: 'प्रेषित अलर्ट लॉग',
  citizenAlertHistoryEmpty:
    'आपके खाते पर अभी तक कोई योजना अलर्ट नहीं भेजा गया है।',
  citizenAlertStatusLabels: {
    sent: 'ईमेल अलर्ट भेजा गया',
    logged_provider_unconfigured: 'अलर्ट दर्ज किया गया (ईमेल वितरण लंबित)',
    failed: 'यह अलर्ट भेजा नहीं जा सका',
  },

  navSavedSchemes: 'सहेजी गई योजनाएं',
  saveSchemeBtn: 'योजना सहेजें',
  savedSchemeBtn: 'सहेजी गई',
  savedSchemesTitle: 'सहेजी गई योजनाएं और दस्तावेज़ तैयारी',
  savedSchemesSubtitle:
    'अपनी बुकमार्क की गई कल्याण योजनाओं की समीक्षा करें, आवश्यक दस्तावेज़ों को चिह्नित करें और प्रिंट-तैयार चेकलिस्ट बनाएं।',
  savedSchemesEmptyTitle: 'अभी तक कोई योजना सहेजी नहीं गई है',
  savedSchemesEmptyDesc:
    'आवश्यक दस्तावेज़ों की तुलना करने और प्रिंट करने योग्य चेकलिस्ट तैयार करने के लिए कैटलॉग, विभागों या पात्रता मूल्यांकनकर्ता से कोई भी योजना सहेजें।',
  browseDivisionsBtn: 'योजना विभाग देखें',
  removeSavedBtn: 'हटाएं',
  clearAllSavedBtn: 'सभी हटाएं',
  printChecklistBtn: 'चेकलिस्ट प्रिंट / सहेजें',
  printNowActionBtn: 'प्रिंट / PDF सहेजें',
  closePrintPreviewBtn: 'चेकलिस्ट पर लौटें',
  printViewTitle: 'दस्तावेज़ तैयारी और आवेदन चेकलिस्ट',
  printViewSubtitle: 'विधान सौधा — कर्नाटक एवं केंद्रीय कल्याण योजना सारांश',
  printGeneratedOn: 'तैयार करने की तिथि',
  printEligibilityStatusLabel: 'पात्रता स्थिति',
  printEligibilityNotChecked: 'अभी मूल्यांकन नहीं हुआ (पात्रता जांच उपयोग करें)',
  printCheckedDocsHeading: 'तैयार दस्तावेज़ (चिह्नित)',
  printRemainingDocsHeading: 'एकत्र करने हेतु शेष दस्तावेज़',
  printNoneDocs: 'कोई नहीं',
  printCenterNoteTitle: 'आधिकारिक पोर्टल एवं आवेदन केंद्र नोट',
  printCenterNoteBody:
    'ऊपर दिए गए आधिकारिक पोर्टल पर ऑनलाइन आवेदन करें या मूल दस्तावेज़ों और आधार से जुड़े बैंक पासबुक के साथ अपने नजदीकी ग्राम वन, कर्नाटक वन, बैंगलोर वन या सेवा सिंधु नागरिक सेवा केंद्र पर जाएं।',
  overallDocsReadinessLabel: (ready: number, total: number) =>
    `सहेजी गई योजनाओं में ${total} में से ${ready} दस्तावेज़ तैयार`,

  criterionStatusLabels: {
    passed: 'उत्तीर्ण',
    failed: 'असंगत',
    missing: 'जानकारी आवश्यक',
  },
  presetsAriaSuffix: 'प्रीसेट विकल्प',
  chatErrorFallback: 'अभी इस प्रश्न का उत्तर नहीं दिया जा सका।',
  citizenAuthEmailRequiredMsg: 'कृपया अपना ईमेल पता दर्ज करें।',
  citizenOtpInvalidMsg:
    'कृपया अपने ईमेल पर भेजा गया 6 से 8 अंकों का सत्यापन कोड दर्ज करें।',
  citizenSignOutErrorMsg: 'अभी साइन आउट नहीं हो सका। कृपया पुनः प्रयास करें।',
  citizenPrefInvalidEmailMsg: 'कृपया एक मान्य ईमेल पता दर्ज करें।',
  citizenPrefEmailRequiredMsg:
    'ईमेल अलर्ट सक्षम होने पर ईमेल पता आवश्यक है।',
  citizenPrefLevelRequiredMsg:
    'अलर्ट प्राप्त करने के लिए कम से कम एक योजना स्तर (राज्य या केंद्रीय) चुनें।',
  citizenPrefLoadingMsg: 'प्राथमिकताएं लोड हो रही हैं…',
  adminPasscodeTooShortMsg: 'एडमिन पासकोड कम से कम 8 वर्णों का होना चाहिए।',
  adminPasscodesMismatchMsg: 'पासकोड मेल नहीं खाते।',
  adminPasscodeRequiredMsg: 'कृपया एडमिन पासकोड दर्ज करें।',
  adminAuthFailedMsg: 'प्रमाणीकरण विफल रहा।',
  adminCheckingConfigMsg: 'एडमिन कॉन्फ़िगरेशन की जांच हो रही है…',
};

export const UI_TRANSLATIONS: Record<Language, UiDictionary> = {
  en: EN_DICT,
  kn: KN_DICT,
  hi: HI_DICT,
};

export function getLocalizedScheme(
  scheme: Scheme,
  language: Language,
): { name: string; summary: string; required_documents: string[] } {
  return localizeSchemeContent(scheme, language);
}
