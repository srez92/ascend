import { AnalysisData } from '@/lib/apiClient';
import Image from 'next/image';

interface AnalysisResultsProps {
  analysis: AnalysisData;
}

export default function AnalysisResults({ analysis }: AnalysisResultsProps) {
  const getRatingColor = (score: number) => {
    if (score >= 8) return 'text-green-400';
    if (score >= 6) return 'text-yellow-400';
    return 'text-orange-400';
  };

  const getRatingLabel = (score: number) => {
    if (score >= 9) return 'Exceptional';
    if (score >= 8) return 'Very Good';
    if (score >= 7) return 'Good';
    if (score >= 6) return 'Above Average';
    if (score >= 5) return 'Average';
    return 'Below Average';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Overall Rating */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg p-8 border border-slate-700 text-center">
        <h2 className="text-2xl font-semibold text-white mb-4">Overall Rating</h2>
        <div className={`text-7xl font-bold mb-2 ${getRatingColor(analysis.overallRating)}`}>
          {analysis.overallRating.toFixed(1)}
        </div>
        <p className="text-xl text-gray-300">{getRatingLabel(analysis.overallRating)} / 10</p>
      </div>

      {/* Feature Breakdown */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg p-8 border border-slate-700">
        <h3 className="text-2xl font-semibold text-white mb-6">Feature Analysis</h3>
        <div className="space-y-4">
          {Object.entries(analysis.features).map(([feature, data]) => (
            <div key={feature} className="border-b border-slate-600 pb-4 last:border-b-0">
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-lg font-medium text-white capitalize">
                  {feature.replace(/([A-Z])/g, ' $1').trim()}
                </h4>
                <span className={`text-xl font-bold ${getRatingColor(data.score)}`}>
                  {data.score.toFixed(1)}
                </span>
              </div>
              <p className="text-gray-400">{data.notes}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Improvement Suggestions */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg p-8 border border-slate-700">
        <h3 className="text-2xl font-semibold text-white mb-6">Improvement Suggestions</h3>
        <div className="space-y-4">
          {analysis.improvements
            .sort((a, b) => a.priority - b.priority)
            .map((improvement, index) => (
              <div
                key={index}
                className="flex gap-4 p-4 bg-slate-700/30 rounded-lg border border-slate-600"
              >
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <span className="text-purple-400 font-bold">{improvement.priority}</span>
                  </div>
                </div>
                <div>
                  <h4 className="text-lg font-medium text-white mb-1">{improvement.area}</h4>
                  <p className="text-gray-400">{improvement.suggestion}</p>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Thumbnails */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg p-8 border border-slate-700">
        <h3 className="text-2xl font-semibold text-white mb-6">Angle Comparison</h3>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-lg font-medium text-white mb-3">Frontal View</h4>
            <div className="aspect-square bg-slate-700 rounded-lg overflow-hidden">
              {analysis.thumbnails.frontal && (
                <img
                  src={analysis.thumbnails.frontal}
                  alt="Frontal view"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>
          <div>
            <h4 className="text-lg font-medium text-white mb-3">Profile View</h4>
            <div className="aspect-square bg-slate-700 rounded-lg overflow-hidden">
              {analysis.thumbnails.profile && (
                <img
                  src={analysis.thumbnails.profile}
                  alt="Profile view"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Timestamp */}
      <p className="text-center text-gray-500 text-sm">
        Analysis completed on {new Date(analysis.timestamp).toLocaleString()}
      </p>
    </div>
  );
}
