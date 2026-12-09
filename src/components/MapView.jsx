// Карта OpenStreetMap без ключа: маркер по координатам обращения
export default function MapView({ lat, lon, address }) {
  const la = Number(lat)
  const lo = Number(lon)
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return null
  const d = 0.006
  const bbox = [lo - d, la - d / 2, lo + d, la + d / 2].join(',')
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${la},${lo}`
  return (
    <div>
      <iframe className="map-frame" title="Карта" loading="lazy" src={src} />
      <div className="d-flex flex-wrap gap-2 mt-2">
        <a className="btn btn-soft btn-sm" href={`https://2gis.kg/geo/${lo},${la}`} target="_blank" rel="noreferrer">
          <i className="bi bi-signpost-2" />2ГИС
        </a>
        <a className="btn btn-soft btn-sm" href={`https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=17/${la}/${lo}`} target="_blank" rel="noreferrer">
          <i className="bi bi-map" />OpenStreetMap
        </a>
        <span className="small text-muted align-self-center">{address || `${la.toFixed(5)}, ${lo.toFixed(5)}`}</span>
      </div>
    </div>
  )
}
