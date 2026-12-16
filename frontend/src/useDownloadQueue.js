import axios from 'axios'
import { useEffect, useRef, useState } from 'react'

const API = 'http://localhost:8000/api'
const STORAGE_KEY = 'downloadQueue'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function loadItems() {
  try {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(items) ? items : []
  } catch {
    return []
  }
}

function saveFileToBrowser(taskId) {
  const iframe = document.createElement('iframe')
  iframe.style.display = 'none'
  iframe.src = `${API}/download/file/${taskId}`
  document.body.appendChild(iframe)
  setTimeout(() => iframe.remove(), 60000)
}

// İndirme kuyruğu ve geçmişi: tarayıcıda saklanır, sayfa yenilense de kaldığı yerden sürer.
export default function useDownloadQueue() {
  const [items, setItems] = useState(loadItems)
  const itemsRef = useRef(items)

  useEffect(() => {
    itemsRef.current = items
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  // Sırayla, tek seferde bir indirme
  const active =
    items.find((i) => i.status === 'downloading') || items.find((i) => i.status === 'waiting')
  const activeId = active?.id

  useEffect(() => {
    if (!activeId) return
    let cancelled = false
    const patch = (changes) =>
      setItems((prev) => prev.map((i) => (i.id === activeId ? { ...i, ...changes } : i)))

    async function run() {
      let taskId = itemsRef.current.find((i) => i.id === activeId)?.taskId
      let restarts = 0

      while (true) {
        await sleep(1500)
        if (cancelled) return
        const item = itemsRef.current.find((i) => i.id === activeId)
        if (!item) return

        try {
          if (!taskId) {
            const { data } = await axios.post(`${API}/download/start`, {
              video_id: item.videoId,
              format_id: item.formatId,
            })
            taskId = data.task_id
            patch({ status: 'downloading', taskId, progress: 'Başlatılıyor...', percent: 0 })
            continue
          }

          const { data } = await axios.get(`${API}/download/status/${taskId}`)
          if (cancelled) return
          if (data.error) {
            patch({ status: 'error', taskId: null })
            return
          }
          if (data.ready) {
            saveFileToBrowser(taskId)
            patch({ status: 'done', taskId: null, percent: 100, finishedAt: Date.now() })
            return
          }
          patch({ percent: data.percent || 0, progress: data.progress })
        } catch (err) {
          // Görev sunucuda yoksa (sunucu yeniden başlamış) indirmeyi baştan başlat
          if (err.response?.status === 404 && restarts < 2) {
            restarts += 1
            taskId = null
          } else if (err.response) {
            patch({ status: 'error', taskId: null })
            return
          } else {
            patch({ progress: 'Sunucuya ulaşılamıyor, tekrar denenecek...' })
          }
        }
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [activeId])

  return {
    items,
    // videos: [{ id, title }]
    add(videos, formatId, label) {
      const added = videos.map((video) => ({
        id: crypto.randomUUID(),
        videoId: video.id,
        title: video.title,
        formatId,
        label,
        status: 'waiting',
        percent: 0,
        addedAt: Date.now(),
      }))
      setItems((prev) => [...prev, ...added])
    },
    retry(id) {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: 'waiting', percent: 0 } : i)),
      )
    },
    remove(id) {
      setItems((prev) => prev.filter((i) => i.id !== id))
    },
    clearHistory() {
      setItems((prev) => prev.filter((i) => i.status === 'waiting' || i.status === 'downloading'))
    },
  }
}
