import { dataUrlBytes, imageSize, splitDataUrl } from '../image/image'
import { repo } from './db'
import { uid, type LibraryImage, type Provenance } from './model'

/** 생성 결과·업로드 이미지를 보관함에 저장하고 id를 돌려줍니다. */
export async function saveImage(src: string, title: string, provenance: Provenance, extra: Partial<LibraryImage> = {}): Promise<string> {
  const { mime } = splitDataUrl(src)
  let dims: { width?: number; height?: number } = {}
  try {
    const s = await imageSize(src)
    dims = { width: s.width, height: s.height }
  } catch {
    /* SVG 등 크기를 못 읽어도 저장 */
  }
  const now = Date.now()
  const img: LibraryImage = { id: uid('img'), title, src, mimeType: mime, bytes: dataUrlBytes(src), provenance, createdAt: now, updatedAt: now, ...dims, ...extra }
  await repo.putImage(img)
  return img.id
}

/** 여러 장(레이어 묶음·스토리보드)을 같은 group으로 저장 */
export async function saveGroup(items: { src: string; title: string }[], provenance: Provenance, groupTitle: string): Promise<string> {
  const group = uid('grp')
  for (let i = 0; i < items.length; i++) {
    await saveImage(items[i].src, `${groupTitle} · ${items[i].title}`, provenance, { group, tags: [`order:${i}`] })
  }
  return group
}
