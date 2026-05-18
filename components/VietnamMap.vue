<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import { Icon } from '@iconify/vue'
import type { MapVersion, Province } from '../types'
import { buildSvgPathProvinceMap, getProvinceDataset, getProvinceSvgPathIds } from '../data/province-datasets'
import { useMapZoom } from '../composables/useMapZoom'

type MapPathData = { id: string; d: string; cx: number; cy: number }
type MapBorderData = { id: string; d: string }

const props = defineProps<{
  gameProvinces: Province[]
  placedProvinces: Map<string, { provinceId: string; status: string; attempts: number }>
  selectedProvinceId: string | null
  hintedProvinceId: string | null
  wrongProvinceId: string | null
  difficulty: string
  mapVersion: MapVersion
}>()

const emit = defineEmits<{
  (e: 'drop', provinceId: string, svgPathId: string): void
  (e: 'click-province', svgPathId: string): void
}>()

const hoveredPath = ref<string | null>(null)
const mapContainer = ref<HTMLDivElement | null>(null)
const zoom = useMapZoom(mapContainer)
const isMobile = ref(false)

const mapPaths = ref<MapPathData[]>([])
const borderPaths = ref<MapBorderData[]>([])
const vietnamOutline = ref('')
const mapDataLoading = ref(true)

const provinceDataset = computed(() => getProvinceDataset(props.mapVersion))
const svgIdToProvince = computed(() => buildSvgPathProvinceMap(provinceDataset.value))
const provinceById = computed(() => {
  const map = new Map<string, Province>()
  provinceDataset.value.forEach((province) => map.set(province.id, province))
  return map
})

async function loadMapData() {
  mapDataLoading.value = true
  const fileName = props.mapVersion === 'v2025-34'
    ? 'blind-map-paths-34.json'
    : 'blind-map-paths-63.json'
  const response = await fetch(`/blind-map-challenge/${fileName}`)
  const mapData = (await response.json()) as {
    mapPaths: MapPathData[]
    borderPaths?: MapBorderData[]
    vietnamOutline: string
  }
  mapPaths.value = mapData.mapPaths
  borderPaths.value = mapData.borderPaths ?? mapData.mapPaths.map((p) => ({ id: p.id, d: p.d }))
  vietnamOutline.value = mapData.vietnamOutline
  mapDataLoading.value = false
}

onMounted(async () => {
  isMobile.value = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  )
  await loadMapData()
})

watch(() => props.mapVersion, () => {
  void loadMapData()
})

const correctSvgIds = computed(() => {
  const ids = new Set<string>()
  props.placedProvinces.forEach((placed) => {
    if (placed.status === 'correct') {
      const province = provinceById.value.get(placed.provinceId)
      if (province) {
        getProvinceSvgPathIds(province).forEach((svgPathId) => ids.add(svgPathId))
      }
    }
  })
  return ids
})

const zoneColors: Record<string, { fill: string; stroke: string }> = {
  'Báº¯c': { fill: '#38BDF8', stroke: '#7DD3FC' },
  Trung: { fill: '#34D399', stroke: '#6EE7B7' },
  Nam: { fill: '#FBBF24', stroke: '#FCD34D' },
}

function getProvinceForSvgId(svgPathId: string): Province | undefined {
  return svgIdToProvince.value.get(svgPathId)
}

function getProvinceIdForSvgId(svgPathId: string): string | null {
  return getProvinceForSvgId(svgPathId)?.id ?? null
}

function isSameProvinceState(stateId: string | null, svgPathId: string): boolean {
  if (!stateId) return false
  if (stateId === svgPathId) return true
  return stateId === getProvinceIdForSvgId(svgPathId)
}

function isHoveredSvgId(svgPathId: string): boolean {
  if (!hoveredPath.value) return false
  return getProvinceIdForSvgId(hoveredPath.value) === getProvinceIdForSvgId(svgPathId)
}

function getZoneForSvgId(svgPathId: string): string {
  return getProvinceForSvgId(svgPathId)?.zone ?? 'Báº¯c'
}

function getPathFill(svgPathId: string): string {
  if (isSameProvinceState(props.wrongProvinceId, svgPathId)) return '#FF6B4A'
  if (isSameProvinceState(props.hintedProvinceId, svgPathId)) return 'rgba(56, 189, 248, 0.45)'
  if (correctSvgIds.value.has(svgPathId)) {
    return zoneColors[getZoneForSvgId(svgPathId)]?.fill ?? '#38BDF8'
  }
  if (isHoveredSvgId(svgPathId) && props.selectedProvinceId) return '#1E3A52'
  if (isHoveredSvgId(svgPathId)) return '#1A3040'
  return '#14283A'
}

