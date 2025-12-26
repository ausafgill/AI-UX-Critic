/**
 * POST /api/analyze-ui
 * 
 * Main endpoint for UI analysis requests.
 * 
 * Responsibilities:
 * - Accept UI screenshots/images from clients
 * - Coordinate between vision analysis, heuristics engine, and LLM critique
 * - Return comprehensive UX critique with actionable recommendations
 * - Handle error cases and validation
 */

import { analyzeImage } from '@/lib/vision';
import { evaluateUX } from '@/lib/heuristics';
import { generateCritique } from '@/lib/llm';

export async function POST(request: Request) {
  try {
    console.log('[analyze-ui] Starting UI analysis request');

    // Step 1: Receive and validate image
    console.log('[analyze-ui] Step 1: Parsing and validating image upload');
    const formData = await request.formData();
    const image = formData.get('image') as File;
    const platform = formData.get('platform') as string;

    // Validate image upload
    if (!image) {
      console.error('[analyze-ui] Validation failed: Image is required');
      return new Response(
        JSON.stringify({ error: 'Image is required' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Validate image file type
    if (!image.type.startsWith('image/')) {
      console.error('[analyze-ui] Validation failed: File must be an image');
      return new Response(
        JSON.stringify({ error: 'File must be an image' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Validate platform field
    const validPlatforms = ['web', 'ios', 'android'];
    if (!platform || !validPlatforms.includes(platform)) {
      console.error('[analyze-ui] Validation failed: Invalid platform');
      return new Response(
        JSON.stringify({ 
          error: 'Valid platform is required',
          validPlatforms 
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    console.log(`[analyze-ui] Validation passed - Platform: ${platform}, Image type: ${image.type}, Size: ${image.size} bytes`);

    // Convert File to Buffer for image analysis
    const arrayBuffer = await image.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);

    // Step 2: Analyze image with vision model
    console.log('[analyze-ui] Step 2: Analyzing image with vision model');
    let visionInsights;
    try {
      visionInsights = await analyzeImage(imageBuffer);
      console.log('[analyze-ui] Vision analysis completed successfully');
    } catch (error) {
      console.error('[analyze-ui] Vision analysis failed:', error);
      return new Response(
        JSON.stringify({
          error: 'Failed to analyze image',
          message: error instanceof Error ? error.message : 'Unknown error during image analysis',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Step 3: Evaluate UX using heuristics
    console.log('[analyze-ui] Step 3: Evaluating UX using heuristics');
    let evaluationResult;
    try {
      evaluationResult = evaluateUX(visionInsights);
      console.log('[analyze-ui] UX evaluation completed successfully');
      console.log('[analyze-ui] Scores:', evaluationResult.scores);
    } catch (error) {
      console.error('[analyze-ui] UX evaluation failed:', error);
      return new Response(
        JSON.stringify({
          error: 'Failed to evaluate UX',
          message: error instanceof Error ? error.message : 'Unknown error during UX evaluation',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Step 4: Generate UX critique using LLM (with vision insights for context)
    console.log('[analyze-ui] Step 4: Generating UX critique with LLM');
    let critique;
    try {
      // Pass vision insights to critique generator for more contextual feedback
      critique = await generateCritique(
        evaluationResult, 
        platform as 'web' | 'ios' | 'android',
        visionInsights // Include vision insights for more specific, contextual critique
      );
      console.log('[analyze-ui] Critique generation completed successfully');
    } catch (error) {
      console.error('[analyze-ui] Critique generation failed:', error);
      return new Response(
        JSON.stringify({
          error: 'Failed to generate critique',
          message: error instanceof Error ? error.message : 'Unknown error during critique generation',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // Step 5: Combine all results into comprehensive report
    console.log('[analyze-ui] Step 5: Assembling final report');
    const allIssues = [
      ...evaluationResult.accessibilityIssues,
      ...evaluationResult.cognitiveLoadIssues,
      ...evaluationResult.visualHierarchyIssues,
      ...evaluationResult.modernUIIssues,
    ];

    // Calculate overall confidence level based on data quality and issue detection
    const avgScore = (
      evaluationResult.scores.accessibility +
      evaluationResult.scores.cognitiveLoad +
      evaluationResult.scores.visualHierarchy +
      evaluationResult.scores.modernUI
    ) / 4;
    const confidenceLevel = avgScore > 80 ? 'high' : avgScore > 60 ? 'medium' : 'low';

    const report = {
      scores: evaluationResult.scores,
      verdict: evaluationResult.verdict,
      severity: evaluationResult.severity,
      issues: allIssues,
      categorizedIssues: {
        accessibility: evaluationResult.accessibilityIssues,
        cognitiveLoad: evaluationResult.cognitiveLoadIssues,
        visualHierarchy: evaluationResult.visualHierarchyIssues,
        modernUI: evaluationResult.modernUIIssues,
      },
      suggestions: critique.actionableSteps,
      critique: {
        summary: critique.summary,
        detailed: critique.critique,
      },
      strengths: critique.strengths || [],
      criticalIssues: critique.criticalIssues || [],
      platform,
      confidenceLevel,
    };

    console.log('[analyze-ui] Analysis pipeline completed successfully');
    console.log('[analyze-ui] Report summary:', {
      totalIssues: allIssues.length,
      totalSuggestions: critique.actionableSteps.length,
      scores: evaluationResult.scores,
    });

    return new Response(JSON.stringify(report), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('[analyze-ui] Unexpected error in pipeline:', error);
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

