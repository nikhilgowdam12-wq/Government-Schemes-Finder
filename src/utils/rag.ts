import type {
  Language,
  NotificationChannel,
  SavedCitizenProfile,
  Scheme,
} from '../types/scheme.ts';
import {
  evaluateScheme,
  formatCriterionValue,
  normalizeProfile,
} from './evaluator.ts';
import { getLocalizedScheme } from './i18n.ts';

const STOPWORDS = new Set([
  'what',
  'which',
  'when',
  'where',
  'who',
  'how',
  'the',
  'for',
  'and',
  'with',
  'need',
  'needed',
  'required',
  'documents',
  'document',
  'scheme',
  'schemes',
  'does',
  'can',
  'are',
  'have',
  'get',
  'apply',
  'about',
  'karnataka',
  'india',
]);

const QUERY_SYNONYMS: Record<string, string[]> = {
  loan: ['subsidy', 'support', 'credit', 'enterprise', 'msme', 'farmer', 'kisan'],
  farmer: ['agriculture', 'raitha', 'krishi', 'kisan', 'land', 'crop', 'cultivator'],
  farming: ['agriculture', 'raitha', 'krishi', 'kisan', 'land', 'crop', 'farmer'],
  agriculture: ['farmer', 'raitha', 'krishi', 'kisan', 'land', 'rural'],
  health: ['hospital', 'medical', 'insurance', 'arogya', 'ayushman', 'niramaya'],
  medical: ['health', 'hospital', 'insurance', 'arogya', 'niramaya'],
  disability: ['pwd', 'differently', 'abled', 'udid', 'pension', 'niramaya'],
  pwd: ['disability', 'differently', 'abled', 'udid', 'pension', 'niramaya'],
  student: ['scholarship', 'education', 'matric', 'college', 'ssp'],
  scholarship: ['student', 'education', 'matric', 'ssp'],
  woman: ['women', 'female', 'gruha', 'lakshmi', 'household'],
  women: ['woman', 'female', 'gruha', 'lakshmi', 'household'],
  business: ['msme', 'enterprise', 'udyam', 'entrepreneur', 'artisan'],
  msme: ['enterprise', 'business', 'udyam', 'entrepreneur'],
};

export function tokenizeQuery(query: string): string[] {
  const rawTokens = query
    .toLowerCase()
    .split(/[\s,.;:!?()[\]{}"'\/\\-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));

  const expanded = new Set<string>(rawTokens);
  for (const token of rawTokens) {
    const syns = QUERY_SYNONYMS[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

export interface RetrievedScheme {
  scheme: Scheme;
  score: number;
  matchedTerms: string[];
}

export function retrieveRelevantSchemes(
  query: string,
  schemes: Scheme[],
  topK = 5,
): RetrievedScheme[] {
  const terms = tokenizeQuery(query);

  const scored: RetrievedScheme[] = schemes.map((scheme) => {
    const titleText = [
      scheme.name,
      scheme.translations?.kn?.name ?? '',
      scheme.translations?.hi?.name ?? '',
    ]
      .join(' ')
      .toLowerCase();

    const domainText = `${scheme.domain} ${scheme.level} ${scheme.state}`.toLowerCase();

    const bodyText = [
      scheme.summary,
      scheme.translations?.kn?.summary ?? '',
      scheme.translations?.hi?.summary ?? '',
      ...scheme.required_documents,
      ...(scheme.translations?.kn?.required_documents ?? []),
      ...(scheme.translations?.hi?.required_documents ?? []),
      ...scheme.criteria.map(
        (c) => `${c.field} ${c.operator} ${formatCriterionValue(c.value)} ${c.clause_ref}`,
      ),
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    const matchedTerms: string[] = [];

    for (const term of terms) {
      let termMatched = false;
      if (titleText.includes(term)) {
        score += 4;
        termMatched = true;
      }
      if (domainText.includes(term)) {
        score += 3;
        termMatched = true;
      }
      if (bodyText.includes(term)) {
        score += 1.5;
        termMatched = true;
      }
      if (termMatched) {
        matchedTerms.push(term);
      }
    }

    return { scheme, score, matchedTerms };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.min(topK, scored.length));
}

export function buildRagPromptContext(
  retrieved: RetrievedScheme[],
  language: Language,
): string {
  return retrieved
    .map(({ scheme }) => {
      const localized = getLocalizedScheme(scheme, language);
      const criteriaLines = scheme.criteria
        .map(
          (c) =>
            `  - ${c.field} ${c.operator} ${formatCriterionValue(c.value)} [${c.clause_ref}]`,
        )
        .join('\n');

      return [
        `[SCHEME ID: ${scheme.id}]`,
        `English Name: ${scheme.name}`,
        `Localized Name (${language}): ${localized.name}`,
        `Level: ${scheme.level} | State: ${scheme.state} | Domain: ${scheme.domain}`,
        `Summary: ${localized.summary}`,
        `Required Documents: ${localized.required_documents.join('; ')}`,
        `Eligibility Criteria:\n${criteriaLines || '  - None specified'}`,
        `Official Portal: ${scheme.official_url}`,
      ].join('\n');
    })
    .join('\n\n---\n\n');
}

export interface ProfileNotificationMatch {
  profile: SavedCitizenProfile;
  channel: NotificationChannel;
}

export function findMatchingProfilesForScheme(
  scheme: Scheme,
  profiles: SavedCitizenProfile[],
): ProfileNotificationMatch[] {
  const matches: ProfileNotificationMatch[] = [];

  for (const saved of profiles) {
    if (!saved.notifyEmail && !saved.notifyBrowser) continue;

    const normalized = normalizeProfile(saved.profile);
    const evaluation = evaluateScheme(scheme, normalized);
    if (evaluation.verdict !== 'eligible') continue;

    const channel: NotificationChannel =
      saved.notifyEmail && saved.notifyBrowser
        ? 'both'
        : saved.notifyEmail
          ? 'email'
          : 'browser';

    matches.push({ profile: saved, channel });
  }

  return matches;
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
