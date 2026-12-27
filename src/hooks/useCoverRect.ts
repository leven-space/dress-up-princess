// 测量 object-fit: cover 背景下，图片在容器内的实际显示矩形（px）。
// 活动舞台的所有元素都用「背景源图百分比」定位，必须乘上这个真实矩形才不会错位。
// focusX / focusY（0–1）与 CSS object-position 一致：控制裁切时保留画面的哪一侧。

import { useLayoutEffect, useRef, useState } from 'react'

export interface CoverRect {
  left: number
  top: number
  width: number
  height: number
}

export function useCoverRect<T extends HTMLElement>(
  imgW = 1024,
  imgH = 1024,
  focusX = 0.5,
  focusY = 0.5,
) {
  const ref = useRef<T | null>(null)
  const [rect, setRect] = useState<CoverRect | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const cw = el.clientWidth
      const ch = el.clientHeight
      if (!cw || !ch) return
      const scale = Math.max(cw / imgW, ch / imgH)
      const width = imgW * scale
      const height = imgH * scale
      setRect({
        left: (cw - width) * focusX,
        top: (ch - height) * focusY,
        width,
        height,
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [imgW, imgH, focusX, focusY])

  return { ref, rect }
}
