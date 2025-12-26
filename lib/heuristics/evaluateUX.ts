/**
 * UX Heuristic Evaluation Engine
 * 
 * Rule-based evaluation of UI designs based on vision analysis output.
 * Applies UX principles, accessibility standards, and modern design patterns.
 */

import type { UIVisionInsights } from '../vision/analyzeImage';

/**
 * Verdict types based on evaluation scores
 */
export type Verdict = 'blocker' | 'high-risk' | 'acceptable' | 'excellent';

/**
 * Severity levels mapped from verdict
 */
export type Severity = 'critical' | 'high' | 'medium' | 'low';

/**
 * Regression comparison report for comparing current evaluation against a baseline
 */
export type RegressionReport = {
  accessibilityDelta?: number;
  cognitiveLoadDelta?: number;
  visualHierarchyDelta?: number;
  modernUIDelta?: number;
  anyCriticalDrop: boolean; // true if any delta < -10
};

/**
 * Output structure for UX evaluation
 */
export interface UXEvaluationResult {
  accessibilityIssues: string[];
  cognitiveLoadIssues: string[];
  visualHierarchyIssues: string[];
  modernUIIssues: string[];
  scores: {
    accessibility: number; // 0-100
    cognitiveLoad: number; // 0-100
    visualHierarchy: number; // 0-100
    modernUI: number; // 0-100
  };
  verdict: Verdict;
  severity: Severity;
  regressionReport?: RegressionReport;
}

/**
 * Rule configuration for threshold-based evaluations
 */
interface RuleThresholds {
  // Accessibility thresholds
  contrastScoreThreshold: number; // Below this = accessibility issue
  minContrastScore: number; // Minimum acceptable contrast score
  
  // Cognitive load thresholds
  textDensityLowThreshold: number; // Below this = too sparse (confusing)
  textDensityHighThreshold: number; // Above this = too dense (overwhelming)
  
  // Visual hierarchy thresholds
  primaryCTAVisibilityThreshold: number; // Below this = hierarchy issue
  fontSizeVarianceLowThreshold: number; // Below this = poor hierarchy
  spacingConsistencyThreshold: number; // Below this = hierarchy issue
  
  // Modern UI thresholds
  minSpacingScore: number; // Minimum for modern spacing
  minFontSizeVarianceScore: number; // Minimum for modern typography
}

/**
 * Default rule thresholds
 */
const DEFAULT_THRESHOLDS: RuleThresholds = {
  // Accessibility: WCAG AA requires 4.5:1 contrast for normal text
  contrastScoreThreshold: 7.0, // Score below 7 indicates contrast issues
  minContrastScore: 4.5, // Minimum acceptable score
  
  // Cognitive load: Optimal text density is balanced
  textDensityLowThreshold: 4.0, // Too sparse (below 4)
  textDensityHighThreshold: 6.0, // Too dense (above 6, but scores are inverted: higher = better)
  
  // Visual hierarchy: Primary CTA should be highly visible
  primaryCTAVisibilityThreshold: 7.0, // Below 7 = not prominent enough
  fontSizeVarianceLowThreshold: 6.0, // Below 6 = poor typography hierarchy
  spacingConsistencyThreshold: 7.0, // Below 7 = inconsistent spacing
  
  // Modern UI: Requires good spacing and typography
  minSpacingScore: 7.0, // Modern UIs have consistent spacing
  minFontSizeVarianceScore: 7.0, // Modern UIs have clear typography hierarchy
};

/**
 * Evaluates accessibility based on contrast and other accessibility factors
 */
function evaluateAccessibility(
  insights: UIVisionInsights,
  thresholds: RuleThresholds
): { issues: string[]; score: number } {
  const issues: string[] = [];
  let penalty = 0;
  
  // Rule: Low contrast → accessibility issue
  if (insights.contrastIssues.score < thresholds.contrastScoreThreshold) {
    const severity = insights.contrastIssues.score < thresholds.minContrastScore ? 'critical' : 'moderate';
    issues.push(
      `${severity === 'critical' ? 'Critical' : 'Moderate'} contrast issues detected (score: ${insights.contrastIssues.score.toFixed(1)}/10)`
    );
    
    // Add specific contrast issues
    if (insights.contrastIssues.issues && insights.contrastIssues.issues.length > 0) {
      insights.contrastIssues.issues.forEach(issue => {
        issues.push(`  - ${issue}`);
      });
    }
    
    // Add affected elements if available
    if (insights.contrastIssues.affectedElements && insights.contrastIssues.affectedElements.length > 0) {
      issues.push(`  Affected elements: ${insights.contrastIssues.affectedElements.join(', ')}`);
    }
    
    penalty = (thresholds.contrastScoreThreshold - insights.contrastIssues.score) * 10;
  }
  
  // Calculate accessibility score (0-100)
  // Base score from contrast (0-100 scale)
  const baseScore = insights.contrastIssues.score * 10;
  const finalScore = Math.max(0, Math.min(100, baseScore - penalty));
  
  return { issues, score: Math.round(finalScore) };
}

