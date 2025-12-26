import UIUploadForm from '@/components/ui-upload-form';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center p-8 sm:p-12 lg:p-24 bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="z-10 max-w-7xl w-full">
        <div className="text-center mb-12 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="inline-block mb-4">
            <h1 className="text-5xl md:text-6xl font-extrabold bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent mb-4">
              AI UX Critic
            </h1>
            <div className="h-1 w-24 bg-gradient-to-r from-blue-600 to-purple-600 mx-auto rounded-full"></div>
          </div>
          <p className="text-lg md:text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
            Upload a UI screenshot to receive <span className="font-semibold text-blue-700">AI-powered UX analysis</span> and actionable critique
          </p>
          <div className="flex justify-center items-center gap-2 mt-4 text-sm text-gray-500">
            <svg className="w-5 h-5 text-green-500 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>Powered by advanced AI vision models</span>
          </div>
        </div>
        <UIUploadForm />
      </div>
    </main>
  );
}

