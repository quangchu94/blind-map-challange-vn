import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const mapSourcePath = resolve('data/map-paths.ts')
const provinces34Path = resolve('data/provinces-34.ts')
const outputDir = resolve('public/blind-map-challenge')

const mapSource = await readFile(mapSourcePath, 'utf8')
const provinces34Source = await readFile(provinces34Path, 'utf8')

const mapPathsMatch = mapSource.match(/export const mapPaths:[\s\S]*?=\s*(\[[\s\S]*?\n\])/)
const outlineMatch = mapSource.match(/export const vietnamOutline\s*=\s*`([\s\S]*?)`\s*\.replace/)
const provinces34Match = provinces34Source.match(/export const provinces34:[\s\S]*?=\s*(\[[\s\S]*?\n\])/)

if (!mapPathsMatch || !outlineMatch || !provinces34Match) {
  throw new Error('Could not parse map data sources')
}

const mapPaths = Function(`"use strict"; return (${mapPathsMatch[1]});`)()
const provinces34 = Function(`"use strict"; return (${provinces34Match[1]});`)()
const vietnamOutline = outlineMatch[1].replace(/\\\r?\n/g, '').trim()

function tokenizePath(d) {
  return d.match(/[a-zA-Z]|[-+]?(?:\d*\.)?\d+(?:e[-+]?\d+)?/gi) ?? []
}

