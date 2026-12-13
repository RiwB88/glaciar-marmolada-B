# glaciar-marmolada-B

APAIT · Proyecto GEE · Grupo B (curso 2026–2027): glaciar de la Marmolada (Dolomitas, Italia).

Scripts de Google Earth Engine (Sentinel-2 L1C) para responder a dos preguntas:

1. ¿Cuánta superficie de hielo perdió el glaciar de la Marmolada entre 2016 y 2022, y a qué altitud?
2. ¿Se puede detectar con Sentinel-2 la cicatriz y el depósito del colapso del 3 de julio de 2022?

## Orden de ejecución

Los scripts no usan importaciones ni assets: el AOI, las fechas, los parámetros y los puntos de validación están en el propio código.

| Orden | Script | Qué hace |
| --- | --- | --- |
| 1 | [`datos.js`](datos.js) | Número de escenas de cada composite, nubosidad en el AOI frente a la tesela (jun–ago 2022) y elección de las fechas pre y post del colapso |
| 2 | [`deshielo_anual.js`](deshielo_anual.js) | Parte 1: NDSI, umbral 0,40 frente a Otsu, serie anual 2016–2022, hielo perdido, franjas de altitud, validación con puntos fotointerpretados y exportación |
| 3 | [`colapso.js`](colapso.js) | Parte 2: dNDSI entre el 17 jun y el 12 jul de 2022, umbral de Otsu, limpieza, depósito de la avalancha y exportación |

## Qué script genera cada figura y cada cifra de la presentación

| Diapositiva | Figura o cifra | Script | Dónde |
| --- | --- | --- | --- |
| 3. Datos | Escenas por composite (10, 9, 9, 9, 10, 10, 10) | `datos.js` | Bloque 2, consola: «Escenas en el composite …» |
| 3–4. Datos | Nubosidad en el AOI frente a la tesela; 27/06 y 02/07 descartadas | `datos.js` | Bloque 3, gráfico de columnas |
| 3, 7. Datos | Imágenes PRE (17/06/2022) y POST (12/07/2022) | `datos.js` | Bloques 3a y 3b |
| 5. Método | Histograma de NDSI y umbral de Otsu; superficie 2022 con 0,40 y con Otsu | `deshielo_anual.js` | Bloque 1b |
| 6. Resultados | Serie anual de superficie de hielo y nieve (ha) | `deshielo_anual.js` | Gráfico «Superficie de hielo y nieve» |
| 6. Resultados | Hielo 2016 y 2022, pérdida neta (ha y %), hielo perdido y «ganado» | `deshielo_anual.js` | Consola, tras la serie |
| 6. Resultados | Mapa de hielo 2022 y hielo perdido 2016–2022 | `deshielo_anual.js` | Capas «Máscara de hielo 2022» y «Hielo perdido 2016-2022» |
| 6. Resultados | Hielo perdido por franja de altitud | `deshielo_anual.js` | Bloque 2, gráfico |
| 8. Validación | Matriz de confusión, exactitud global, kappa, productor y usuario | `deshielo_anual.js` | Bloque 3 |
| 5, 7. Parte 2 | Histograma de dNDSI, umbral de Otsu, pérdida de nieve limpia | `colapso.js` | Bloque 4 |
| 7. Parte 2 | Superficie del depósito de la avalancha | `colapso.js` | Bloque 5 |

## Parámetros

| Parámetro | Valor |
| --- | --- |
| AOI | Rectángulo 11,8380–11,8915 E, 46,4316–46,4555 N (≈ 11 km²) |
| Colección | `COPERNICUS/S2_HARMONIZED` (Sentinel-2 L1C) |
| Máscara de nubes | Cloud Score+ (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`), `cs_cdf` ≥ 0,60 |
| Composites (parte 1) | Mediana del 15 de agosto al 30 de septiembre, 2016–2022 |
| Hielo y nieve | NDSI = (B3 − B11) / (B3 + B11) > 0,40 y B8 > 0,11 |
| Franjas de altitud | 200 m, MDE SRTM (`USGS/SRTMGL1_003`) |
| Fechas del colapso | PRE 17/06/2022 y POST 12/07/2022 |
| Limpieza (parte 2) | Filtro de moda 3×3 y eliminación de grupos de menos de 10 píxeles (0,4 ha) |
| Escala y CRS de exportación | 20 m, EPSG:32632 |

## Puntos de validación

Los 50 puntos de hielo y los 50 de no hielo (`puntosHielo` y `puntosNoHielo`) están escritos como coordenadas al principio de `deshielo_anual.js`. Se fotointerpretaron sobre el composite de 2022 en color verdadero y en falso color (B11-B8-B3).

## Fuentes

- Copernicus Sentinel-2 (ESA), procesado en Google Earth Engine.
- Cloud Score+ (Google).
- SRTM (NASA / USGS).
- Francese, R. G. et al. (2025). Failure of Marmolada Glacier (Dolomites, Italy) in 2022: data-based back analysis of possible collapse mechanisms. *Nat. Hazards Earth Syst. Sci.*, 25, 3027–3053. https://doi.org/10.5194/nhess-25-3027-2025
- Università di Padova (2026). Marmolada: The glacier's continuous retreat. https://www.unipd.it/en/news/marmolada-il-continuo-ritiro-del-ghiacciaio
