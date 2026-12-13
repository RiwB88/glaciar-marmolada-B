var aoi = ee.Geometry.Rectangle([11.8380, 46.4316, 11.8915, 46.4555]);
Map.centerObject(aoi, 13);

  //Fechas anual
var ANIOS = [2016, 2017, 2018, 2019, 2020, 2021, 2022];
var DIA_INICIO = [8, 15];     //Formato [Mes, Día]: 15 de Agosto
var DIA_FIN    = [10, 1];     //Formato [Mes, Día]:1 de octubre, excluido → hasta el 30 de septiembre incluido

  //Fecha colapso
var COLAPSO = ['2022-06-20', '2022-07-16'];
var PRE = ['2022-06-01','2022-07-03'];
var POST = ['2022-07-04','2022-08-15'];

// ===== 1. DATOS: SENTINEL-2 NIVEL 1C (serie homogénea desde 2016) ============
var S2TOA = ee.ImageCollection('COPERNICUS/S2_HARMONIZED');
var CS    = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var BANDAS = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12'];
var visRGB   = {bands: ['B4', 'B3', 'B2'],  min: 0, max: 0.6};
var visRGB2   = {bands: ['B4', 'B3', 'B2'],  min: 0, max: 6000}; 

// ====== 2a. Fechas colapso PRE =======================

// PRE: 17 jun 2022, la más cercana al colapso con el AOI despejado (0 % con Cloud Score+)
//      27 jun y 2 jul descartadas: nubes sobre la zona del colapso
var FECHA_PRE = '2022-06-17';

var prev2 = S2TOA
  .filterBounds(aoi)
  .filterDate(FECHA_PRE,ee.Date(FECHA_PRE).advance(1,'day'));

var imgPre = prev2.first().clip(aoi);

print('Fecha PRE escogida:', ee.Date(prev2.first().get('system:time_start')).format('YYYY-MM-dd HH:mm'));

Map.addLayer(imgPre, visRGB2, 'Color verdadero PRE', false);

// ====== 2b. Fechas colapso POST =======================

// POST: 12 jul 2022, la primera imagen despejada tras el colapso (0 %).
var FECHA_POST = '2022-07-12';

var post = S2TOA
  .filterBounds(aoi)
  .filterDate(FECHA_POST,ee.Date(FECHA_POST).advance(1,'day'));

var imgPost = post.first().clip(aoi);

print('Fecha POST escogida:', ee.Date(post.first().get('system:time_start')).format('YYYY-MM-dd HH:mm'));

Map.addLayer(imgPost, visRGB2, 'Color verdadero POST', false);

// ====== 3. COLAPSO DEL 3 DE JULIO DE 2022: COMPARACIÓN PRE / POST ==========
var ESCALA_COLAPSO = 20;
var UMBRAL_CAMBIO_BRILLO  = 0.08;   // orientativo: revisar con el Inspector sobre el mapa
var UMBRAL_CAMBIO_NDSI  = 0.20; 
// Pasamos PRE (2022-06-17) y POST (2022-07-12) a reflectancia (0-1)
var preCol  = imgPre.select(BANDAS).divide(10000);
var postCol = imgPost.select(BANDAS).divide(10000);

// Índices/variables antes y después (NDSI y brillo medio)
var ndsiPre  = preCol.normalizedDifference(['B3', 'B11']).rename('NDSI_pre');
var ndsiPost = postCol.normalizedDifference(['B3', 'B11']).rename('NDSI_post');
var dNDSI    = ndsiPost.subtract(ndsiPre).rename('dNDSI');

var brilloPre  = preCol.select(['B3', 'B4', 'B8', 'B11']).reduce(ee.Reducer.mean()).rename('brillo_pre');
var brilloPost = postCol.select(['B3', 'B4', 'B8', 'B11']).reduce(ee.Reducer.mean()).rename('brillo_post');
var dBrillo    = brilloPost.subtract(brilloPre).rename('dBrillo');

Map.addLayer(dNDSI, {min: -0.3, max: 0.3, palette: ['d7191c', 'ffffbf', '2c7bb6']},
  '4a. Cambio NDSI (POST - PRE)', false);
Map.addLayer(dBrillo, {min: -0.25, max: 0.25, palette: ['2b83ba', 'ffffbf', 'd7191c']},
  '4b. Cambio brillo (POST - PRE)', false);

var visNdsi = { min: -0.5, max: 0.9, palette: ['8c510a', 'f6e8c3', 'c7eae5', '01665e'] };

Map.addLayer(ndsiPre, visNdsi, 'NDSI PRE (2022-06-17)', false);
Map.addLayer(ndsiPost, visNdsi, 'NDSI POST (2022-07-12)', false);

// Máscara binaria de píxeles con cambio notable entre ambas fechas
var cambioNDSI = dNDSI.abs().gt(UMBRAL_CAMBIO_NDSI).rename('cambioNDSI');
var cambioBrillo = dBrillo.abs().gt(UMBRAL_CAMBIO_BRILLO).rename('cambioBrillo');

Map.addLayer(cambioNDSI.selfMask(), {palette: ['ff00ff']},
  '4c. Superficie con cambio en NDSI (17 jun -> 12 jul 2022)');
Map.addLayer(cambioBrillo.selfMask(), {palette: ['00ffff']},
  '4d. Superficie con cambio en media de brillo (17 jun -> 12 jul 2022)');

// Superficie en hectáreas
var haCambioNDSI = cambioNDSI.multiply(ee.Image.pixelArea()).divide(1e4).reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: aoi,
  scale: ESCALA_COLAPSO,
  maxPixels: 1e10,
  tileScale: 4
}).get('cambioNDSI');
// Superficie en hectáreas
var haCambioBrillo = cambioBrillo.multiply(ee.Image.pixelArea()).divide(1e4).reduceRegion({
  reducer: ee.Reducer.sum(),
  geometry: aoi,
  scale: ESCALA_COLAPSO,
  maxPixels: 1e10,
  tileScale: 4
}).get('cambioBrillo');

print('4. Superficie con cambio NDSI entre PRE y POST (ha):', haCambioNDSI);
print('4. Superficie con cambio de brillo entre PRE y POST (ha):', haCambioBrillo);