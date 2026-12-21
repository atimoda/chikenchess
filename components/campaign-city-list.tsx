'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { CAMPAIGNS, citiesInCampaign } from '@/lib/campaigns'
import { getCityEras, type CityData } from '@/lib/cities-data'
import { cityFlagColor } from '@/lib/globe-flags'
import styles from './campaign-city-list.module.css'
import { useT } from '@/lib/i18n'

// Delay between rows when the list appears or vanishes; matches the CSS.
const ROW_STEP_MS = 18

export function CampaignCityList({ cities, conqueredCities = [], openCityIds = [], onFocus, onOpen, focusedCityId, pinHoveredCityId, leaving = false }: {
  cities: CityData[]
  conqueredCities?: string[]
  openCityIds?: string[]
  onFocus: (cityId: string | null) => void
  onOpen: (city: CityData) => void
  focusedCityId?: string | null
  pinHoveredCityId?: string | null
  /** Entering a city: rows vanish one by one, first to last. */
  leaving?: boolean
}) {
  const t = useT()
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; y: number; scroll: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const [expanded, setExpanded] = useState(false)
  const [collapsing, setCollapsing] = useState(false)
  const lastHoveredCity = useRef<string | null>(null)
  const previousOpenCityIds = useRef<string[]>([])
  const previousExpanded = useRef(expanded)
  const openCityKey = openCityIds.join('\u0000')
  // Rows slide in one after another, campaign titles included.
  const rowIndex = useMemo(() => {
    const order = new Map<string, number>()
    for (const campaign of CAMPAIGNS) {
      order.set(campaign.id, order.size)
      for (const city of citiesInCampaign(cities, campaign.id)) order.set(city.id, order.size)
    }
    return order
  }, [cities])
  const hidingRows = leaving || collapsing
  // Collapsing Campanhas lets the last row vanish before the list closes.
  useEffect(() => {
    if (!collapsing) return
    const timeout = window.setTimeout(() => { setExpanded(false); setCollapsing(false) }, rowIndex.size * ROW_STEP_MS + 40)
    return () => window.clearTimeout(timeout)
  }, [collapsing, rowIndex])
  useEffect(() => {
    const wheelOverList = (event: WheelEvent) => {
      const container = viewport.current
      // Blank areas pass pointer events to the globe's canvas. Mirror that
      // wheel input into the list without blocking the globe's own zoom.
      if (!container || !(event.target instanceof HTMLCanvasElement) || !container.getClientRects().length) return
      const rect = container.getBoundingClientRect()
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? rect.height : 1
      container.scrollTop += event.deltaY * unit
    }
    window.addEventListener('wheel', wheelOverList, { capture: true, passive: true })
    return () => window.removeEventListener('wheel', wheelOverList, true)
  }, [])
  useEffect(() => {
    const newlyOpenedCityId = [...openCityIds].reverse().find(cityId => !previousOpenCityIds.current.includes(cityId))
    previousOpenCityIds.current = [...openCityIds]
    const justExpanded = expanded && !previousExpanded.current
    previousExpanded.current = expanded

    const centerCityInList = (cityId: string) => {
      const container = viewport.current
      if (!container || drag.current) return
      const row = [...container.querySelectorAll<HTMLButtonElement>('button[data-city-id]')]
        .find(button => button.dataset.cityId === cityId)
      if (!row || !row.getClientRects().length) return
      const containerRect = container.getBoundingClientRect()
      const rowRect = row.getBoundingClientRect()
      const top = container.scrollTop + rowRect.top - containerRect.top - (containerRect.height - rowRect.height) / 2
      container.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    }

    const popupCityToCenter = newlyOpenedCityId ?? (justExpanded ? openCityIds.at(-1) : undefined)
    if (popupCityToCenter) {
      centerCityInList(popupCityToCenter)
      return
    }
    if (!pinHoveredCityId) return
    const timeout = window.setTimeout(() => centerCityInList(pinHoveredCityId), 1000)
    return () => window.clearTimeout(timeout)
  }, [pinHoveredCityId, openCityKey, expanded])
  const playHover = (cityId: string) => {
    if (lastHoveredCity.current === cityId) return
    lastHoveredCity.current = cityId
    window.dispatchEvent(new CustomEvent('map-city-hover', { detail: { cityId } }))
  }

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    drag.current = { id: event.pointerId, y: event.clientY, scroll: viewport.current?.scrollTop ?? 0, moved: false }
  }
  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId || !viewport.current) return
    const distance = event.clientY - current.y
    if (!current.moved && Math.abs(distance) < 5) return
    if (!current.moved) {
      current.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    viewport.current.scrollTop = current.scroll - distance
    suppressClick.current = true
    onFocus(null)
  }
  const pointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    drag.current = null
    window.setTimeout(() => { suppressClick.current = false }, 0)
  }

  return <aside data-pad-zone="cities" data-pad-list className="absolute left-3 md:left-6 top-[6.25rem] md:top-24 bottom-0 z-40 flex w-[min(30rem,calc(100vw-1rem))] flex-col pointer-events-none pl-2" aria-label={t("Campanhas e cidades")}>
    <button type="button" data-chicken-platform data-chicken-id="campaign:toggle" className="pointer-events-auto md:hidden mb-2 -ml-2 self-start rounded-md border border-white/20 bg-[#10131c]/90 px-3 py-2 text-left text-[13px] text-white" onClick={() => { if (collapsing) return; if (expanded) setCollapsing(true); else setExpanded(true) }} aria-expanded={expanded && !collapsing}>{t('Campanhas')} {expanded && !collapsing ? '−' : '+'}</button>
    <div ref={viewport} data-chicken-clip className={`${expanded ? 'block' : 'hidden md:block'} ${styles.viewport} ${hidingRows ? styles.leaving : ''} pointer-events-none min-h-0 flex-1 overflow-y-auto overscroll-contain pb-24 text-[13px] select-none`}
      onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onPointerLeave={() => onFocus(null)}
      onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation() } }}>
      {CAMPAIGNS.map((campaign, index) => <section key={campaign.id} className={index === 0 ? undefined : 'mt-5 sm:mt-[22px] md:mt-[26px]'}>
        <h2 style={{ fontFamily: '"Bitcount Prop Single", sans-serif', fontVariantNumeric: 'tabular-nums', '--row': rowIndex.get(campaign.id) } as CSSProperties} className={`${styles.row} m-0 text-[14.5px] font-semibold uppercase leading-5 tracking-[0.025em] text-[#b6c9bb]/50 sm:text-base sm:leading-[22px] md:text-[18.5px] md:leading-[26px]`}><span data-chicken-platform={!hidingRows ? '' : undefined} data-chicken-id={`campaign:${campaign.id}`} className="inline-block">{t(campaign.name)}</span></h2>
        <ul className="space-y-0">
          {citiesInCampaign(cities, campaign.id).map(city => {
            const conquered = getCityEras(city).some(era => conqueredCities.includes(era.id))
            const active = focusedCityId === city.id || pinHoveredCityId === city.id || openCityIds.includes(city.id)
            return <li key={city.id} className={styles.row} style={{ '--row': rowIndex.get(city.id) } as CSSProperties}>
              <button type="button" data-city-id={city.id} data-active={active} style={{ '--city-color': city.color, fontFamily: '"Bitcount Prop Single", sans-serif', fontVariantNumeric: 'tabular-nums', zIndex: active ? 1 : undefined } as CSSProperties} className={`${styles.cityButton} pointer-events-none relative inline-flex w-full max-w-full items-center gap-1.5 text-left text-[14.5px] font-semibold uppercase leading-5 tracking-[0.025em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary cursor-pointer sm:text-base sm:leading-[22px] md:text-[18.5px] md:leading-[26px]`}
                onPointerEnter={() => { onFocus(city.id); playHover(city.id) }} onFocus={() => { onFocus(city.id); playHover(city.id) }} onPointerLeave={() => { if (lastHoveredCity.current === city.id) lastHoveredCity.current = null; onFocus(null) }} onBlur={() => onFocus(null)}
                onClick={() => { if (!suppressClick.current) { onFocus(city.id); onOpen(city) } }}>
                <span data-chicken-platform={!hidingRows ? '' : undefined} data-chicken-id={`city:${city.id}`} className="pointer-events-auto shrink-0">{city.year} {city.name}</span>
                {active && <span className={styles.genre}>{city.genre}</span>}
                {conquered && <span className={`${styles.flagIcon} ${active ? styles.flagIconActive : ''}`} style={{ '--flag-color': cityFlagColor(city.color) } as CSSProperties} aria-label={t("Conquistada")} title={t("Conquistada")}><svg viewBox="0 0 16 16" aria-hidden="true"><path className={styles.flagPole} d="M3.2 14V2.2"/><path className={styles.flagCloth} d="M3.7 2.7c3-1.6 5 1.1 9-.4v5.2c-3.8 1.5-6-1.1-9 .4z"/></svg></span>}
              </button>
            </li>
          })}
        </ul>
      </section>)}
    </div>
  </aside>
}
