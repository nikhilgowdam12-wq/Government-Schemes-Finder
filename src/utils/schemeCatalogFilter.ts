import type { Scheme, SchemeLevel } from '../types/scheme.ts';

export type GovernmentLevelFilter = 'all' | SchemeLevel;

export type CitizenGroupFilter =
  | 'all'
  | 'health'
  | 'students'
  | 'women'
  | 'farmers'
  | 'disability'
  | 'msme';

export interface CatalogStats {
  totalSchemes: number;
  stateSchemes: number;
  centralSchemes: number;
  divisionsCount: number;
}

export interface CatalogFilterCriteria {
  division: string;
  level: GovernmentLevelFilter;
  citizenGroup: CitizenGroupFilter;
  query: string;
}

export function computeCatalogStats(schemes: Scheme[]): CatalogStats {
  let stateSchemes = 0;
  let centralSchemes = 0;
  const divisionSet = new Set<string>();

  for (const s of schemes) {
    if (s.level === 'state') {
      stateSchemes += 1;
    } else if (s.level === 'central') {
      centralSchemes += 1;
    }
    const domain = typeof s.domain === 'string' ? s.domain.trim() : '';
    if (domain) {
      divisionSet.add(domain);
    }
  }

  return {
    totalSchemes: schemes.length,
    stateSchemes,
    centralSchemes,
    divisionsCount: divisionSet.size,
  };
}

export function getRecentSchemes(schemes: Scheme[], count = 3): Scheme[] {
  if (count <= 0 || schemes.length === 0) return [];
  const indexed = schemes.map((scheme, idx) => {
    const parsed = scheme.updated_at ? Date.parse(scheme.updated_at) : NaN;
    return {
      scheme,
      idx,
      ts: Number.isFinite(parsed) ? parsed : null,
    };
  });

  indexed.sort((a, b) => {
    if (a.ts !== null && b.ts !== null && b.ts !== a.ts) {
      return b.ts - a.ts;
    }
    if (a.ts !== null && b.ts === null) return -1;
    if (a.ts === null && b.ts !== null) return 1;
    return a.idx - b.idx;
  });

  return indexed.slice(0, count).map((entry) => entry.scheme);
}

function buildSchemeSearchHaystack(scheme: Scheme): string {
  const parts: string[] = [
    scheme.id,
    scheme.name,
    scheme.summary,
    scheme.domain,
    scheme.state,
    scheme.level === 'state' ? 'karnataka state' : 'central union',
    ...scheme.required_documents,
    ...scheme.criteria.map((c) => `${c.field} ${c.clause_ref}`),
  ];

  if (scheme.translations?.kn) {
    if (scheme.translations.kn.name) parts.push(scheme.translations.kn.name);
    if (scheme.translations.kn.summary) parts.push(scheme.translations.kn.summary);
    if (Array.isArray(scheme.translations.kn.required_documents)) {
      parts.push(...scheme.translations.kn.required_documents);
    }
  }

  if (scheme.translations?.hi) {
    if (scheme.translations.hi.name) parts.push(scheme.translations.hi.name);
    if (scheme.translations.hi.summary) parts.push(scheme.translations.hi.summary);
    if (Array.isArray(scheme.translations.hi.required_documents)) {
      parts.push(...scheme.translations.hi.required_documents);
    }
  }

  return parts.join(' ').toLowerCase().replace(/(\d),(?=\d)/g, '$1');
}

export function matchesSearchQuery(scheme: Scheme, query: string): boolean {
  const trimmed = query.trim().toLowerCase().replace(/(\d),(?=\d)/g, '$1');
  if (!trimmed) return true;
  const terms = trimmed.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = buildSchemeSearchHaystack(scheme);
  return terms.every((term) => haystack.includes(term));
}

