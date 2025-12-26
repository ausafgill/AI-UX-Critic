/**
 * Vision Analysis Module - Image Analysis
 * 
 * Analyzes UI screenshots using Vision-capable LLMs to extract visual insights.
 */

/**
 * UI Insights extracted from image analysis
 */
export interface UIVisionInsights {
  textDensity: {
    score: number; // 0-10, higher = better balance
    description: string;
    issues?: string[];
  };
  contrastIssues: {
    score: number; // 0-10, higher = fewer issues
    description: string;
    issues: string[];
    affectedElements?: string[];
  };
  primaryCTAVisibility: {
    score: number; // 0-10, higher = more visible
    description: string;
    isVisible: boolean;
    recommendations?: string[];
  };
  spacingConsistency: {
    score: number; // 0-10, higher = more consistent
    description: string;
    inconsistencies?: string[];
  };
  fontSizeVariance: {
    score: number; // 0-10, higher = better hierarchy
    description: string;
    varianceLevel: 'low' | 'medium' | 'high';
    recommendations?: string[];
  };
}

/**
 * Expected LLM Prompt for Vision Analysis
 * 
 * This prompt should be sent to a Vision-capable LLM (e.g., GPT-4 Vision, Claude 3 Opus, Gemini Pro Vision)
 * along with the image buffer/base64 encoded image.
 * 
 * PROMPT:
 * ---
 * You are a UX design expert analyzing a UI screenshot. Analyze the image and provide
 * structured insights about the following aspects:
 * 
 * 1. **Text Density**: Evaluate the amount of text relative to whitespace and visual elements.
 *    Consider readability, information hierarchy, and visual breathing room.
 *    - Score: 0-10 (10 = optimal balance, 0 = too dense or too sparse)
 *    - Identify any issues with text crowding or excessive whitespace
 * 
 * 2. **Contrast Issues**: Identify text and UI elements with insufficient color contrast.
 *    Check against WCAG AA standards (4.5:1 for normal text, 3:1 for large text).
 *    - Score: 0-10 (10 = no issues, 0 = severe contrast problems)
 *    - List specific elements with contrast issues
 *    - Note which elements are affected (buttons, text, borders, etc.)
 * 
 * 3. **Primary CTA Visibility**: Assess the visibility and prominence of the primary
 *    call-to-action button or element.
 *    - Score: 0-10 (10 = highly visible and prominent, 0 = not visible or unclear)
 *    - Determine if the primary CTA is clearly identifiable
 *    - Provide recommendations for improving visibility if needed
 * 
 * 4. **Spacing Consistency**: Evaluate the consistency of spacing between UI elements,
 *    components, and sections.
 *    - Score: 0-10 (10 = perfectly consistent, 0 = highly inconsistent)
 *    - Identify spacing inconsistencies
 *    - Note areas where spacing patterns break
 * 
 * 5. **Font Size Variance**: Analyze the typography hierarchy and variance in font sizes.
 *    Assess if there's appropriate differentiation between heading levels and body text.
 *    - Score: 0-10 (10 = excellent hierarchy, 0 = poor or no hierarchy)
 *    - Classify variance level: low (too uniform), medium (good), high (too varied)
 *    - Provide recommendations for improving typography hierarchy
 * 
 * Return your analysis as a JSON object matching this structure:
 * {
 *   "textDensity": {
 *     "score": <number 0-10>,
 *     "description": "<brief description>",
 *     "issues": ["<issue1>", "<issue2>"]
 *   },
 *   "contrastIssues": {
 *     "score": <number 0-10>,
 *     "description": "<brief description>",
 *     "issues": ["<issue1>", "<issue2>"],
 *     "affectedElements": ["<element1>", "<element2>"]
 *   },
 *   "primaryCTAVisibility": {
 *     "score": <number 0-10>,
 *     "description": "<brief description>",
 *     "isVisible": <boolean>,
 *     "recommendations": ["<rec1>", "<rec2>"]
 *   },
 *   "spacingConsistency": {
 *     "score": <number 0-10>,
 *     "description": "<brief description>",
 *     "inconsistencies": ["<inconsistency1>", "<inconsistency2>"]
 *   },
 *   "fontSizeVariance": {
 *     "score": <number 0-10>,
 *     "description": "<brief description>",
 *     "varianceLevel": "<low|medium|high>",
 *     "recommendations": ["<rec1>", "<rec2>"]
 *   }
 * }
 * ---
 */

