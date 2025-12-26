/**
 * LLM Critique Generator
 * 
 * Generates human-readable UX critiques from heuristic evaluation results.
 * Uses LLM to provide contextual, actionable feedback tailored to the platform.
 */

import type { UXEvaluationResult } from '../heuristics/evaluateUX';
import type { UIVisionInsights } from '../vision/analyzeImage';

export type Platform = 'web' | 'ios' | 'android';

/**
 * Output structure for UX critique
 */
export interface UXCritique {
  summary: string; // Short summary (1-2 sentences)
  critique: string; // Human-readable UX critique
  actionableSteps: string[]; // Specific, actionable improvement steps
  strengths?: string[]; // What the design does well
  criticalIssues?: string[]; // Most critical issues that need immediate attention
}

/**
 * Generates a UX critique from heuristic evaluation results
 * 
 * @param evaluationResult - The heuristic evaluation result with issues and scores
 * @param platform - The target platform (web, ios, or android)
 * @param visionInsights - Optional vision analysis insights for more contextual feedback
 * @returns A structured UX critique with summary, detailed critique, and actionable steps
 */
export async function generateCritique(
  evaluationResult: UXEvaluationResult,
  platform: Platform,
  visionInsights?: UIVisionInsights
): Promise<UXCritique> {
  const prompt = buildPrompt(evaluationResult, platform, visionInsights);
  
  // Call OpenAI API to generate critique
  const llmResponse = await callOpenAI(prompt);
  
  return parseLLMResponse(llmResponse);
}

/**
 * Builds the full prompt for GPT-4o
 * 
 * This prompt is designed to:
 * - Act as a senior UX designer with strong opinions and real-world experience
 * - Avoid generic advice by referencing specific detected issues and vision insights
 * - Provide actionable, platform-specific recommendations
 * - Be conversational, human-readable, and direct in feedback style
 * - Include vision insights for more contextual and specific feedback
 */
