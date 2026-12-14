import { geoNaturalEarth1, geoPath } from 'd3-geo'
import type { FeatureCollection } from 'geojson'
import iso from 'i18n-iso-countries'
import { feature } from 'topojson-client'
import atlas from 'world-atlas/countries-110m.json'
import type { Ranked } from '../lib/enrich'
import { countryName } from '../lib/format'

const topology = atlas as never as { objects: { countries: never } }
const world = feature(topology as never, topology.objects.countries) as unknown as FeatureCollection
const path = geoPath(geoNaturalEarth1().fitSize([800, 420], world))

export default function WorldMap({ countries }: { countries: Ranked[] }) {
  const counts = new Map(countries.map((c) => [c.name, c.count]))
  const max = Math.max(1, ...counts.values())
  return (
    <svg viewBox="0 0 800 420" className="w-full" role="img" aria-label="Map of the countries your films came from">
      {world.features.map((country, i) => {
        const code = iso.numericToAlpha2(String(country.id)) ?? ''
        const count = counts.get(code) ?? 0
        return (
          <path
            key={i}
            d={path(country) ?? ''}
            fill={count ? (count / max > 0.5 ? '#00e054' : count / max > 0.15 ? '#0f9c4a' : '#1c6b41') : '#445566'}
            stroke="#2c3440"
          >
            <title>{count ? `${countryName(code)}: ${count}` : String(country.properties?.name ?? '')}</title>
          </path>
        )
      })}
    </svg>
  )
}
