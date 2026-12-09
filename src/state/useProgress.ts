import { useCallback, useEffect, useState } from 'react'
import { onRepoChange, repo } from '../lib/store/db'
import type { ChapterProgress } from '../lib/store/model'

export function useAllProgress() {
  const [all, setAll] = useState<ChapterProgress[]>([])
  useEffect(() => {
    const load = () => repo.listProgress().then(setAll).catch(() => setAll([]))
    load()
    const off = onRepoChange(load)
    return () => { off() }
  }, [])
  return all
}

/** 학습 진행(단계 완료)과 실제 API 호출 성공을 분리해 기록합니다. */
export function useProgress(chapterId: string) {
  const [p, setP] = useState<ChapterProgress>({ chapterId, steps: {}, updatedAt: 0 })
  useEffect(() => {
    repo.listProgress().then((all) => {
      const found = all.find((x) => x.chapterId === chapterId)
      if (found) setP(found)
    }).catch(() => {})
  }, [chapterId])
  const update = useCallback((patch: Partial<ChapterProgress> | ((p: ChapterProgress) => Partial<ChapterProgress>)) => {
    setP((prev) => {
      const next = { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch), updatedAt: Date.now() }
      repo.putProgress(next).catch(() => {})
      return next
    })
  }, [])
  const mark = useCallback((step: string) => update((prev) => (prev.steps[step] ? {} : { steps: { ...prev.steps, [step]: true } })), [update])
  return { progress: p, mark, update }
}