function buildPrompt(
  evaluationResult: UXEvaluationResult,
  platform: Platform,
  visionInsights?: UIVisionInsights
): string {
  const platformGuidelines = {
    web: 'WCAG 2.1 AA standards, modern web design patterns, and responsive design principles',
    ios: 'Apple Human Interface Guidelines (HIG), iOS design patterns, and iOS accessibility standards',
    android: 'Material Design 3 guidelines, Android accessibility standards, and Material You principles',
  };

  const allIssues = [
    ...evaluationResult.accessibilityIssues,
    ...evaluationResult.cognitiveLoadIssues,
    ...evaluationResult.visualHierarchyIssues,
    ...evaluationResult.modernUIIssues,
  ];

  // Build vision insights section if available
  let visionContext = '';
  if (visionInsights) {
    visionContext = `

## Visual Analysis Details

The UI was analyzed using computer vision. Here's what was actually observed:

**Text Density Analysis:**
- Score: ${visionInsights.textDensity.score}/10
- ${visionInsights.textDensity.description}
${visionInsights.textDensity.issues && visionInsights.textDensity.issues.length > 0
  ? `- Specific issues: ${visionInsights.textDensity.issues.join('; ')}`
  : ''}

**Contrast Analysis:**
- Score: ${visionInsights.contrastIssues.score}/10
- ${visionInsights.contrastIssues.description}
${visionInsights.contrastIssues.issues && visionInsights.contrastIssues.issues.length > 0
  ? `- Specific contrast problems: ${visionInsights.contrastIssues.issues.join('; ')}`
  : ''}
${visionInsights.contrastIssues.affectedElements && visionInsights.contrastIssues.affectedElements.length > 0
  ? `- Affected UI elements: ${visionInsights.contrastIssues.affectedElements.join(', ')}`
  : ''}

**Primary CTA Visibility:**
- Score: ${visionInsights.primaryCTAVisibility.score}/10
- Visible: ${visionInsights.primaryCTAVisibility.isVisible ? 'Yes' : 'No'}
- ${visionInsights.primaryCTAVisibility.description}
${visionInsights.primaryCTAVisibility.recommendations && visionInsights.primaryCTAVisibility.recommendations.length > 0
  ? `- Recommendations: ${visionInsights.primaryCTAVisibility.recommendations.join('; ')}`
  : ''}

**Spacing Consistency:**
- Score: ${visionInsights.spacingConsistency.score}/10
- ${visionInsights.spacingConsistency.description}
${visionInsights.spacingConsistency.inconsistencies && visionInsights.spacingConsistency.inconsistencies.length > 0
  ? `- Inconsistencies found: ${visionInsights.spacingConsistency.inconsistencies.join('; ')}`
  : ''}

**Typography Hierarchy:**
- Score: ${visionInsights.fontSizeVariance.score}/10
- Variance level: ${visionInsights.fontSizeVariance.varianceLevel}
- ${visionInsights.fontSizeVariance.description}
${visionInsights.fontSizeVariance.recommendations && visionInsights.fontSizeVariance.recommendations.length > 0
  ? `- Typography recommendations: ${visionInsights.fontSizeVariance.recommendations.join('; ')}`
  : ''}
`;
  }

  return `You are Sarah Chen, a senior UX designer with 18 years of experience who has worked at companies like Apple, Google, and Airbnb. You're known for your brutally honest, yet constructive feedback. You don't mince words, but you always explain the "why" behind your critiques. You've seen thousands of designs and can spot problems immediately.

You've just reviewed a ${platform} UI design that has been analyzed using both computer vision and heuristic evaluation. Your task is to write a critique that feels like you're sitting across from the designer, giving them real, actionable feedback.

**Your critique style should be:**
- Conversational and human - write like you're talking to a colleague, not a robot
- Specific and contextual - reference what was actually seen in the design
- Direct but respectful - call out problems clearly without being condescending
- Educational - explain why issues matter and their real-world impact
- Balanced - acknowledge what's working well, not just problems
- Platform-aware - speak to ${platform} design standards (${platformGuidelines[platform]})

## Evaluation Results

**Overall Scores (out of 100):**
- Accessibility: ${evaluationResult.scores.accessibility}/100 ${evaluationResult.scores.accessibility < 60 ? '⚠️ Critical' : evaluationResult.scores.accessibility < 80 ? '⚠️ Needs improvement' : '✓ Good'}
- Cognitive Load: ${evaluationResult.scores.cognitiveLoad}/100 ${evaluationResult.scores.cognitiveLoad < 60 ? '⚠️ Critical' : evaluationResult.scores.cognitiveLoad < 80 ? '⚠️ Needs improvement' : '✓ Good'}
- Visual Hierarchy: ${evaluationResult.scores.visualHierarchy}/100 ${evaluationResult.scores.visualHierarchy < 60 ? '⚠️ Critical' : evaluationResult.scores.visualHierarchy < 80 ? '⚠️ Needs improvement' : '✓ Good'}
- Modern UI: ${evaluationResult.scores.modernUI}/100 ${evaluationResult.scores.modernUI < 60 ? '⚠️ Critical' : evaluationResult.scores.modernUI < 80 ? '⚠️ Needs improvement' : '✓ Good'}

**Detected Issues (${allIssues.length} total):**

${allIssues.length > 0 
  ? allIssues.map((issue, i) => `${i + 1}. ${issue}`).join('\n')
  : 'No specific issues detected, but review the scores above for areas of concern.'
}

**Issue Breakdown by Category:**

**Accessibility Issues (${evaluationResult.accessibilityIssues.length}):**
${evaluationResult.accessibilityIssues.length > 0
  ? evaluationResult.accessibilityIssues.map((issue, i) => `  ${i + 1}. ${issue}`).join('\n')
  : `  ✓ None detected. Accessibility score: ${evaluationResult.scores.accessibility}/100`
}

**Cognitive Load Issues (${evaluationResult.cognitiveLoadIssues.length}):**
${evaluationResult.cognitiveLoadIssues.length > 0
  ? evaluationResult.cognitiveLoadIssues.map((issue, i) => `  ${i + 1}. ${issue}`).join('\n')
  : `  ✓ None detected. Cognitive load score: ${evaluationResult.scores.cognitiveLoad}/100`
}

**Visual Hierarchy Issues (${evaluationResult.visualHierarchyIssues.length}):**
${evaluationResult.visualHierarchyIssues.length > 0
  ? evaluationResult.visualHierarchyIssues.map((issue, i) => `  ${i + 1}. ${issue}`).join('\n')
  : `  ✓ None detected. Visual hierarchy score: ${evaluationResult.scores.visualHierarchy}/100`
}

**Modern UI Issues (${evaluationResult.modernUIIssues.length}):**
${evaluationResult.modernUIIssues.length > 0
  ? evaluationResult.modernUIIssues.map((issue, i) => `  ${i + 1}. ${issue}`).join('\n')
  : `  ✓ None detected. Modern UI score: ${evaluationResult.scores.modernUI}/100`
}
${visionContext}
## Your Task

Write a comprehensive UX critique in the following JSON format:
{
  "summary": "A concise, punchy 1-2 sentence summary that captures the essence of the design's UX health. Be direct and memorable.",
  "critique": "A detailed critique written in a conversational, human tone (4-6 paragraphs). Structure it like you're giving feedback in a design review:
    - Start with an overall impression - what's the first thing that stands out?
    - Address the most critical issues first (especially accessibility violations)
    - Reference specific scores and what they mean in real terms
    - Use the vision insights to make your feedback concrete (e.g., 'The contrast analysis shows your body text has a 2.8:1 ratio, which means users with moderate visual impairments literally cannot read it')
    - Explain the user impact - who is affected and how?
    - Connect issues to business outcomes when relevant
    - Acknowledge what's working well (if anything)
    - Write naturally - use contractions, varied sentence structure, and a conversational tone
    - Avoid jargon unless you explain it
    - Be specific: 'Your primary CTA scored 4/10 for visibility' not 'Your CTA could be more visible'",
  "actionableSteps": [
    "Prioritized, specific improvement steps. Each should:
      - Reference a specific detected issue or score
      - Include concrete measurements or targets
      - Be implementable (a designer/developer can actually do this)
      - Be ordered by priority (critical first)
      - Be platform-specific where relevant
      - Use action verbs: 'Increase', 'Adjust', 'Redesign', not 'Consider' or 'Think about'"
  ],
  "strengths": [
    "What the design does well (if anything). Be genuine - don't make things up if there aren't strengths."
  ],
  "criticalIssues": [
    "The 3-5 most critical issues that need immediate attention. These should be the ones that:
      - Violate accessibility standards
      - Significantly impact usability
      - Create legal or compliance risks
      - Block core user tasks"
  ]
}

**Critical Writing Guidelines:**
- Write like a human, not a template. Vary your sentence structure and tone.
- Be specific: "Your contrast ratio of 2.8:1 fails WCAG AA (requires 4.5:1) for body text" not "improve contrast"
- Use real numbers: "8% of your users cannot read this text" not "some users may have trouble"
- Explain impact: "Users with color blindness cannot distinguish between the error state and success state" not "consider color accessibility"
- Be conversational: "I'm seeing..." "This is problematic because..." "Here's what's happening..."
- Prioritize ruthlessly: Accessibility violations come first, always.
- Acknowledge context: "For a ${platform} app, this violates [specific guideline]..."
- Connect to outcomes: "This will increase bounce rate" or "This creates legal risk under ADA"

**Example of excellent feedback:**
"I'm looking at your accessibility score of ${evaluationResult.scores.accessibility}/100, and honestly, this is a red flag. The vision analysis shows contrast ratios that fail WCAG AA standards - specifically, your body text has a 2.8:1 contrast ratio when it needs at least 4.5:1. This isn't just a design preference; it means roughly 8% of your users literally cannot read your content. For a ${platform} application in 2024, this is both a legal risk and a user experience failure. The affected elements include your primary navigation and form labels, which are critical for task completion."

**Example of bad feedback (too generic/robotic):**
"The design could benefit from improved accessibility. Consider enhancing contrast ratios to meet WCAG standards. Some users may experience difficulty reading text."

Now write your critique in the specified JSON format. Make it feel real, human, and actionable.`;
}

