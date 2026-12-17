import { Image as ImageIcon } from 'lucide-react'
import { resolveAssetUrl } from '../data/assets'
import type { CollageLayout } from '../types/pinora'

interface BoardCollageProps {
  title: string
  images: string[]
  layout: CollageLayout
}

export function BoardCollage({ title, images, layout }: BoardCollageProps) {
  const resolved = images
    .map((src) => resolveAssetUrl(src))
    .filter((src): src is string => Boolean(src))

  if (resolved.length === 0) {
    return (
      <div className="flex h-[176px] w-full items-center justify-center rounded-[20px] bg-gradient-to-br from-brand-soft via-periwinkle/65 to-blush/60 text-brand/45">
        <ImageIcon className="h-9 w-9" />
      </div>
    )
  }

  const imgClass =
    'h-full w-full object-cover transition-transform duration-500 ease-out group-hover/cover:scale-[1.04]'

  if (layout === 'single-tall' || resolved.length === 1) {
    const heightClass = layout === 'single-tall' ? 'h-[268px]' : 'h-[188px]'
    return (
      <div className={`w-full overflow-hidden rounded-[20px] bg-brand-mist ${heightClass}`}>
        <img src={resolved[0]} alt={title} loading="lazy" className={imgClass} />
      </div>
    )
  }

  if (layout === 'feature-left' && resolved.length >= 3) {
    return (
      <div className="grid h-[206px] w-full grid-cols-3 grid-rows-2 gap-1 overflow-hidden rounded-[20px] bg-white/75 dark:bg-[#120e1e]/75">
        <div className="col-span-2 row-span-2 overflow-hidden bg-brand-mist">
          <img src={resolved[0]} alt={title} loading="lazy" className={imgClass} />
        </div>
        <div className="overflow-hidden bg-brand-mist">
          <img src={resolved[1]} alt={`${title} — ภาพประกอบ 2`} loading="lazy" className={imgClass} />
        </div>
        <div className="overflow-hidden bg-brand-mist">
          <img src={resolved[2]} alt={`${title} — ภาพประกอบ 3`} loading="lazy" className={imgClass} />
        </div>
      </div>
    )
  }

  return (
    <div className="grid h-[196px] w-full grid-cols-2 gap-1 overflow-hidden rounded-[20px] bg-white/75 dark:bg-[#120e1e]/75">
      <div className="overflow-hidden bg-brand-mist">
        <img src={resolved[0]} alt={title} loading="lazy" className={imgClass} />
      </div>
      <div className="overflow-hidden bg-brand-mist">
        <img src={resolved[1]} alt={`${title} — ภาพประกอบ 2`} loading="lazy" className={imgClass} />
      </div>
    </div>
  )
}
