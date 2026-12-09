// IndexedDB 보관함. API Key는 절대 저장하지 않습니다(저장 전 검사 포함).
// 추후 Firebase(Firestore/Storage)로 옮길 수 있도록 Repository 인터페이스로 분리했습니다.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { containsSecret } from '../security'
import type { ChapterProgress, LibraryImage, Textbook } from './model'

interface LTSchema extends DBSchema {
  images: { key: string; value: LibraryImage; indexes: { updatedAt: number } }
  textbooks: { key: string; value: Textbook; indexes: { updatedAt: number } }
  progress: { key: string; value: ChapterProgress }
}

export interface Repository {
  listImages(): Promise<LibraryImage[]>
  putImage(img: LibraryImage): Promise<void>
  deleteImage(id: string): Promise<void>
  listTextbooks(): Promise<Textbook[]>
  getTextbook(id: string): Promise<Textbook | undefined>
  putTextbook(tb: Textbook): Promise<void>
  deleteTextbook(id: string): Promise<void>
  listProgress(): Promise<ChapterProgress[]>
  putProgress(p: ChapterProgress): Promise<void>
}

/** 저장할 데이터에 API Key 형태의 문자열이 섞여 있으면 저장을 거부합니다. */
export function assertNoSecrets(value: unknown) {
  if (containsSecret(value)) {
    throw new Error('보안 정책: API Key로 보이는 값은 저장할 수 없습니다.')
  }
}

let dbp: Promise<IDBPDatabase<LTSchema>> | null = null
function db() {
  if (!dbp)
    dbp = openDB<LTSchema>('living-textbook', 1, {
      upgrade(d) {
        const i = d.createObjectStore('images', { keyPath: 'id' })
        i.createIndex('updatedAt', 'updatedAt')
        const t = d.createObjectStore('textbooks', { keyPath: 'id' })
        t.createIndex('updatedAt', 'updatedAt')
        d.createObjectStore('progress', { keyPath: 'chapterId' })
      },
    })
  return dbp
}

export const idbRepository: Repository = {
  async listImages() {
    return (await (await db()).getAll('images')).sort((a, b) => b.updatedAt - a.updatedAt)
  },
  async putImage(img) {
    assertNoSecrets(img)
    await (await db()).put('images', img)
    notify()
  },
  async deleteImage(id) {
    await (await db()).delete('images', id)
    notify()
  },
  async listTextbooks() {
    return (await (await db()).getAll('textbooks')).sort((a, b) => b.updatedAt - a.updatedAt)
  },
  async getTextbook(id) {
    return (await db()).get('textbooks', id)
  },
  async putTextbook(tb) {
    assertNoSecrets(tb)
    await (await db()).put('textbooks', tb)
    notify()
  },
  async deleteTextbook(id) {
    await (await db()).delete('textbooks', id)
    notify()
  },
  async listProgress() {
    return (await db()).getAll('progress')
  },
  async putProgress(p) {
    await (await db()).put('progress', p)
    notify()
  },
}

export const repo: Repository = idbRepository

// 간단한 변경 알림 (보관함 화면 갱신용)
const listeners = new Set<() => void>()
export function onRepoChange(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
function notify() {
  listeners.forEach((fn) => fn())
}
