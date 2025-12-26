'use client';

import { useState, FormEvent, useRef, useEffect } from 'react';

type Platform = 'web' | 'ios' | 'android';

interface AnalysisResult {
  scores: {
    accessibility: number;
    cognitiveLoad: number;
    visualHierarchy: number;
    modernUI: number;
  };
  issues: string[];
  categorizedIssues: {
    accessibility: string[];
    cognitiveLoad: string[];
    visualHierarchy: string[];
    modernUI: string[];
  };
  suggestions: string[];
  critique: {
    summary: string;
    detailed: string;
  };
  strengths?: string[];
  criticalIssues?: string[];
  platform: string;
  confidenceLevel: 'high' | 'medium' | 'low';
}

export default function UIUploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [platform, setPlatform] = useState<Platform>('web');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  // Create preview when file is selected
  useEffect(() => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }
  }, [file]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const processFile = (selectedFile: File) => {
    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(selectedFile.type)) {
      setError('Please upload a PNG or JPG image');
      setFile(null);
      setPreview(null);
      return;
    }
    // Validate file size (max 10MB)
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      setFile(null);
      setPreview(null);
      return;
    }
    setError(null);
    setFile(selectedFile);
    setSuccess(false);
    setResult(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      processFile(droppedFile);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!file) {
      setError('Please select an image file');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('platform', platform);

      const response = await fetch('/api/analyze-ui', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to analyze UI');
      }

      const data = await response.json();
      setSuccess(true);
      setResult(data);
      console.log('Analysis result:', data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6 max-w-7xl mx-auto">
      {/* File Upload with Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Area */}
        <div>
          <label
            htmlFor="image-upload"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            UI Screenshot
            <span className="text-red-500 ml-1" aria-label="required">
              *
            </span>
          </label>
          <div
            ref={dropZoneRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-xl transition-all duration-300 ${
              isDragging
                ? 'border-blue-500 bg-blue-50 scale-105 shadow-lg'
                : preview
                ? 'border-gray-300 hover:border-blue-400'
                : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
            }`}
          >
            {preview ? (
              <div className="relative w-full group">
                <div className="relative rounded-xl overflow-hidden shadow-md border-2 border-gray-200 bg-gray-50 transform transition-all duration-300 group-hover:shadow-lg max-w-md mx-auto">
                  <img
                    src={preview}
                    alt="Preview"
                    className="w-full h-auto max-h-64 object-contain mx-auto block"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setPreview(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300 bg-white text-gray-800 px-3 py-1.5 rounded-lg shadow-lg text-sm font-medium hover:bg-gray-100"
                    >
                      Change
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2 text-center truncate px-2" aria-live="polite">
                  {file?.name}
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-center w-full">
                <div className="mx-auto">
                  <svg
                    className={`mx-auto h-16 w-16 transition-all duration-300 ${
                      isDragging ? 'text-blue-500 scale-110' : 'text-gray-400'
                    }`}
                    stroke="currentColor"
                    fill="none"
                    viewBox="0 0 48 48"
                    aria-hidden="true"
                  >
                    <path
                      d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="flex flex-col items-center text-sm text-gray-600">
                  <label
                    htmlFor="image-upload"
                    className="relative cursor-pointer bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg px-6 py-3 font-medium shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-200"
                  >
                    <span>Choose a file</span>
                    <input
                      ref={fileInputRef}
                      id="image-upload"
                      name="image-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg"
                      className="sr-only"
                      onChange={handleFileChange}
                      aria-describedby="image-upload-description"
                      aria-required="true"
                    />
                  </label>
                  <p className="mt-3 text-gray-500">or drag and drop</p>
                </div>
                <p
                  className="text-xs text-gray-500"
                  id="image-upload-description"
                >
                  PNG, JPG up to 10MB
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Platform Selection */}
        <div>
          <label
            htmlFor="platform"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Platform
            <span className="text-red-500 ml-1" aria-label="required">
              *
            </span>
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(['web', 'ios', 'android'] as Platform[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatform(p)}
                className={`relative px-4 py-3 rounded-lg border-2 font-medium transition-all duration-200 transform hover:scale-105 ${
                  platform === p
                    ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-md'
                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <span className="capitalize">{p === 'ios' ? 'iOS' : p === 'android' ? 'Android' : 'Web'}</span>
                {platform === p && (
                  <span className="absolute top-1 right-1">
                    <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </span>
                )}
              </button>
            ))}
          </div>
          <p
            className="mt-2 text-xs text-gray-500"
            id="platform-description"
          >
            Select the platform for which the UI was designed
          </p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          className="rounded-xl bg-red-50 border-2 border-red-200 p-4 shadow-lg animate-in fade-in slide-in-from-top-4 duration-300"
          role="alert"
          aria-live="assertive"
        >
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg
                className="h-6 w-6 text-red-500 animate-pulse"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-semibold text-red-800">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="ml-2 text-red-400 hover:text-red-600 transition-colors"
              aria-label="Dismiss error"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div
          className="rounded-xl bg-green-50 border-2 border-green-200 p-4 shadow-lg animate-in fade-in slide-in-from-top-4 duration-300"
          role="alert"
          aria-live="polite"
        >
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg
                className="h-6 w-6 text-green-500"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-semibold text-green-800">
                UI analysis submitted successfully! 🎉
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Submit Button */}
      <div>
        <button
          type="submit"
          disabled={isSubmitting || !file}
          className="w-full flex justify-center items-center py-4 px-6 border border-transparent rounded-xl shadow-lg text-base font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105 hover:shadow-xl disabled:hover:scale-100"
          aria-busy={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-3 h-6 w-6 text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="animate-pulse">Analyzing UI...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              Analyze UI
            </>
          )}
        </button>
      </div>

      </form>

      {/* Results Display */}
      {result && preview && (
        <ResultsDisplay result={result} imagePreview={preview} fileName={file?.name} />
      )}
      {result && !preview && <ResultsDisplay result={result} />}
    </div>
  );
}