/**
 * Evaluates cognitive load based on text density and information architecture
 */
function evaluateCognitiveLoad(
  insights: UIVisionInsights,
  thresholds: RuleThresholds
): { issues: string[]; score: number } {
  const issues: string[] = [];
  let penalty = 0;
  
  // Rule: High text density → cognitive load penalty
  // Note: Lower textDensity.score means higher density (more text, less whitespace)
  if (insights.textDensity.score < thresholds.textDensityHighThreshold) {
    const densityLevel = insights.textDensity.score < thresholds.textDensityLowThreshold ? 'very high' : 'high';
    issues.push(
      `${densityLevel === 'very high' ? 'Very high' : 'High'} text density detected (score: ${insights.textDensity.score.toFixed(1)}/10)`
    );
    issues.push('  - Too much text relative to whitespace increases cognitive load');
    issues.push('  - Users may feel overwhelmed and skip important information');
    
    if (insights.textDensity.issues && insights.textDensity.issues.length > 0) {
      insights.textDensity.issues.forEach(issue => {
        issues.push(`  - ${issue}`);
      });
    }
    
    penalty = (thresholds.textDensityHighThreshold - insights.textDensity.score) * 8;
  }
  
  // Rule: Too sparse text density can also be confusing
  if (insights.textDensity.score > 9.0) {
    issues.push('Text density is very low - may lack sufficient context or guidance');
    penalty += 5;
  }
  
  // Calculate cognitive load score (0-100)
  // Higher textDensity.score = better (less cognitive load)
  // Invert: lower density score = higher cognitive load
  const baseScore = insights.textDensity.score * 10;
  const finalScore = Math.max(0, Math.min(100, baseScore - penalty));
  
  return { issues, score: Math.round(finalScore) };
}

/**
 * Evaluates visual hierarchy based on CTA visibility, typography, and spacing
 */
function evaluateVisualHierarchy(
  insights: UIVisionInsights,
  thresholds: RuleThresholds
): { issues: string[]; score: number } {
  const issues: string[] = [];
  let penalty = 0;
  
  // Rule: Hidden primary CTA → hierarchy issue
  if (insights.primaryCTAVisibility.score < thresholds.primaryCTAVisibilityThreshold) {
    const severity = !insights.primaryCTAVisibility.isVisible ? 'critical' : 'moderate';
    issues.push(
      `${severity === 'critical' ? 'Critical' : 'Moderate'} primary CTA visibility issue (score: ${insights.primaryCTAVisibility.score.toFixed(1)}/10)`
    );
    
    if (!insights.primaryCTAVisibility.isVisible) {
      issues.push('  - Primary call-to-action is not clearly visible');
      issues.push('  - Users may struggle to identify the main action');
    } else {
      issues.push('  - Primary CTA could be more prominent');
    }
    
    if (insights.primaryCTAVisibility.recommendations && insights.primaryCTAVisibility.recommendations.length > 0) {
      insights.primaryCTAVisibility.recommendations.forEach(rec => {
        issues.push(`  - ${rec}`);
      });
    }
    
    penalty = (thresholds.primaryCTAVisibilityThreshold - insights.primaryCTAVisibility.score) * 10;
  }
  
  // Rule: Poor font size variance → hierarchy issue
  if (insights.fontSizeVariance.score < thresholds.fontSizeVarianceLowThreshold) {
    issues.push(`Poor typography hierarchy (score: ${insights.fontSizeVariance.score.toFixed(1)}/10)`);
    issues.push(`  - Font size variance level: ${insights.fontSizeVariance.varianceLevel}`);
    
    if (insights.fontSizeVariance.varianceLevel === 'low') {
      issues.push('  - Text sizes are too uniform, making hierarchy unclear');
    } else if (insights.fontSizeVariance.varianceLevel === 'high') {
      issues.push('  - Too much variance in font sizes creates visual chaos');
    }
    
    if (insights.fontSizeVariance.recommendations && insights.fontSizeVariance.recommendations.length > 0) {
      insights.fontSizeVariance.recommendations.forEach(rec => {
        issues.push(`  - ${rec}`);
      });
    }
    
    penalty += (thresholds.fontSizeVarianceLowThreshold - insights.fontSizeVariance.score) * 5;
  }
  
  // Rule: Inconsistent spacing → hierarchy issue
  if (insights.spacingConsistency.score < thresholds.spacingConsistencyThreshold) {
    issues.push(`Inconsistent spacing patterns (score: ${insights.spacingConsistency.score.toFixed(1)}/10)`);
    issues.push('  - Inconsistent spacing disrupts visual flow and hierarchy');
    
    if (insights.spacingConsistency.inconsistencies && insights.spacingConsistency.inconsistencies.length > 0) {
      insights.spacingConsistency.inconsistencies.forEach(inc => {
        issues.push(`  - ${inc}`);
      });
    }
    
    penalty += (thresholds.spacingConsistencyThreshold - insights.spacingConsistency.score) * 5;
  }
  
  // Calculate visual hierarchy score (0-100)
  // Average of CTA visibility, typography, and spacing (weighted)
  const ctaWeight = 0.4;
  const typographyWeight = 0.35;
  const spacingWeight = 0.25;
  
  const weightedScore =
    insights.primaryCTAVisibility.score * 10 * ctaWeight +
    insights.fontSizeVariance.score * 10 * typographyWeight +
    insights.spacingConsistency.score * 10 * spacingWeight;
  
  const finalScore = Math.max(0, Math.min(100, weightedScore - penalty));
  
  return { issues, score: Math.round(finalScore) };
}