/**
 * Calls OpenAI API to generate critique with retry logic for rate limits
 * Uses GPT-4o for better quality and more natural language generation
 */
async function callOpenAI(prompt: string): Promise<string> {
  const API_KEY = process.env.OPENAI_API_KEY;
  if (!API_KEY) {
    throw new Error('Missing OPENAI_API_KEY in environment.');
  }
  const API_URL = 'https://api.openai.com/v1/chat/completions';
  const MAX_RETRIES = 3;
  const INITIAL_RETRY_DELAY = 1000; // 1 second

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o', // Using GPT-4o for better quality and more natural responses
          messages: [
            {
              role: 'system',
              content: 'You are Sarah Chen, a senior UX designer with 18 years of experience. You provide direct, honest, yet constructive feedback. Write in a conversational, human tone that feels like real design critique.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.8, // Slightly higher for more natural, varied language
          max_tokens: 3000, // Increased for more detailed critiques
          response_format: { type: 'json_object' } // Force JSON output for better parsing
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        // Handle rate limiting (429) with retry
        if (response.status === 429 && attempt < MAX_RETRIES) {
          let retryDelay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
          
          // Try to extract retry delay from error response
          try {
            const errorData = JSON.parse(errorText);
            if (errorData?.error?.message?.includes('rate limit')) {
              // OpenAI rate limit - use exponential backoff
              retryDelay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
            }
          } catch (e) {
            // If parsing fails, use exponential backoff
          }
          
          console.log(`Rate limited. Retrying in ${retryDelay / 1000}s (attempt ${attempt + 1}/${MAX_RETRIES})`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
          continue;
        }
        
        throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      
      // Extract text from OpenAI response
      const text = data.choices?.[0]?.message?.content;
      if (!text) {
        throw new Error('No text content in OpenAI API response');
      }

      return text;
    } catch (error) {
      // If it's the last attempt or not a rate limit error, throw
      if (attempt === MAX_RETRIES || !(error instanceof Error && error.message.includes('429'))) {
        console.error('Error calling OpenAI API:', error);
        throw error;
      }
      // Otherwise, continue to retry
    }
  }
  
  throw new Error('Failed to call OpenAI API after maximum retries');
}

/**
 * Parses LLM response into structured critique
 * Handles both JSON and markdown-wrapped JSON responses
 */
function parseLLMResponse(response: string): UXCritique {
  try {
    // Clean up response - remove markdown code blocks if present
    let jsonText = response.trim();
    
    // Remove markdown code blocks if present
    if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }
    
    const parsed = JSON.parse(jsonText);
    return {
      summary: parsed.summary || 'No summary provided',
      critique: parsed.critique || 'No critique provided',
      actionableSteps: Array.isArray(parsed.actionableSteps) 
        ? parsed.actionableSteps 
        : [],
      strengths: Array.isArray(parsed.strengths) 
        ? parsed.strengths 
        : undefined,
      criticalIssues: Array.isArray(parsed.criticalIssues) 
        ? parsed.criticalIssues 
        : undefined,
    };
  } catch (error) {
    // If JSON parsing fails, try to extract meaningful content
    console.error('Error parsing LLM response:', error);
    console.error('Response was:', response.substring(0, 500));
    
    // Fallback: return the raw response as critique
    return {
      summary: 'Unable to parse critique response',
      critique: response.length > 0 ? response : 'No critique provided',
      actionableSteps: [],
    };
  }
}

