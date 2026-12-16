import { AlertCircle, CheckCircle2, Clock, Download, Loader2, RotateCcw, X } from 'lucide-react'

export default function DownloadsTab({ queue }) {
  const { items, retry, remove, clearHistory } = queue

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 text-zinc-500 gap-2 px-4 text-center">
        <Download size={32} strokeWidth={1} />
        <p className="text-sm">Henüz indirme yok</p>
        <p className="text-xs">Bir videonun altındaki "İndir" düğmesine basın</p>
      </div>
    )
  }

  const hasHistory = items.some((i) => i.status === 'done' || i.status === 'error')

  return (
    <div className="flex flex-col flex-1 overflow-hidden gap-2">
      {hasHistory && (
        <button
          onClick={clearHistory}
          className="self-end text-xs text-zinc-500 hover:text-red-400 cursor-pointer px-2 shrink-0"
        >
          Geçmişi temizle
        </button>
      )}

      <div className="flex flex-col gap-1.5 overflow-y-auto flex-1 pr-1">
        {/* En son eklenen en üstte */}
        {[...items].reverse().map((item) => (
          <div
            key={item.id}
            className="flex gap-3 p-3 rounded-lg bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800"
          >
            <span className="pt-0.5 shrink-0">
              {item.status === 'done' && <CheckCircle2 size={18} className="text-green-500" />}
              {item.status === 'error' && <AlertCircle size={18} className="text-red-500" />}
              {item.status === 'waiting' && <Clock size={18} className="text-zinc-400" />}
              {item.status === 'downloading' && (
                <Loader2 size={18} className="text-blue-500 animate-spin" />
              )}
            </span>

            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <span className="text-sm text-zinc-800 dark:text-zinc-200 line-clamp-2">
                {item.title}
              </span>
              <span className="text-xs text-zinc-500">
                {item.label}
                {item.status === 'waiting' && ' • Sırada bekliyor'}
                {item.status === 'downloading' && ` • ${item.progress || 'İndiriliyor...'}`}
                {item.status === 'done' &&
                  ` • İndirildi ${new Date(item.finishedAt).toLocaleString('tr-TR')}`}
                {item.status === 'error' && ' • İndirilemedi'}
              </span>
              {item.status === 'downloading' && (
                <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300"
                    style={{ width: `${Math.max(item.percent || 0, 5)}%` }}
                  />
                </div>
              )}
            </div>

            {(item.status === 'done' || item.status === 'error') && (
              <button
                onClick={() => retry(item.id)}
                title={item.status === 'error' ? 'Tekrar dene' : 'Tekrar indir'}
                className="self-center text-zinc-500 hover:text-blue-500 cursor-pointer shrink-0"
              >
                <RotateCcw size={15} />
              </button>
            )}
            {item.status !== 'downloading' && (
              <button
                onClick={() => remove(item.id)}
                title="Listeden kaldır"
                className="self-center text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
              >
                <X size={15} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