function formatNumber(value) {
  return Number(value.toFixed(2)).toString()
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function lerp(a, b, t) {
  return a + ((b - a) * t)
}

function splitLine(from, to, maxLength = 1.4) {
  const length = distance(from, to)
  if (length === 0) return []

  const count = Math.max(1, Math.ceil(length / maxLength))
  const segments = []
  let previous = from

  for (let step = 1; step <= count; step++) {
    const t = step / count
    const next = {
      x: lerp(from.x, to.x, t),
      y: lerp(from.y, to.y, t),
    }
    segments.push({ from: previous, to: next })
    previous = next
  }

  return segments
}

function cubicPoint(p0, p1, p2, p3, t) {
  const mt = 1 - t
  return {
    x: (mt ** 3 * p0.x) + (3 * mt ** 2 * t * p1.x) + (3 * mt * t ** 2 * p2.x) + (t ** 3 * p3.x),
    y: (mt ** 3 * p0.y) + (3 * mt ** 2 * t * p1.y) + (3 * mt * t ** 2 * p2.y) + (t ** 3 * p3.y),
  }
}

function quadraticPoint(p0, p1, p2, t) {
  const mt = 1 - t
  return {
    x: (mt ** 2 * p0.x) + (2 * mt * t * p1.x) + (t ** 2 * p2.x),
    y: (mt ** 2 * p0.y) + (2 * mt * t * p1.y) + (t ** 2 * p2.y),
  }
}

function parseSegments(d, pathId) {
  const tokens = tokenizePath(d)
  const segments = []
  let i = 0
  let command = ''
  let x = 0
  let y = 0
  let subpathStart = { x: 0, y: 0 }
  let lastCubicControl = null
  let lastQuadraticControl = null

  const isCommand = (token) => /^[a-zA-Z]$/.test(token)
  const hasNumber = () => i < tokens.length && !isCommand(tokens[i])
  const readNumber = () => Number(tokens[i++])
  const addSegment = (to) => {
    splitLine({ x, y }, to).forEach((segment) => {
      segments.push({ ...segment, pathId })
    })
    x = to.x
    y = to.y
  }
  const addCurveSegments = (points) => {
    let previous = points[0]
    for (let index = 1; index < points.length; index++) {
      splitLine(previous, points[index]).forEach((segment) => {
        segments.push({ ...segment, pathId })
      })
      previous = points[index]
    }
    const last = points[points.length - 1]
    x = last.x
    y = last.y
  }
  const absolutePoint = (point, relative) => (
    relative ? { x: point.x + x, y: point.y + y } : point
  )
  const resetCurveControls = () => {
    lastCubicControl = null
    lastQuadraticControl = null
  }

  const readPoint = (relative) => {
    const point = { x: readNumber(), y: readNumber() }
    return absolutePoint(point, relative)
  }

  const reflectPoint = (point) => {
    if (!point) return { x, y }
    return { x: (2 * x) - point.x, y: (2 * y) - point.y }
  }

  const addCubic = (c1, c2, to) => {
    const p0 = { x, y }
    const points = []
    for (let step = 0; step <= 8; step++) {
      points.push(cubicPoint(p0, c1, c2, to, step / 8))
    }
    addCurveSegments(points)
    lastCubicControl = c2
    lastQuadraticControl = null
  }

  const addQuadratic = (c1, to) => {
    const p0 = { x, y }
    const points = []
    for (let step = 0; step <= 8; step++) {
      points.push(quadraticPoint(p0, c1, to, step / 8))
    }
    addCurveSegments(points)
    lastQuadraticControl = c1
    lastCubicControl = null
  }

  const moveTo = (to) => {
    x = to.x
    y = to.y
  }

  while (i < tokens.length) {
    if (isCommand(tokens[i])) command = tokens[i++]
    const relative = command === command.toLowerCase()
    const cmd = command.toLowerCase()

    if (cmd === 'm') {
      const first = readPoint(relative)
      moveTo(first)
      subpathStart = { x, y }
      resetCurveControls()
      while (hasNumber()) {
        const to = readPoint(relative)
        addSegment(to)
      }
    } else if (cmd === 'l') {
      while (hasNumber()) {
        const to = readPoint(relative)
        addSegment(to)
      }
      resetCurveControls()
    } else if (cmd === 'h') {
      while (hasNumber()) {
        const nx = readNumber()
        addSegment({ x: relative ? x + nx : nx, y })
      }
      resetCurveControls()
    } else if (cmd === 'v') {
      while (hasNumber()) {
        const ny = readNumber()
        addSegment({ x, y: relative ? y + ny : ny })
      }
      resetCurveControls()
    } else if (cmd === 'c') {
      while (hasNumber()) {
        const c1 = readPoint(relative)
        const c2 = readPoint(relative)
        const to = readPoint(relative)
        addCubic(c1, c2, to)
      }
    } else if (cmd === 's') {
      while (hasNumber()) {
        const c1 = reflectPoint(lastCubicControl)
        const c2 = readPoint(relative)
        const to = readPoint(relative)
        addCubic(c1, c2, to)
      }
    } else if (cmd === 'q') {
      while (hasNumber()) {
        const c1 = readPoint(relative)
        const to = readPoint(relative)
        addQuadratic(c1, to)
      }
    } else if (cmd === 't') {
      while (hasNumber()) {
        const c1 = reflectPoint(lastQuadraticControl)
        const to = readPoint(relative)
        addQuadratic(c1, to)
      }
    } else if (cmd === 'a') {
      while (hasNumber()) {
        readNumber()
        readNumber()
        readNumber()
        readNumber()
        readNumber()
        const to = readPoint(relative)
        addSegment(to)
      }
      resetCurveControls()
    } else if (cmd === 'z') {
      addSegment({ ...subpathStart })
      command = ''
      resetCurveControls()
    } else {
      throw new Error(`Unsupported SVG path command "${command}" while generating borders`)
    }
  }

  return segments
}

function segmentsToPath(segments) {
  return segments
    .map(({ from, to }) => (
      `M ${formatNumber(from.x)} ${formatNumber(from.y)} L ${formatNumber(to.x)} ${formatNumber(to.y)}`
    ))
    .join(' ')
}

function midpoint(segment) {
  return {
    x: (segment.from.x + segment.to.x) / 2,
    y: (segment.from.y + segment.to.y) / 2,
  }
}

function segmentLength(segment) {
  return distance(segment.from, segment.to)
}

function pointToSegmentDistance(point, segment) {
  const dx = segment.to.x - segment.from.x
  const dy = segment.to.y - segment.from.y
  const lengthSquared = (dx * dx) + (dy * dy)
  if (lengthSquared === 0) return distance(point, segment.from)

  const t = Math.max(0, Math.min(1, (
    ((point.x - segment.from.x) * dx) + ((point.y - segment.from.y) * dy)
  ) / lengthSquared))
  const projection = {
    x: segment.from.x + (t * dx),
    y: segment.from.y + (t * dy),
  }
  return distance(point, projection)
}

function areMostlyParallel(a, b) {
  const al = segmentLength(a)
  const bl = segmentLength(b)
  if (al === 0 || bl === 0) return false

  const ax = (a.to.x - a.from.x) / al
  const ay = (a.to.y - a.from.y) / al
  const bx = (b.to.x - b.from.x) / bl
  const by = (b.to.y - b.from.y) / bl
  return Math.abs((ax * bx) + (ay * by)) > 0.74
}

function overlapsAlongAxis(a, b) {
  const al = segmentLength(a)
  if (al === 0) return false

  const ux = (a.to.x - a.from.x) / al
  const uy = (a.to.y - a.from.y) / al
  const project = (point) => ((point.x - a.from.x) * ux) + ((point.y - a.from.y) * uy)
  const aMin = 0
  const aMax = al
  const b1 = project(b.from)
  const b2 = project(b.to)
  const bMin = Math.min(b1, b2)
  const bMax = Math.max(b1, b2)
  const overlap = Math.min(aMax, bMax) - Math.max(aMin, bMin)

  return overlap > Math.min(0.55, al * 0.55)
}

function isSharedInternalSegment(segment, otherSegments) {
  const center = midpoint(segment)

  return otherSegments.some((other) => {
    if (segment.pathId === other.pathId) return false
    if (!areMostlyParallel(segment, other)) return false
    if (!overlapsAlongAxis(segment, other)) return false
    if (pointToSegmentDistance(center, other) > 1.15) return false
    if (pointToSegmentDistance(midpoint(other), segment) > 1.35) return false
    return true
  })
}

const segmentsByPathId = new Map(mapPaths.map((path) => [path.id, parseSegments(path.d, path.id)]))
const province34ByPathId = new Map()

provinces34.forEach((province) => {
  province.svgPathIds.forEach((svgPathId) => {
    province34ByPathId.set(svgPathId, province)
  })
})

const internalSegmentsByProvinceId = new Map()

provinces34.forEach((province) => {
  const provinceSegments = province.svgPathIds.flatMap((svgPathId) => segmentsByPathId.get(svgPathId) ?? [])
  const internalSegments = new Set()

  provinceSegments.forEach((segment) => {
    if (isSharedInternalSegment(segment, provinceSegments)) {
      internalSegments.add(segment)
    }
  })

  internalSegmentsByProvinceId.set(province.id, internalSegments)
})

const borderPaths63 = mapPaths.map((path) => ({ id: path.id, d: path.d }))
const borderPaths34 = mapPaths.map((path) => {
  const province = province34ByPathId.get(path.id)
  const internalSegments = province ? internalSegmentsByProvinceId.get(province.id) : new Set()
  const externalSegments = (segmentsByPathId.get(path.id) ?? []).filter(
    (segment) => !internalSegments.has(segment),
  )

  return {
    id: path.id,
    d: segmentsToPath(externalSegments),
  }
})

await mkdir(outputDir, { recursive: true })

const legacyOutputPath = resolve(outputDir, 'blind-map-paths.json')
const output63Path = resolve(outputDir, 'blind-map-paths-63.json')
const output34Path = resolve(outputDir, 'blind-map-paths-34.json')

const map63 = { mapPaths, borderPaths: borderPaths63, vietnamOutline }
const map34 = { mapPaths, borderPaths: borderPaths34, vietnamOutline }

await writeFile(legacyOutputPath, `${JSON.stringify(map63)}\n`)
await writeFile(output63Path, `${JSON.stringify(map63)}\n`)
await writeFile(output34Path, `${JSON.stringify(map34)}\n`)

console.log(`Generated ${legacyOutputPath}`)
console.log(`Generated ${output63Path}`)
console.log(`Generated ${output34Path}`)
