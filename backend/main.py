import asyncio
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

COUNTS_URL = "https://api.hoyodecrimen.com/api/v1/cuadrantes/crimes/all/top/counts"
GEOJSON_URL = "https://api.hoyodecrimen.com/api/v1/cuadrantes/geojson"


@app.get("/api/heatmap-data")
async def heatmap_data():
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            counts_res, geojson_res = await asyncio.gather(
                client.get(COUNTS_URL),
                client.get(GEOJSON_URL),
            )
        counts_res.raise_for_status()
        geojson_res.raise_for_status()
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"Error fetching HoyoDeCrimen: {e}")

    counts_data = counts_res.json()
    geojson_data = geojson_res.json()

    conteos = counts_data.get("rows", [])
    features = geojson_data.get("features", [])
    print(f"Conteos: {len(conteos)} registros")
    print(f"GeoJSON: {len(features)} features")

    count_map: dict[str, float] = {}
    for item in conteos:
        cuadrante: str = item.get("cuadrante") or ""
        count: float = item.get("count") or 0
        if not cuadrante or cuadrante == "(NO ESPECIFICADO)":
            continue
        count_map[cuadrante] = count_map.get(cuadrante, 0) + count

    print(f"Cuadrantes mapeados: {len(count_map)}, max count: {max(count_map.values(), default=0)}")

    max_count = max(count_map.values(), default=1)

    points = []
    matched = 0
    for feature in features:
        props = feature.get("properties", {})
        cuadrante = props.get("cuadrante") or props.get("CUADRANTE") or ""
        count = count_map.get(cuadrante)
        if count is None:
            continue
        ring = (feature.get("geometry") or {}).get("coordinates", [[]])[0]
        if not ring:
            continue
        lat = sum(p[1] for p in ring) / len(ring)
        lng = sum(p[0] for p in ring) / len(ring)
        intensity = round(0.1 + (count / max_count) * 0.9, 4)
        points.append({"lat": lat, "lng": lng, "intensity": intensity})
        matched += 1

    print(f"Puntos generados: {len(points)} (matched {matched}/{len(features)} features)")
    return {"points": points}