/**
 * Calls OpenAI Vision API to analyze image
 * 
 * @param imageBuffer - The image file buffer
 * @returns Promise<UIVisionInsights> - Structured UI insights
 */
async function callVisionLLM(imageBuffer: Buffer): Promise<UIVisionInsights> {
  const API_KEY = process.env.OPENAI_API_KEY;
  if (!API_KEY) {
    throw new Error('Missing OPENAI_API_KEY in environment.');
  }
  const API_URL = 'https://api.openai.com/v1/chat/completions';

  // Build the vision analysis prompt - enhanced for more detailed insights
  const prompt = `You are an expert UX designer and accessibility specialist analyzing a UI screenshot. Your job is to provide detailed, specific insights that will help generate actionable design critiques.

Analyze the image carefully and provide structured insights about the following aspects. Be specific and descriptive - your analysis will be used to generate human-readable critiques.

1. **Text Density**: Evaluate the amount of text relative to whitespace and visual elements.
   Look at the overall layout: Is there too much text crammed together? Too little? Is there good visual breathing room?
   - Score: 0-10 (10 = optimal balance with good whitespace, 0 = severely too dense or too sparse)
   - Write a descriptive explanation of what you see (e.g., "The form section is densely packed with labels and fields, leaving minimal whitespace between elements")
   - Identify specific issues: "The navigation menu has 12 items with only 2px spacing between them" or "The hero section is too sparse with only a headline and no supporting text"

2. **Contrast Issues**: Identify text and UI elements with insufficient color contrast.
   Visually estimate contrast ratios - you don't need exact numbers, but identify elements that clearly fail WCAG AA standards.
   - Score: 0-10 (10 = excellent contrast throughout, 0 = severe contrast problems making text unreadable)
   - Write a descriptive explanation: "The body text appears to be light gray on white, which likely fails contrast requirements"
   - List specific contrast problems: "Navigation links are dark gray on dark background", "Error messages use red text on white that appears too light"
   - Note which specific elements are affected: "Primary buttons", "Form labels", "Footer text", "Navigation links", etc.

3. **Primary CTA Visibility**: Assess the visibility and prominence of the primary call-to-action.
   Look for the main action button or element - is it obvious? Does it stand out?
   - Score: 0-10 (10 = highly visible and unmistakably the primary action, 0 = not visible or completely unclear)
   - Write a descriptive explanation: "The primary CTA button is located at the bottom but uses a muted color that doesn't stand out from secondary actions"
   - Determine if clearly identifiable: true/false
   - Provide specific recommendations: "Increase button size by 20%", "Use a higher contrast color", "Add more whitespace around it", "Move it above the fold"

4. **Spacing Consistency**: Evaluate the consistency of spacing between UI elements.
   Look for patterns - do similar elements have similar spacing? Are there random gaps?
   - Score: 0-10 (10 = perfectly consistent spacing patterns, 0 = highly inconsistent with no clear system)
   - Write a descriptive explanation: "Spacing appears inconsistent - the header has 24px padding while the content sections use 16px, and form fields have varying gaps"
   - Identify specific inconsistencies: "Card components have 8px spacing on mobile view but 24px on desktop", "Form fields have inconsistent vertical spacing ranging from 8px to 20px"

5. **Font Size Variance**: Analyze the typography hierarchy and variance in font sizes.
   Look at the text sizes - is there clear hierarchy? Are headings distinct from body text?
   - Score: 0-10 (10 = excellent typography hierarchy with clear size differentiation, 0 = poor or no hierarchy)
   - Write a descriptive explanation: "Typography hierarchy is weak - headings and body text are too similar in size, making it difficult to scan the content"
   - Classify variance level: 
     * "low" = too uniform, all text looks similar in size
     * "medium" = good balance with clear but not excessive differences
     * "high" = too varied, creates visual chaos
   - Provide specific recommendations: "Increase heading sizes by 40%", "Establish a clear type scale with 4-5 distinct sizes", "Reduce the number of font sizes used"

**Important**: Be descriptive and specific. Instead of "contrast is low", say "The body text appears to be #999999 on white background, which likely fails WCAG AA contrast requirements for normal text (needs 4.5:1 ratio)".

Return your analysis as a JSON object matching this structure:
{
  "textDensity": {
    "score": <number 0-10>,
    "description": "<brief description>",
    "issues": ["<issue1>", "<issue2>"]
  },
  "contrastIssues": {
    "score": <number 0-10>,
    "description": "<brief description>",
    "issues": ["<issue1>", "<issue2>"],
    "affectedElements": ["<element1>", "<element2>"]
  },
  "primaryCTAVisibility": {
    "score": <number 0-10>,
    "description": "<brief description>",
    "isVisible": <boolean>,
    "recommendations": ["<rec1>", "<rec2>"]
  },
  "spacingConsistency": {
    "score": <number 0-10>,
    "description": "<brief description>",
    "inconsistencies": ["<inconsistency1>", "<inconsistency2>"]
  },
  "fontSizeVariance": {
    "score": <number 0-10>,
    "description": "<brief description>",
    "varianceLevel": "<low|medium|high>",
    "recommendations": ["<rec1>", "<rec2>"]
  }
}`;

  // Convert image buffer to base64
  const base64Image = imageBuffer.toString('base64');
  
  // Determine MIME type (default to jpeg, could be enhanced to detect actual type)
  const mimeType = 'image/jpeg';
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
          model: 'gpt-4o',
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: prompt
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: `data:${mimeType};base64,${base64Image}`
                  }
                }
              ]
            }
          ],
          max_tokens: 3000 // Increased for more detailed analysis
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

      // Parse JSON from response (may need to extract JSON from markdown code blocks)
      let jsonText = text.trim();
      
      // Remove markdown code blocks if present
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
      }

      const insights = JSON.parse(jsonText) as UIVisionInsights;
      return insights;
    } catch (error) {
      // If it's the last attempt or not a rate limit error, throw
      if (attempt === MAX_RETRIES || !(error instanceof Error && error.message.includes('429'))) {
        console.error('Error calling OpenAI Vision API:', error);
        throw error;
      }
      // Otherwise, continue to retry
    }
  }
  
  throw new Error('Failed to call OpenAI Vision API after maximum retries');
}


