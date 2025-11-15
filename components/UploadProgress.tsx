interface UploadProgressProps {
  status: string;
}

export default function UploadProgress({ status }: UploadProgressProps) {
  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-lg p-8 border border-slate-700">
      <div className="flex flex-col items-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-500 mb-4"></div>
        <p className="text-white text-lg font-semibold">{status}</p>
      </div>
    </div>
  );
}
