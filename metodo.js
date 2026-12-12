// ====== Datos ================================================================
var aoi = ee.Geometry.Rectangle([11.8380, 46.4316, 11.8915, 46.4555]);
Map.centerObject(aoi, 14);

var ANIOS      = [2016, 2017, 2018, 2019, 2020, 2021, 2022];
var DIA_INICIO = [8, 15];   // 15 de agosto
var DIA_FIN    = [10, 1];   // 1 de octubre excluido -> hasta el 30 de septiembre
var ESCALA     = 20;        // m (B11 es de 20 m)

var S2TOA  = ee.ImageCollection('COPERNICUS/S2_HARMONIZED');
var CS     = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var BANDAS = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12'];

var visRGB   = {bands: ['B4', 'B3', 'B2'],  min: 0, max: 0.6};
var visNieve = {bands: ['B11', 'B8', 'B3'], min: 0, max: 0.6}; // hielo y nieve en cian

function mascaraS2(img) {
  return img.select(BANDAS).divide(10000)
    .updateMask(img.select('cs_cdf').gte(0.60))
    .set('system:time_start', img.get('system:time_start'));
}

function compositeVerano(anio) {
  anio = ee.Number(anio);
  var col = S2TOA.filterBounds(aoi)
    .filterDate(ee.Date.fromYMD(anio, DIA_INICIO[0], DIA_INICIO[1]),
                ee.Date.fromYMD(anio, DIA_FIN[0], DIA_FIN[1]))
    .linkCollection(CS, ['cs_cdf'])
    .map(mascaraS2);
  return col.median().clip(aoi).set('anio', anio).set('n_escenas', col.size());
}

// ====== 1. NDSI Y MÁSCARA DE HIELO ==========================================
var UMBRAL_NDSI = 0.40;   // bibliografía (Dozier, 1989)
var UMBRAL_NIR  = 0.11;   // separa nieve/hielo (NIR alto) de agua/sombras

// 1 = hielo/nieve, 0 = otra cosa
function hielo(img) {
  return img.normalizedDifference(['B3', 'B11']).gt(UMBRAL_NDSI)
    .and(img.select('B8').gt(UMBRAL_NIR))
    .rename('hielo');
}

var cIni = compositeVerano(ANIOS[0]);
var cFin = compositeVerano(ANIOS[ANIOS.length - 1]);
print('Escenas en el composite ' + ANIOS[0] + ':', cIni.get('n_escenas'));
print('Escenas en el composite ' + ANIOS[ANIOS.length - 1] + ':', cFin.get('n_escenas'));

ANIOS.forEach(function (a) {
  var c = compositeVerano(a);
  print('Escenas en el composite ' + a + ':', c.get('n_escenas'));
  Map.addLayer(c, visRGB, 'Color verdadero ' + a, false);
  Map.addLayer(c, visNieve, 'Falso color SWIR ' + a, false);
  Map.addLayer(hielo(c).selfMask(), {palette: ['0000ff']},
    'Máscara de hielo ' + a + ' (NDSI > 0.4 y B8 > 0.11)', a === 2022);
});

var HA = ee.Image.pixelArea().divide(1e4);

// Serie anual de superficie de hielo/nieve (ha)
var serieHielo = ee.FeatureCollection(ee.List(ANIOS).map(function (a) {
  var img = compositeVerano(a);
  var ha = hielo(img).multiply(HA).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: aoi, scale: ESCALA, maxPixels: 1e10, tileScale: 4
  }).get('hielo');
  return ee.Feature(null, {anio: a, ha_hielo: ha, n_escenas: img.get('n_escenas')});
}));

print('Serie anual (ha):', serieHielo);
print(ui.Chart.feature.byFeature({features: serieHielo, xProperty: 'anio', yProperties: ['ha_hielo']})
  .setChartType('ColumnChart')
  .setOptions({
    title: 'Superficie de hielo y nieve a finales de verano (ha)',
    legend: {position: 'none'},
    colors: ['4169e1'],
    vAxis: {title: 'ha'}
  }));

// Pérdida entre primer y último año (2016 - 2022)
var hIni = hielo(cIni);
var hFin = hielo(cFin);
var perdido = hIni.and(hFin.not()).selfMask().rename('ha');
Map.addLayer(perdido, {palette: ['ff0000']},
  'Hielo perdido ' + ANIOS[0] + '-' + ANIOS[ANIOS.length - 1]);

// ====== 2. DESGLOSE POR FRANJAS DE ALTITUD (MDE SRTM) ========================
var mde = ee.Image('USGS/SRTMGL1_003').clip(aoi);
Map.addLayer(ee.Terrain.hillshade(mde), {min: 0, max: 255}, 'Sombreado del relieve', false);