/**
 * Analyzes an image buffer and extracts UI insights using Vision-capable LLM
 * 
 * @param imageBuffer - The image file buffer to analyze
 * @returns Promise<UIVisionInsights> - Structured object containing UI insights
 * 
 * @example
 * ```ts
 * const imageBuffer = await fs.readFile('screenshot.png');
 * const insights = await analyzeImage(imageBuffer);
 * console.log(insights.textDensity.score);
 * ```
 */
export async function analyzeImage(imageBuffer: Buffer): Promise<UIVisionInsights> {
  // Validate input
  if (!imageBuffer || imageBuffer.length === 0) {
    throw new Error('Image buffer is required and cannot be empty');
  }

  // Validate minimum image size (basic sanity check)
  if (imageBuffer.length < 100) {
    throw new Error('Image buffer appears to be too small or invalid');
  }

  try {
    // Call Vision LLM to analyze the image
    const insights = await callVisionLLM(imageBuffer);
    
    // Validate response structure
    validateInsights(insights);
    
    return insights;
  } catch (error) {
    throw new Error(
      `Failed to analyze image: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Validates the structure of insights returned from Vision LLM
 */
function validateInsights(insights: UIVisionInsights): void {
  const requiredFields = [
    'textDensity',
    'contrastIssues',
    'primaryCTAVisibility',
    'spacingConsistency',
    'fontSizeVariance'
  ];

  for (const field of requiredFields) {
    if (!(field in insights)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  // Validate score ranges
  const scoreFields = [
    insights.textDensity.score,
    insights.contrastIssues.score,
    insights.primaryCTAVisibility.score,
    insights.spacingConsistency.score,
    insights.fontSizeVariance.score
  ];

  for (const score of scoreFields) {
    if (typeof score !== 'number' || score < 0 || score > 10) {
      throw new Error(`Invalid score value: ${score}. Scores must be between 0 and 10`);
    }
  }

  // Validate fontSizeVariance.varianceLevel
  const validVarianceLevels = ['low', 'medium', 'high'];
  if (!validVarianceLevels.includes(insights.fontSizeVariance.varianceLevel)) {
    throw new Error(
      `Invalid varianceLevel: ${insights.fontSizeVariance.varianceLevel}. Must be one of: ${validVarianceLevels.join(', ')}`
    );
  }
}