/**
 * Evaluates modern UI patterns based on spacing, typography, and design trends
 */
function evaluateModernUI(
  insights: UIVisionInsights,
  thresholds: RuleThresholds
): { issues: string[]; score: number } {
  const issues: string[] = [];
  let penalty = 0;
  
  // Rule: Insufficient spacing → not modern
  if (insights.spacingConsistency.score < thresholds.minSpacingScore) {
    issues.push(`Spacing does not meet modern UI standards (score: ${insights.spacingConsistency.score.toFixed(1)}/10)`);
    issues.push('  - Modern UIs use generous, consistent spacing');
    issues.push('  - Inconsistent spacing patterns feel dated');
    
    if (insights.spacingConsistency.inconsistencies && insights.spacingConsistency.inconsistencies.length > 0) {
      issues.push(`  - Found ${insights.spacingConsistency.inconsistencies.length} spacing inconsistency(ies)`);
    }
    
    penalty = (thresholds.minSpacingScore - insights.spacingConsistency.score) * 8;
  }
  
  // Rule: Poor typography hierarchy → not modern
  if (insights.fontSizeVariance.score < thresholds.minFontSizeVarianceScore) {
    issues.push(`Typography hierarchy does not meet modern standards (score: ${insights.fontSizeVariance.score.toFixed(1)}/10)`);
    issues.push('  - Modern UIs use clear, well-defined typography scales');
    
    if (insights.fontSizeVariance.varianceLevel === 'low') {
      issues.push('  - Font sizes are too uniform - lacks modern typographic rhythm');
    }
    
    if (insights.fontSizeVariance.recommendations && insights.fontSizeVariance.recommendations.length > 0) {
      issues.push(`  - Consider: ${insights.fontSizeVariance.recommendations[0]}`);
    }
    
    penalty += (thresholds.minFontSizeVarianceScore - insights.fontSizeVariance.score) * 7;
  }
  
  // Rule: Poor contrast → not modern (modern UIs prioritize accessibility)
  if (insights.contrastIssues.score < 7.5) {
    issues.push('Contrast issues detract from modern aesthetic');
    issues.push('  - Modern UIs prioritize both aesthetics and accessibility');
    penalty += 5;
  }
  
  // Rule: CTA visibility → modern UIs make actions clear
  if (insights.primaryCTAVisibility.score < 7.5) {
    issues.push('Primary action clarity could be improved for modern UX');
    penalty += 3;
  }
  
  // Calculate modern UI score (0-100)
  // Average of spacing, typography, contrast, and CTA (equal weights)
  const baseScore =
    (insights.spacingConsistency.score * 10 * 0.3 +
     insights.fontSizeVariance.score * 10 * 0.3 +
     insights.contrastIssues.score * 10 * 0.2 +
     insights.primaryCTAVisibility.score * 10 * 0.2);
  
  const finalScore = Math.max(0, Math.min(100, baseScore - penalty));
  
  return { issues, score: Math.round(finalScore) };
}

/**
 * Calculates verdict based on evaluation scores
 * 
 * Rules:
 * - 'blocker': critical accessibility failures (< 50) or visual hierarchy < 50
 * - 'high-risk': accessibility or visual hierarchy between 50-69
 * - 'acceptable': scores 70-84
 * - 'excellent': scores 85+
 */
