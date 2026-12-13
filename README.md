# glaciar-marmolada-B

APAIT · Proyecto GEE · Grupo B (curso 2026–2027): glaciar de la Marmolada (Dolomitas, Italia).

Scripts de Google Earth Engine (Sentinel-2 L1C) para responder a dos preguntas:

1. ¿Cuánta superficie de hielo perdió el glaciar de la Marmolada entre 2016 y 2022, y a qué altitud?
2. ¿Se puede detectar con Sentinel-2 la cicatriz y el depósito del colapso del 3 de julio de 2022?

## Orden de ejecución

Los scripts no usan importaciones ni assets: el AOI, las fechas, los parámetros y los puntos de validación están en el propio código.

| Orden | Script | Qué hace |
| --- | --- | --- |
| 1 | [`datos.js`](datos.js) | Número de escenas de cada composite, comprobación en falso color de 2016 y 2018, nubosidad en el AOI frente a la tesela (jun–ago 2022) y elección de las fechas pre y post del colapso |
| 2 | [`deshielo_anual.js`](deshielo_anual.js) | Parte 1: NDSI, umbral de Otsu comparado con 0,40, serie anual 2016–2022, hielo perdido y «ganado», franjas de altitud, validación con puntos fotointerpretados y exportación |
| 3 | [`colapso.js`](colapso.js) | Parte 2: NDSI y brillo del 17 jun y el 12 jul de 2022, sus diferencias (dNDSI y dBrillo) y superficie con cambio |

## Qué script genera cada figura y cada cifra de la presentación

| Diapositiva | Figura o cifra | Script | Dónde |
| --- | --- | --- | --- |
| 3. Datos | Escenas por composite (10, 9, 9, 9, 10, 10, 10) | `datos.js` | Bloque 2, consola: «Escenas en el composite …» |
| 3–4. Datos | Nubosidad en el AOI frente a la tesela; 27/06 y 02/07 descartadas | `datos.js` | Bloque 3, gráfico de columnas |
| 3, 7. Datos | Imágenes PRE (17/06/2022) y POST (12/07/2022) | `datos.js` | Bloques 3a y 3b |
| 5. Método | Histograma de NDSI, umbral de Otsu (0,125) y superficie 2022 con 0,40 (72,4 ha) y con Otsu (109,2 ha) | `deshielo_anual.js` | Bloque 1b |
| 5. Método | Mapa de comparación 0,40 frente a Otsu | `deshielo_anual.js` | Capa «1b. 0.40 frente a Otsu 2022» |
| 6. Resultados | Serie anual de superficie de hielo y nieve (ha) | `deshielo_anual.js` | Gráfico «Superficie de hielo y nieve» |
| 6. Resultados | Hielo 2016 (131,0 ha) y 2022 (109,2 ha), pérdida neta (21,8 ha, 16,6 %), hielo perdido y «ganado» píxel a píxel | `deshielo_anual.js` | Consola, tras la serie |
| 6. Resultados | Mapa de hielo 2022 y hielo perdido 2016–2022 | `deshielo_anual.js` | Capas «Máscara de hielo 2022» y «Hielo perdido 2016-2022» |
| 6. Resultados | Hielo perdido píxel a píxel por franja de altitud | `deshielo_anual.js` | Bloque 2, gráfico |
| 8. Validación | Matriz de confusión con Otsu (85 %, kappa 0,70), productor y usuario; misma matriz con 0,40 (83 %, kappa 0,66) | `deshielo_anual.js` | Bloque 3 |
| 7. Parte 2 | NDSI PRE y POST, dNDSI y dBrillo | `colapso.js` | Bloque 3, capas «4a», «4b» y «NDSI PRE/POST» |
| 7. Parte 2 | Superficie con cambio en NDSI y en brillo (ha) | `colapso.js` | Bloque 3, consola: «4. Superficie con cambio …» |

## Parámetros

| Parámetro | Valor |
| --- | --- |
| AOI | Rectángulo 11,8380–11,8915 E, 46,4316–46,4555 N (≈ 11 km²) |
| Colección | `COPERNICUS/S2_HARMONIZED` (Sentinel-2 L1C) |
| Máscara de nubes | Cloud Score+ (`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`), `cs_cdf` ≥ 0,60, en los composites de la parte 1. Las imágenes PRE y POST de la parte 2 no se enmascaran: tienen un 0 % de nubes en el AOI según Cloud Score+ (`datos.js`) |
| Composites (parte 1) | Mediana del 15 de agosto al 30 de septiembre, 2016–2022 |
| Hielo y nieve (parte 1) | NDSI = (B3 − B11) / (B3 + B11) > umbral de Otsu y B8 > 0,11 |
| Umbral de NDSI (parte 1) | Otsu sobre el histograma de NDSI de 2022 (0,125), el mismo para todos los años; comparado con 0,40 (Hall et al., 1995) |
| Franjas de altitud | 200 m, MDE SRTM (`USGS/SRTMGL1_003`) |
| Fechas del colapso | PRE 17/06/2022 y POST 12/07/2022 |
| Cambio (parte 2) | \|dNDSI\| > 0,20 y \|dBrillo\| > 0,08 (brillo = media de B3, B4, B8 y B11) |
| Escala | 20 m |
| CRS de exportación (parte 1) | EPSG:32632 |

## Puntos de validación

Los 50 puntos de hielo y los 50 de no hielo (`puntosHielo` y `puntosNoHielo`) están escritos como coordenadas al principio de `deshielo_anual.js`. Se fotointerpretaron sobre el composite de 2022 en color verdadero y en falso color (B11-B8-B3).

## Fuentes

- Copernicus Sentinel-2 (ESA), procesado en Google Earth Engine.
- Cloud Score+ (Google).
- SRTM (NASA / USGS).
- Hall, D. K., Riggs, G. A. y Salomonson, V. V. (1995). Development of methods for mapping global snow cover using Moderate Resolution Imaging Spectroradiometer data. *Remote Sensing of Environment*, 54(2), 127–140.
- Francese, R. G. et al. (2025). Failure of Marmolada Glacier (Dolomites, Italy) in 2022: data-based back analysis of possible collapse mechanisms. *Nat. Hazards Earth Syst. Sci.*, 25, 3027–3053. https://doi.org/10.5194/nhess-25-3027-2025
- Università di Padova (2026). Marmolada: The glacier's continuous retreat. https://www.unipd.it/en/news/marmolada-il-continuo-ritiro-del-ghiacciaio