// Score Display Component
function ScoreDisplay({ label, score, color }: { label: string; score: number; color: string }) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    const duration = 1500;
    const steps = 60;
    const increment = score / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= score) {
        setAnimatedScore(score);
        clearInterval(timer);
      } else {
        setAnimatedScore(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [score]);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getBarColor = (score: number) => {
    if (score >= 80) return 'bg-gradient-to-r from-green-500 to-green-600';
    if (score >= 60) return 'bg-gradient-to-r from-yellow-500 to-yellow-600';
    return 'bg-gradient-to-r from-red-500 to-red-600';
  };

  const getBarGlow = (score: number) => {
    if (score >= 80) return 'shadow-lg shadow-green-500/50';
    if (score >= 60) return 'shadow-lg shadow-yellow-500/50';
    return 'shadow-lg shadow-red-500/50';
  };

  return (
    <div className="space-y-3 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors duration-200">
      <div className="flex justify-between items-center">
        <span className="text-sm font-semibold text-gray-800">{label}</span>
        <span className={`text-lg font-bold ${getScoreColor(score)}`}>
          {animatedScore}/100
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
        <div
          className={`h-3 rounded-full transition-all duration-1000 ease-out ${getBarColor(score)} ${getBarGlow(score)}`}
          style={{ width: `${animatedScore}%` }}
        />
      </div>
    </div>
  );
}

