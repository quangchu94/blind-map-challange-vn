import type { MapVersion, Province } from '../types'
import { provinces } from './provinces'
import { provinces34 } from './provinces-34'

export const DEFAULT_MAP_VERSION: MapVersion = 'v2025-34'

const datasets: Record<MapVersion, Province[]> = {
  'v2025-34': provinces34,
  v63: provinces,
}

export function getProvinceDataset(mapVersion: MapVersion = DEFAULT_MAP_VERSION): Province[] {
  return datasets[mapVersion] ?? datasets[DEFAULT_MAP_VERSION]
}

export function getProvinceSvgPathIds(province: Province): string[] {
  return province.svgPathIds?.length ? province.svgPathIds : [province.svgPathId]
}

export function buildSvgPathProvinceMap(provinceDataset: Province[]): Map<string, Province> {
  const map = new Map<string, Province>()
  provinceDataset.forEach((province) => {
    getProvinceSvgPathIds(province).forEach((svgPathId) => {
      map.set(svgPathId, province)
    })
  })
  return map
}

export function findProvinceBySvgPathId(
  provinceDataset: Province[],
  svgPathId: string,
): Province | undefined {
  return buildSvgPathProvinceMap(provinceDataset).get(svgPathId)
}