function getPathStroke(svgPathId: string): string {
  if (isSameProvinceState(props.wrongProvinceId, svgPathId)) return '#FF6B4A'
  if (isSameProvinceState(props.hintedProvinceId, svgPathId)) return '#38BDF8'
  if (correctSvgIds.value.has(svgPathId)) {
    return zoneColors[getZoneForSvgId(svgPathId)]?.stroke ?? '#7DD3FC'
  }
  if (isHoveredSvgId(svgPathId)) return '#38BDF8'
  return '#1E3448'
}

function getStrokeWidth(svgPathId: string): number {
  if (isSameProvinceState(props.wrongProvinceId, svgPathId)) return 2
  if (isSameProvinceState(props.hintedProvinceId, svgPathId)) return 2
  if (correctSvgIds.value.has(svgPathId)) return 1.2
  if (isHoveredSvgId(svgPathId)) return 1.5
  return 0.8
}

function shouldRenderBorder(svgPathId: string): boolean {
  return svgPathId !== 'hanoi'
}

function shouldShowLabel(svgPathId: string): boolean {
  const province = getProvinceForSvgId(svgPathId)
  return !!province && correctSvgIds.value.has(svgPathId) && province.svgPathId === svgPathId
}

const showLabels = computed(() => zoom.scale.value >= 1.5)

function onDragOver(e: DragEvent) {
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
}

function onDrop(e: DragEvent, svgPathId: string) {
  e.preventDefault()
  const provinceId = e.dataTransfer?.getData('text/plain')
  if (provinceId) emit('drop', provinceId, svgPathId)
}

function onPathClick(svgPathId: string) {
  if (zoom.wasDragging.value) return
  emit('click-province', svgPathId)
}

function onMouseEnter(svgPathId: string) {
  hoveredPath.value = svgPathId
}

function onMouseLeave() {
  hoveredPath.value = null
}

const hoveredProvinceName = computed(() => {
  if (!hoveredPath.value) return ''
  const province = getProvinceForSvgId(hoveredPath.value)
  if (!province) return ''
  if (getProvinceSvgPathIds(province).some((svgPathId) => correctSvgIds.value.has(svgPathId))) {
    return province.name
  }
  return ''
})
</script>

