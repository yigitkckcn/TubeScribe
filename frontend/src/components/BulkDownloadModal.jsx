import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { X, Download, Loader2 } from 'lucide-react'

const API = 'http://localhost:8000/api'

export default function BulkDownloadModal({ videos, onClose, onStart }) {
  const [formats, setFormats] = useState([])
  const [isLoadingFormats, setIsLoadingFormats] = useState(true)
  const [selectedFormatId, setSelectedFormatId] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchFormats() {
      if (videos.length === 0) return
      try {
        const { data } = await axios.get(`${API}/formats/${videos[0].id}`)
        setFormats(data.formats || [])
        if (data.formats?.length > 0) {
          setSelectedFormatId(data.formats[0].format_id)
        }
      } catch (err) {
        setError('Formatlar yüklenemedi.')
      } finally {
        setIsLoadingFormats(false)
      }
    }
    fetchFormats()
  }, [videos])

  function startBulkDownload() {
    const format = formats.find((f) => f.format_id === selectedFormatId)
    if (!format) return
    const label = format.format_id === 'mp3' ? 'MP3 (ses)' : `MP4 ${format.resolution}`
    onStart(videos, format.format_id, label)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Toplu İndirme ({videos.length} Video)
          </h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {error ? (
            <div className="text-red-500 text-sm mb-4">{error}</div>
          ) : isLoadingFormats ? (
            <div className="flex justify-center my-8 text-zinc-500">
              <Loader2 className="animate-spin" size={24} />
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Seçtiğiniz {videos.length} video için kaliteyi seçin. Videolar sırayla indirilir.
              </p>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Format ve Kalite
              </label>
              <select
                value={selectedFormatId}
                onChange={(e) => setSelectedFormatId(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-shadow"
              >
                {formats.map((fmt, idx) => (
                  <option key={idx} value={fmt.format_id}>
                    {fmt.ext.toUpperCase()} - {fmt.resolution ? fmt.resolution : 'Sadece Ses'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3 bg-zinc-50 dark:bg-zinc-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            İptal
          </button>
          <button
            onClick={startBulkDownload}
            disabled={isLoadingFormats || !selectedFormatId || !videos.length}
            className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Download size={16} />
            Başlat
          </button>
        </div>
      </div>
    </div>
  )
}