function calculateVerdict(scores: {
  accessibility: number;
  cognitiveLoad: number;
  visualHierarchy: number;
  modernUI: number;
}): Verdict {
  const { accessibility, visualHierarchy } = scores;
  
  // Blocker: critical accessibility failures or visual hierarchy < 50
  if (accessibility < 50 || visualHierarchy < 50) {
    return 'blocker';
  }
  
  // High-risk: accessibility or visual hierarchy between 50-69
  if ((accessibility >= 50 && accessibility < 70) || (visualHierarchy >= 50 && visualHierarchy < 70)) {
    return 'high-risk';
  }
  
  // Excellent: all scores 85+
  const allScores = [scores.accessibility, scores.cognitiveLoad, scores.visualHierarchy, scores.modernUI];
  if (allScores.every(score => score >= 85)) {
    return 'excellent';
  }
  
  // Acceptable: scores 70-84 (default for scores in this range)
  return 'acceptable';
}

/**
 * Maps verdict to severity level
 */
function mapVerdictToSeverity(verdict: Verdict): Severity {
  const severityMap: Record<Verdict, Severity> = {
    blocker: 'critical',
    'high-risk': 'high',
    acceptable: 'medium',
    excellent: 'low',
  };
  
  return severityMap[verdict];
}

/**
 * Calculates regression report comparing current scores against previous evaluation
 */
function calculateRegressionReport(
  currentScores: {
    accessibility: number;
    cognitiveLoad: number;
    visualHierarchy: number;
    modernUI: number;
  },
  previousScores: {
    accessibility: number;
    cognitiveLoad: number;
    visualHierarchy: number;
    modernUI: number;
  }
): RegressionReport {
  const accessibilityDelta = currentScores.accessibility - previousScores.accessibility;
  const cognitiveLoadDelta = currentScores.cognitiveLoad - previousScores.cognitiveLoad;
  const visualHierarchyDelta = currentScores.visualHierarchy - previousScores.visualHierarchy;
  const modernUIDelta = currentScores.modernUI - previousScores.modernUI;

  const anyCriticalDrop =
    accessibilityDelta < -10 ||
    cognitiveLoadDelta < -10 ||
    visualHierarchyDelta < -10 ||
    modernUIDelta < -10;

  return {
    accessibilityDelta,
    cognitiveLoadDelta,
    visualHierarchyDelta,
    modernUIDelta,
    anyCriticalDrop,
  };
}

/**
 * Main evaluation function that applies all heuristic rules
 * 
 * @param visionInsights - Output from vision analysis
 * @param customThresholds - Optional custom thresholds (uses defaults if not provided)
 * @param previousEvaluation - Optional previous evaluation result for regression comparison
 * @returns UXEvaluationResult with issues, scores, verdict, severity, and optional regression report
 * 
 * @example
 * ```ts
 * const visionOutput = await analyzeImage(imageBuffer);
 * const evaluation = evaluateUX(visionOutput);
 * console.log(evaluation.scores.accessibility);
 * console.log(evaluation.accessibilityIssues);
 * console.log(evaluation.verdict); // 'blocker' | 'high-risk' | 'acceptable' | 'excellent'
 * console.log(evaluation.severity); // 'critical' | 'high' | 'medium' | 'low'
 * ```
 * 
 * @example
 * ```ts
 * // Compare against previous evaluation
 * const previousEvaluation = await getPreviousEvaluation();
 * const currentEvaluation = evaluateUX(visionOutput, undefined, previousEvaluation);
 * if (currentEvaluation.regressionReport?.anyCriticalDrop) {
 *   console.log('Critical regression detected!');
 *   console.log(`Accessibility delta: ${currentEvaluation.regressionReport.accessibilityDelta}`);
 * }
 * ```
 */
export function evaluateUX(
  visionInsights: UIVisionInsights,
  customThresholds?: Partial<RuleThresholds>,
  previousEvaluation?: UXEvaluationResult
): UXEvaluationResult {
  // Merge custom thresholds with defaults
  const thresholds: RuleThresholds = {
    ...DEFAULT_THRESHOLDS,
    ...customThresholds,
  };
  
  // Evaluate each dimension
  const accessibility = evaluateAccessibility(visionInsights, thresholds);
  const cognitiveLoad = evaluateCognitiveLoad(visionInsights, thresholds);
  const visualHierarchy = evaluateVisualHierarchy(visionInsights, thresholds);
  const modernUI = evaluateModernUI(visionInsights, thresholds);
  
  const scores = {
    accessibility: accessibility.score,
    cognitiveLoad: cognitiveLoad.score,
    visualHierarchy: visualHierarchy.score,
    modernUI: modernUI.score,
  };
  
  const verdict = calculateVerdict(scores);
  const severity = mapVerdictToSeverity(verdict);

  // Calculate regression report if previous evaluation is provided
  const regressionReport = previousEvaluation
    ? calculateRegressionReport(scores, previousEvaluation.scores)
    : undefined;
  
  return {
    accessibilityIssues: accessibility.issues,
    cognitiveLoadIssues: cognitiveLoad.issues,
    visualHierarchyIssues: visualHierarchy.issues,
    modernUIIssues: modernUI.issues,
    scores,
    verdict,
    severity,
    regressionReport,
  };
}