var franja = mde.divide(200).floor().multiply(200).toInt().rename('franja');
Map.addLayer(franja, {min: 2000, max: 3600, palette: ['ffffcc', 'a1dab4', '41b6c4', '225ea8']},
  'Franjas de altitud (200 m)', false);

var porFranja = ee.List(HA.addBands(franja).updateMask(perdido.mask()).reduceRegion({
  reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'franja'}),
  geometry: aoi, scale: ESCALA, maxPixels: 1e10, tileScale: 4
}).get('groups'));

var tablaFranjas = ee.FeatureCollection(porFranja.map(function (g) {
  g = ee.Dictionary(g);
  return ee.Feature(null, {
    franja: ee.Number(g.get('franja')).format('%d').cat(' m'),
    ha: ee.Number(g.get('sum'))
  });
}));

print(ui.Chart.feature.byFeature({features: tablaFranjas, xProperty: 'franja', yProperties: ['ha']})
  .setChartType('ColumnChart')
  .setOptions({
    title: 'Hielo perdido por franja de altitud (ha)',
    legend: {position: 'none'},
    colors: ['ff0000'],
    hAxis: {title: 'Altitud (inicio de la franja)'}
  }));

// ====== 3. VALIDACIÓN CON PUNTOS FOTOINTERPRETADOS ============================
// Crea dos FeatureCollections en el panel de geometrías:
// - puntosHielo   (30-50 puntos con hielo/nieve -> clase 1)
// - puntosNoHielo (30-50 puntos sin hielo/nieve -> clase 0)
var pred = hielo(compositeVerano(2022)).rename('pred');

var candidatos = pred.stratifiedSample({
  numPoints: 40, classBand: 'pred', region: aoi, scale: ESCALA,
  seed: 42, geometries: true, tileScale: 4
});
Map.addLayer(candidatos, {color: 'ffff00'}, 'Puntos propuestos para fotointerpretar', false);

if (typeof puntosHielo !== 'undefined' && typeof puntosNoHielo !== 'undefined') {
  var validacion = ee.FeatureCollection(puntosHielo).map(function (f) { return f.set('clase', 1); })
    .merge(ee.FeatureCollection(puntosNoHielo).map(function (f) { return f.set('clase', 0); }));

  print('Validación con puntos fotointerpretados.');
  print('Nº de puntos por clase:', validacion.aggregate_histogram('clase'));

  Map.addLayer(validacion.filter(ee.Filter.eq('clase', 1)), {color: '00ffff'}, 'Referencia: hielo/nieve (1)');
  Map.addLayer(validacion.filter(ee.Filter.eq('clase', 0)), {color: 'ffaa00'}, 'Referencia: no hielo (0)');

  var muestras = pred.sampleRegions({
    collection: validacion, properties: ['clase'], scale: ESCALA, geometries: true, tileScale: 4
  });
  print('Muestras (clase = referencia, pred = mapa):', muestras.limit(10));

  var iguales = ee.Filter.equals({leftField: 'clase', rightField: 'pred'});
  Map.addLayer(muestras.filter(iguales),       {color: 'ffffff'}, 'Aciertos (blanco)');
  Map.addLayer(muestras.filter(iguales.not()), {color: '000000'}, 'Errores (negro)');

  var matriz = muestras.errorMatrix('clase', 'pred');
  print('Matriz de confusión (filas = referencia, columnas = mapa; 0 = no hielo, 1 = hielo):', matriz);
  print('Exactitud global:', matriz.accuracy());
  print('Kappa:', matriz.kappa());
  print('Exactitud del productor (1 - omisión):', matriz.producersAccuracy());
  print('Exactitud del usuario (1 - comisión):', matriz.consumersAccuracy());
} else {
  print('AVISO: dibuja y nombra "puntosHielo" y "puntosNoHielo" (30-50 por clase) para calcular la matriz de confusión.');
}

// ====== 4. EXPORTACIÓN EN EPSG:32632 ========================================
Export.image.toDrive({
  image: hFin.toByte(),
  description: 'Marmolada_hielo_2022_EPSG32632',
  folder: 'GEE_Marmolada',
  region: aoi,
  scale: ESCALA,
  crs: 'EPSG:32632',
  maxPixels: 1e10
});

Export.image.toDrive({
  image: perdido.unmask(0).toByte(),
  description: 'Marmolada_perdido_2016_2022_EPSG32632',
  folder: 'GEE_Marmolada',
  region: aoi,
  scale: ESCALA,
  crs: 'EPSG:32632',
  maxPixels: 1e10
});

