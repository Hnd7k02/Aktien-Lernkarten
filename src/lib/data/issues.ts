/** Findings of the data checks (checkShape, validateData) and of `npm run data:update`. */

export type IssueLevel = 'error' | 'warning';

export interface Issue {
  /** `error` fails the tests and blocks data:update; `warning` is only reported. */
  level: IssueLevel;
  /** Where: company id plus field, e.g. "roche.rank", or "meta.fx.usdChf". */
  path: string;
  message: string;
}

export function error(path: string, message: string): Issue {
  return { level: 'error', path, message };
}

export function warning(path: string, message: string): Issue {
  return { level: 'warning', path, message };
}

export function errorsOf(issues: readonly Issue[]): Issue[] {
  return issues.filter((i) => i.level === 'error');
}

export function warningsOf(issues: readonly Issue[]): Issue[] {
  return issues.filter((i) => i.level === 'warning');
}

/** One line per issue, e.g. "Fehler · roche.rank: Rang 1 erwartet". */
export function formatIssue(issue: Issue): string {
  return `${issue.level === 'error' ? 'Fehler' : 'Warnung'} · ${issue.path}: ${issue.message}`;
}