<template>
  <div class="relative w-full h-full select-none">
    <div v-if="mapDataLoading" class="absolute inset-0 flex items-center justify-center bg-bg-base">
      <Icon icon="lucide:loader-circle" class="size-8 text-accent-sky animate-spin" />
    </div>

    <div
      v-if="!mapDataLoading"
      ref="mapContainer"
      class="relative w-full h-full overflow-hidden touch-none"
      :class="{ 'cursor-grabbing': zoom.isPanning.value, 'cursor-grab': !zoom.isPanning.value }"
    >
      <div
        class="w-full h-full flex items-center justify-center transition-transform duration-100 ease-out will-change-transform"
        :style="{ transform: zoom.transform.value, transformOrigin: 'center center' }"
      >
        <svg
          viewBox="-20 -20 743 920"
          class="w-full h-full max-h-[80vh] md:max-h-full"
          preserveAspectRatio="xMidYMid meet"
          shape-rendering="geometricPrecision"
        >
          <defs>
            <radialGradient id="sea-gradient" cx="50%" cy="40%" r="65%">
              <stop offset="0%" stop-color="#0D2137" />
              <stop offset="100%" stop-color="#081420" />
            </radialGradient>
            <filter id="glow-correct" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-hint" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="-20" y="-20" width="743" height="920" fill="url(#sea-gradient)" />
          <path :d="vietnamOutline" fill="none" stroke="#1E3448" stroke-width="3" opacity="0.3" />

          <g>
            <path
              v-for="p in mapPaths"
              :key="'fill-' + p.id"
              :d="p.d"
              :fill="getPathFill(p.id)"
              stroke="none"
              class="map-province-fill"
              :class="{
                'animate-shake': isSameProvinceState(wrongProvinceId, p.id),
                'animate-pulse-hint': isSameProvinceState(hintedProvinceId, p.id),
                'province-correct': correctSvgIds.has(p.id),
                'province-hovered': isHoveredSvgId(p.id) && selectedProvinceId,
              }"
              :filter="
                isMobile
                  ? undefined
                  : isSameProvinceState(hintedProvinceId, p.id)
                    ? 'url(#glow-hint)'
                    : correctSvgIds.has(p.id)
                      ? 'url(#glow-correct)'
                      : undefined
              "
              @mouseenter="onMouseEnter(p.id)"
              @mouseleave="onMouseLeave()"
              @dragover="onDragOver"
              @drop="(e: DragEvent) => onDrop(e, p.id)"
              @click="onPathClick(p.id)"
            />
          </g>

          <g>
            <path
              v-for="p in borderPaths"
              v-show="shouldRenderBorder(p.id)"
              :key="'border-' + p.id"
              :d="p.d"
              fill="none"
              :stroke="getPathStroke(p.id)"
              :stroke-width="getStrokeWidth(p.id)"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="map-province-border"
            />
          </g>

          <g v-if="showLabels">
            <template v-for="p in mapPaths" :key="'label-' + p.id">
              <text
                v-if="shouldShowLabel(p.id)"
                :x="p.cx"
                :y="p.cy"
                text-anchor="middle"
                dominant-baseline="central"
                fill="#F0EDE6"
                :font-size="Math.max(5, 8 / zoom.scale.value)"
                font-family="'Be Vietnam Pro', sans-serif"
                font-weight="600"
                class="pointer-events-none select-none"
                opacity="0.9"
              >
                {{ getProvinceForSvgId(p.id)?.shortName }}
              </text>
            </template>
          </g>

          <g v-if="!showLabels">
            <template v-for="p in mapPaths" :key="'dot-' + p.id">
              <circle
                v-if="shouldShowLabel(p.id)"
                :cx="p.cx"
                :cy="p.cy"
                r="2"
                fill="#F0EDE6"
                opacity="0.6"
                class="pointer-events-none"
              />
            </template>
          </g>
        </svg>
      </div>
    </div>

    <Transition name="tooltip">
      <div
        v-if="hoveredProvinceName"
        class="absolute top-3 left-1/2 -translate-x-1/2 border border-accent-sky/30 bg-bg-surface/90 backdrop-blur-sm px-3 py-1.5 text-xs font-display text-accent-sky pointer-events-none z-10 whitespace-nowrap"
      >
        {{ hoveredProvinceName }}
      </div>
    </Transition>

    <div class="absolute bottom-3 right-3 flex flex-col gap-1.5 z-10">
      <button class="zoom-btn" title="Phóng to" @click="zoom.zoomIn()">
        <Icon icon="lucide:plus" class="size-4" />
      </button>
      <div class="border border-border-default bg-bg-surface/90 backdrop-blur-sm px-1.5 py-0.5 text-[10px] font-display text-text-dim text-center min-w-[36px] tabular-nums">
        {{ zoom.zoomPercent.value }}%
      </div>
      <button class="zoom-btn" title="Thu nhỏ" @click="zoom.zoomOut()">
        <Icon icon="lucide:minus" class="size-4" />
      </button>
      <button class="zoom-btn mt-1" title="Đặt lại zoom" @click="zoom.resetZoom()">
        <Icon icon="lucide:maximize-2" class="size-3.5" />
      </button>
    </div>

    <div class="absolute bottom-3 left-3 flex flex-col gap-1 z-10">
      <div class="flex items-center gap-1.5 text-[10px] font-display text-text-dim">
        <span class="inline-block w-2 h-2 rounded-full bg-[#38BDF8]" />
        Bắc
      </div>
      <div class="flex items-center gap-1.5 text-[10px] font-display text-text-dim">
        <span class="inline-block w-2 h-2 rounded-full bg-[#34D399]" />
        Trung
      </div>
      <div class="flex items-center gap-1.5 text-[10px] font-display text-text-dim">
        <span class="inline-block w-2 h-2 rounded-full bg-[#FBBF24]" />
        Nam
      </div>
    </div>
  </div>
</template>

<style scoped>
.will-change-transform {
  will-change: transform;
}

.map-province-fill {
  transition:
    fill 0.2s ease;
  cursor: pointer;
}

.map-province-border {
  pointer-events: none;
  transition:
    stroke 0.2s ease,
    stroke-width 0.15s ease;
}

.province-hovered {
  filter: brightness(1.3);
}

.zoom-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--color-border-default);
  background: color-mix(in srgb, var(--color-bg-surface) 90%, transparent);
  backdrop-filter: blur(8px);
  color: var(--color-text-secondary);
  transition: all 0.15s ease;
}
.zoom-btn:hover {
  border-color: var(--color-accent-sky);
  color: var(--color-accent-sky);
  background: var(--color-bg-elevated);
}
.zoom-btn:active {
  transform: scale(0.92);
}

@keyframes shake {
  0%,
  100% {
    transform: translateX(0);
  }
  20% {
    transform: translateX(-3px);
  }
  40% {
    transform: translateX(3px);
  }
  60% {
    transform: translateX(-3px);
  }
  80% {
    transform: translateX(3px);
  }
}

@keyframes pulse-hint {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

.animate-shake {
  animation: shake 0.5s ease-in-out;
}

.animate-pulse-hint {
  animation: pulse-hint 0.7s ease-in-out 3;
}

.tooltip-enter-active,
.tooltip-leave-active {
  transition: all 0.15s ease;
}
.tooltip-enter-from,
.tooltip-leave-to {
  opacity: 0;
  transform: translate(-50%, -4px);
}
</style>
