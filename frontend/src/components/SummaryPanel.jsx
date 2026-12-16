import { BrainCircuit, Loader2, X } from 'lucide-react'

function formatTime(seconds) {
  const total = Math.floor(seconds)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

export default function SummaryPanel({ summary, currentVideoTime, onSeek, onRetry, onClose }) {
  const { loading, error, data } = summary
  const chapters = data?.chapters ?? []
  const activeIndex = chapters.findLastIndex((c) => currentVideoTime >= c.start)

  return (
    <div className="flex flex-col mx-1 my-1 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl overflow-hidden shrink-0">
      <div className="flex items-center justify-between px-3 py-2 bg-indigo-100/50 dark:bg-indigo-900/50 border-b border-indigo-200 dark:border-indigo-800">
        <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400 font-semibold text-sm">
          <BrainCircuit size={16} />
          AI Video Özeti
        </div>
        <button
          onClick={onClose}
          title="Özeti gizle"
          className="text-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      <div className="p-3 text-sm text-zinc-800 dark:text-zinc-200 overflow-y-auto max-h-80 leading-relaxed">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-4 gap-3 text-indigo-500">
            <Loader2 size={24} className="animate-spin" />
            <span className="font-medium">Video analiz ediliyor...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 py-2">
            <p className="text-red-500 text-center">{error}</p>
            <button onClick={onRetry} className="text-indigo-500 underline cursor-pointer">
              Tekrar dene
            </button>
          </div>
        ) : (
          <>
            {data.overview && <p className="mb-3">{data.overview}</p>}
            <ol className="flex flex-col gap-1">
              {chapters.map((chapter, i) => (
                <li key={i}>
                  <button
                    onClick={() => onSeek(chapter.start)}
                    className={`w-full flex gap-2 text-left rounded-md px-2 py-1.5 transition-colors cursor-pointer ${
                      i === activeIndex
                        ? 'bg-indigo-200/70 dark:bg-indigo-800/50'
                        : 'hover:bg-indigo-100 dark:hover:bg-indigo-900/40'
                    }`}
                  >
                    <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 shrink-0 pt-0.5 min-w-10 text-right">
                      {formatTime(chapter.start)}
                    </span>
                    <span className="flex flex-col min-w-0">
                      <span className="font-semibold">{chapter.title}</span>
                      {chapter.points.map((point, j) => (
                        <span key={j} className="text-xs text-zinc-600 dark:text-zinc-400">
                          • {point}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}
