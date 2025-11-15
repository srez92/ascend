import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <nav className="mb-16">
          <h1 className="text-2xl font-bold text-white">Luxe Analyzer</h1>
        </nav>

        {/* Hero Section */}
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl md:text-7xl font-bold text-white mb-6">
            Real Rating from
            <span className="bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">
              {" "}All Angles
            </span>
          </h2>

          <p className="text-xl md:text-2xl text-gray-300 mb-8">
            Not just your best photo. Get honest facial analysis from multiple angles.
          </p>

          <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg p-8 mb-12 border border-slate-700">
            <h3 className="text-2xl font-semibold text-white mb-4">How It Works</h3>
            <div className="grid md:grid-cols-3 gap-6 text-left">
              <div>
                <div className="bg-purple-500/20 rounded-full w-12 h-12 flex items-center justify-center mb-3">
                  <span className="text-2xl">🎥</span>
                </div>
                <h4 className="text-lg font-semibold text-white mb-2">1. Record Video</h4>
                <p className="text-gray-400">
                  10-second video slowly turning your head left and right
                </p>
              </div>

              <div>
                <div className="bg-purple-500/20 rounded-full w-12 h-12 flex items-center justify-center mb-3">
                  <span className="text-2xl">🔍</span>
                </div>
                <h4 className="text-lg font-semibold text-white mb-2">2. AI Analysis</h4>
                <p className="text-gray-400">
                  Advanced facial analysis from frontal, profile, and side angles
                </p>
              </div>

              <div>
                <div className="bg-purple-500/20 rounded-full w-12 h-12 flex items-center justify-center mb-3">
                  <span className="text-2xl">📊</span>
                </div>
                <h4 className="text-lg font-semibold text-white mb-2">3. Get Results</h4>
                <p className="text-gray-400">
                  Detailed rating with prioritized improvement suggestions
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/analyze"
            className="inline-block bg-gradient-to-r from-purple-500 to-pink-600 text-white text-xl font-semibold px-12 py-4 rounded-full hover:opacity-90 transition-opacity shadow-lg hover:shadow-purple-500/50"
          >
            Start Analysis
          </Link>

          {/* Key Differentiators */}
          <div className="mt-16 grid md:grid-cols-2 gap-6 text-left">
            <div className="bg-slate-800/30 rounded-lg p-6 border border-slate-700">
              <h4 className="text-lg font-semibold text-white mb-2">✓ Can't Game the System</h4>
              <p className="text-gray-400">
                No perfect angle hunting. Multiple angles mean honest results.
              </p>
            </div>

            <div className="bg-slate-800/30 rounded-lg p-6 border border-slate-700">
              <h4 className="text-lg font-semibold text-white mb-2">✓ Profile Matters</h4>
              <p className="text-gray-400">
                Side view analysis is crucial for true attractiveness rating.
              </p>
            </div>

            <div className="bg-slate-800/30 rounded-lg p-6 border border-slate-700">
              <h4 className="text-lg font-semibold text-white mb-2">✓ More Accurate</h4>
              <p className="text-gray-400">
                Multiple data points vs one photo = more reliable analysis.
              </p>
            </div>

            <div className="bg-slate-800/30 rounded-lg p-6 border border-slate-700">
              <h4 className="text-lg font-semibold text-white mb-2">✓ Actionable Insights</h4>
              <p className="text-gray-400">
                Get prioritized suggestions on what to improve first.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