export function matchesCitizenGroup(
  scheme: Scheme,
  group: CitizenGroupFilter,
): boolean {
  if (group === 'all') return true;

  const domain = (scheme.domain || '').toLowerCase();
  const text = `${scheme.name} ${scheme.summary} ${scheme.id}`.toLowerCase();
  const criteria = scheme.criteria || [];

  switch (group) {
    case 'health': {
      if (domain.includes('health')) return true;
      return /\b(health|hospital|hospitalization|medical|cardiac|heart|ayushman|arogya|swasthya|niramaya|jan aushadhi|health insurance|medical insurance)\b/i.test(
        text,
      );
    }

    case 'students': {
      if (domain.includes('education') || domain.includes('scholarship')) {
        return true;
      }
      if (
        criteria.some(
          (c) =>
            c.field === 'is_student' &&
            ((c.operator === 'eq' && c.value === true) ||
              (c.operator === 'ne' && c.value === false)),
        )
      ) {
        return true;
      }
      return /\b(student|students|scholarship|post-matric|vidyasiri|vidya nidhi|ssp)\b/i.test(
        text,
      );
    }

    case 'women': {
      if (domain.includes('women')) return true;
      if (
        criteria.some(
          (c) =>
            c.field === 'gender' &&
            (c.value === 'female' ||
              (Array.isArray(c.value) &&
                c.value.some((v) => String(v).toLowerCase() === 'female'))),
        )
      ) {
        return true;
      }
      return /\b(woman|women|female|maternity|lactating|mother|matru|gruha lakshmi|shakti|udyogini)\b/i.test(
        text,
      );
    }

    case 'farmers': {
      if (domain.includes('agriculture') || domain.includes('rural')) {
        return true;
      }
      if (
        criteria.some(
          (c) =>
            c.field === 'land_acres' ||
            (c.field === 'occupation' &&
              (Array.isArray(c.value)
                ? c.value.some((v) =>
                    /farmer|cultivator|agricult/i.test(String(v)),
                  )
                : /farmer|cultivator|agricult/i.test(String(c.value)))),
        )
      ) {
        return true;
      }
      return /\b(farmer|farmers|kisan|krishi|raitha|crop|irrigation|fasal|ganga kalyana|landholding)\b/i.test(
        text,
      );
    }

    case 'disability': {
      if (domain.includes('disability')) return true;
      if (
        criteria.some(
          (c) => c.field === 'has_disability' && c.value === true,
        )
      ) {
        return true;
      }
      return /\b(disability|disabilities|pwd|udid|differently abled|niramaya|adip|divyang|benchmark)\b/i.test(
        text,
      );
    }

    case 'msme': {
      if (domain.includes('msme') || domain.includes('entrepreneur')) {
        return true;
      }
      if (
        criteria.some(
          (c) =>
            c.field === 'occupation' &&
            (Array.isArray(c.value)
              ? c.value.some((v) =>
                  /entrepreneur|artisan|msme|business|self-employed/i.test(
                    String(v),
                  ),
                )
              : /entrepreneur|artisan|msme|business|self-employed/i.test(
                  String(c.value),
                )),
        )
      ) {
        return true;
      }
      return /\b(msme|entrepreneur|entrepreneurship|udyam|mudra|vishwakarma|artisan|micro-enterprise|enterprise)\b/i.test(
        text,
      );
    }

    default:
      return true;
  }
}

export function getHighlightedDivisionForCitizenGroup(
  group: CitizenGroupFilter,
): string | null {
  switch (group) {
    case 'health':
      return 'Health';
    case 'disability':
      return 'Disability';
    case 'women':
      return 'Women & Child Welfare';
    case 'farmers':
      return 'Agriculture & Rural Development';
    case 'students':
      return 'Education & Scholarships';
    case 'msme':
      return 'MSME/Entrepreneurship';
    default:
      return null;
  }
}

export interface DivisionSummary {
  division: string;
  count: number;
  stateCount: number;
  centralCount: number;
}

export function getDivisionSummaries(
  schemes: Scheme[],
  divisions: string[],
): DivisionSummary[] {
  return divisions.map((division) => {
    let count = 0;
    let stateCount = 0;
    let centralCount = 0;
    for (const s of schemes) {
      if (s.domain === division) {
        count += 1;
        if (s.level === 'state') stateCount += 1;
        else if (s.level === 'central') centralCount += 1;
      }
    }
    return { division, count, stateCount, centralCount };
  });
}

export function prioritizeDivisionSummaries(
  summaries: DivisionSummary[],
  prioritizedDivision: string | null,
): DivisionSummary[] {
  if (!prioritizedDivision) return summaries;
  const idx = summaries.findIndex((d) => d.division === prioritizedDivision);
  if (idx <= 0) return summaries;
  return [
    summaries[idx],
    ...summaries.slice(0, idx),
    ...summaries.slice(idx + 1),
  ];
}

export function filterCatalogSchemes(
  schemes: Scheme[],
  criteria: CatalogFilterCriteria,
): Scheme[] {
  return schemes.filter((scheme) => {
    if (criteria.division !== 'ALL' && scheme.domain !== criteria.division) {
      return false;
    }
    if (criteria.level !== 'all' && scheme.level !== criteria.level) {
      return false;
    }
    if (!matchesCitizenGroup(scheme, criteria.citizenGroup)) {
      return false;
    }
    if (!matchesSearchQuery(scheme, criteria.query)) {
      return false;
    }
    return true;
  });
}