// Results Display Component
function ResultsDisplay({ result, imagePreview, fileName }: { result: AnalysisResult; imagePreview?: string | null; fileName?: string | null }) {
  const categoryLabels = {
    accessibility: 'Accessibility',
    cognitiveLoad: 'Cognitive Load',
    visualHierarchy: 'Visual Hierarchy',
    modernUI: 'Modern UI',
  };

  const categoryColors = {
    accessibility: 'border-blue-500',
    cognitiveLoad: 'border-purple-500',
    visualHierarchy: 'border-indigo-500',
    modernUI: 'border-pink-500',
  };

  const getConfidenceColor = (level: string) => {
    switch (level) {
      case 'high':
        return 'bg-green-50 text-green-800 border-green-200';
      case 'medium':
        return 'bg-yellow-50 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-red-50 text-red-800 border-red-200';
      default:
        return 'bg-gray-50 text-gray-800 border-gray-200';
    }
  };

  const getConfidenceLabel = (level: string) => {
    switch (level) {
      case 'high':
        return 'High Confidence';
      case 'medium':
        return 'Medium Confidence';
      case 'low':
        return 'Low Confidence';
      default:
        return 'Unknown';
    }
  };

  return (
    <div className="mt-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Image Preview - Centered and Larger */}
      {imagePreview && (
        <div className="mb-6 flex justify-center">
          <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl border border-gray-200 p-4 shadow-md max-w-md w-full">
            <div className="flex items-center justify-center mb-3">
              <h3 className="text-base font-semibold text-gray-700 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Screenshot
              </h3>
            </div>
            <div className="relative rounded-lg overflow-hidden border border-gray-300 bg-gray-100 shadow-inner">
              <img
                src={imagePreview}
                alt="UI Screenshot being analyzed"
                className="w-full h-auto max-h-96 object-contain mx-auto block"
              />
            </div>
            <p className="text-sm text-gray-500 mt-3 text-center truncate px-2">
              {fileName || 'Uploaded image'}
            </p>
          </div>
        </div>
      )}

      {/* Confidence Level Note */}
      <div className={`rounded-xl border-2 p-4 shadow-md transform transition-all duration-300 hover:scale-[1.01] ${getConfidenceColor(result.confidenceLevel)}`}>
        <div className="flex items-start">
          <svg
            className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <p className="font-medium">{getConfidenceLabel(result.confidenceLevel)}</p>
            <p className="text-sm mt-1 opacity-90">
              Analysis confidence is based on the consistency and quality of detected patterns.
            </p>
          </div>
        </div>
      </div>

      {/* UX Scores */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-lg transform transition-all duration-300 hover:shadow-xl">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">UX Scores</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ScoreDisplay label="Accessibility" score={result.scores.accessibility} color="blue" />
          <ScoreDisplay label="Cognitive Load" score={result.scores.cognitiveLoad} color="purple" />
          <ScoreDisplay label="Visual Hierarchy" score={result.scores.visualHierarchy} color="indigo" />
          <ScoreDisplay label="Modern UI" score={result.scores.modernUI} color="pink" />
        </div>
      </div>

      {/* Categorized Issues */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-lg transform transition-all duration-300 hover:shadow-xl">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Issues by Category</h2>
        <div className="space-y-6">
          {(Object.keys(result.categorizedIssues) as Array<keyof typeof result.categorizedIssues>).map((category) => {
            const issues = result.categorizedIssues[category];
            if (issues.length === 0) return null;

            return (
              <div key={category} className={`border-l-4 ${categoryColors[category]} pl-4`}>
                <h3 className="font-semibold text-gray-800 mb-2">
                  {categoryLabels[category]}
                  <span className="ml-2 text-sm font-normal text-gray-500">
                    ({issues.length} {issues.length === 1 ? 'issue' : 'issues'})
                  </span>
                </h3>
                <ul className="space-y-2">
                  {issues.map((issue, index) => (
                    <li key={index} className="text-sm text-gray-700 flex items-start">
                      <span className="text-gray-400 mr-2 mt-1">•</span>
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          {Object.values(result.categorizedIssues).every((issues) => issues.length === 0) && (
            <p className="text-sm text-gray-500 italic">No issues detected in any category.</p>
          )}
        </div>
      </div>

      {/* Improvement Suggestions */}
      {result.suggestions.length > 0 && (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200 p-6 shadow-lg transform transition-all duration-300 hover:shadow-xl">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Improvement Suggestions</h2>
          <ol className="space-y-4">
            {result.suggestions.map((suggestion, index) => (
              <li key={index} className="flex items-start group animate-in fade-in slide-in-from-left-4" style={{ animationDelay: `${index * 100}ms` }}>
                <span className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm mr-4 shadow-md transform transition-all duration-200 group-hover:scale-110 group-hover:shadow-lg">
                  {index + 1}
                </span>
                <p className="text-gray-800 pt-2 leading-relaxed font-medium">{suggestion}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Critical Issues - Show First */}
      {result.criticalIssues && result.criticalIssues.length > 0 && (
        <div className="bg-red-50 rounded-xl border-2 border-red-300 p-6 shadow-lg transform transition-all duration-300 hover:scale-[1.01] animate-pulse">
          <div className="flex items-center mb-4">
            <svg
              className="h-6 w-6 text-red-600 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <h2 className="text-xl font-semibold text-red-900">Critical Issues</h2>
          </div>
          <p className="text-sm text-red-800 mb-4">
            These issues require immediate attention and may violate accessibility standards or significantly impact usability.
          </p>
          <ul className="space-y-3">
            {result.criticalIssues.map((issue, index) => (
              <li key={index} className="flex items-start text-red-900">
                <span className="text-red-600 mr-3 mt-1 font-bold">⚠</span>
                <span className="leading-relaxed">{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Strengths - What's Working Well */}
      {result.strengths && result.strengths.length > 0 && (
        <div className="bg-green-50 rounded-xl border-2 border-green-300 p-6 shadow-lg transform transition-all duration-300 hover:scale-[1.01]">
          <div className="flex items-center mb-4">
            <svg
              className="h-6 w-6 text-green-600 mr-2"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h2 className="text-xl font-semibold text-green-900">What's Working Well</h2>
          </div>
          <ul className="space-y-3">
            {result.strengths.map((strength, index) => (
              <li key={index} className="flex items-start text-green-900">
                <span className="text-green-600 mr-3 mt-1 font-bold">✓</span>
                <span className="leading-relaxed">{strength}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Detailed Critique */}
      {result.critique.detailed && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-lg transform transition-all duration-300 hover:shadow-xl">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Detailed Critique</h2>
          <div className="prose prose-sm max-w-none">
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
              {result.critique.detailed}
            </p>
          </div>
        </div>
      )}

      {/* Critique Summary */}
      {result.critique.summary && (
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border-2 border-blue-300 p-6 shadow-lg transform transition-all duration-300 hover:shadow-xl">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Executive Summary</h2>
          <p className="text-gray-700 leading-relaxed text-lg">{result.critique.summary}</p>
        </div>
      )}
    </div>
  );
}

