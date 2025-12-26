/**
 * Heuristics Module - UX Rules Engine
 * 
 * Responsibilities:
 * - Apply UX design principles and heuristics (Nielsen's 10, etc.)
 * - Evaluate UI against accessibility standards (WCAG)
 * - Check for common UX issues (contrast, spacing, hierarchy)
 * - Score UI elements based on established design rules
 * - Generate structured findings for critique generation
 */

export { evaluateUX } from './evaluateUX';
export type { UXEvaluationResult, Verdict, Severity, RegressionReport } from './evaluateUX';

