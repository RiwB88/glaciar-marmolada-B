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
var visRGB2   = {bands: ['B4', 'B3', 'B2'],  min: 0, max: 6000}; //No ha pasado mascara2

  //Función donde filtramos por reflectancia
function mascaraS2(img) {
  return img.select(BANDAS).divide(10000)
    .updateMask(img.select('cs_cdf').gte(0.60))
    .set('system:time_start', img.get('system:time_start'));
}

  // Composite de finales de verano de un año
function compositeVerano(anio) {
  anio = ee.Number(anio);
  var col = S2TOA.filterBounds(aoi)
    .filterDate(ee.Date.fromYMD(anio, DIA_INICIO[0], DIA_INICIO[1]),
                ee.Date.fromYMD(anio, DIA_FIN[0], DIA_FIN[1]))
    .linkCollection(CS, ['cs_cdf']) //Unimos a imágenes de Sentinel-2 la banda cs_cdf de Cloud Score
    .map(mascaraS2);
  return col.median().clip(aoi).set('anio', anio).set('n_escenas', col.size());
}

// ====== 2. COMPOSITE de todos los años =====================

ANIOS.forEach(function (a) {
  var c = compositeVerano(a);
  print('Escenas en el composite ' + a + ':', c.get('n_escenas'));
  Map.addLayer(c, visRGB, 'Color verdadero ' + a, false);
});

//Comprobación de si la bruma de estos años es nube o falta de corrección atmosférica
Map.addLayer(compositeVerano(2016), {bands: ['B11', 'B8', 'B3'], min: 0, max: 0.6}, 'Falso color 2016', false);
Map.addLayer(compositeVerano(2018), {bands: ['B11', 'B8', 'B3'], min: 0, max: 0.6}, 'Falso color 2018', false);

// ====== 3. Comparativa de nubes =====================

//Función para detectar nubosidad únicamente en nuestro área de interes y comparamos con las 
var nubesAOI = function (img) {
  var pct = img.select('cs_cdf').lt(0.60).reduceRegion({
    reducer: ee.Reducer.mean(), geometry: aoi, scale: 20, maxPixels: 1e9
  }).get('cs_cdf');
  return ee.Feature(null, {
    fecha: ee.Date(img.get('system:time_start')).format('YYYY-MM-dd'),
    nubes_tesela: img.get('CLOUDY_PIXEL_PERCENTAGE'),
    nubes_aoi: ee.Number(pct).multiply(100)
  });
};
 
var nubosidad = S2TOA.filterBounds(aoi)
  .filterDate('2022-06-01', '2022-08-15')
  .linkCollection(CS, ['cs_cdf']).map(nubesAOI);

//Gráfica de barras comparativa
 print(ui.Chart.feature.byFeature({
  features: nubosidad, xProperty: 'fecha', yProperties: ['nubes_aoi', 'nubes_tesela']
}).setChartType('ColumnChart').setOptions({
  title: 'Sentinel-2 L1C: nubosidad en el AOI (Cloud Score+) frente a la tesela (%), jun–ago 2022',
  vAxis: {title: '% de nubes', viewWindow: {min: 0, max: 100}},
  colors: ['1f78b4', 'bdbdbd']
}));


// ====== 3a. Fechas colapso PRE =======================

// PRE: 17 jun 2022, la más cercana al colapso con el AOI despejado (0 % con Cloud Score+)
//      27 jun y 2 jul descartadas: nubes sobre la zona del colapso
var FECHA_PRE = '2022-06-17';

var prev2 = S2TOA
  .filterBounds(aoi)
  .filterDate(FECHA_PRE,ee.Date(FECHA_PRE).advance(1,'day'));

var proc = prev2.first().clip(aoi);

print('Fecha PRE escogida:', ee.Date(prev2.first().get('system:time_start')).format('YYYY-MM-dd HH:mm'));

Map.addLayer(proc, visRGB2, 'Color verdadero PRE', false);

// ====== 3b. Fechas colapso POST =======================

// POST: 12 jul 2022, la primera imagen despejada tras el colapso (0 %).
var FECHA_POST = '2022-07-12';

var post = S2TOA
  .filterBounds(aoi)
  .filterDate(FECHA_POST,ee.Date(FECHA_POST).advance(1,'day'));

var imgPost = post.first().clip(aoi);

print('Fecha POST escogida:', ee.Date(post.first().get('system:time_start')).format('YYYY-MM-dd HH:mm'));

Map.addLayer(imgPost, visRGB2, 'Color verdadero POST', false);

