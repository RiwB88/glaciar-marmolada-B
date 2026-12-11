var aoi = ee.Geometry.Rectangle([11.8380, 46.4316, 11.8915, 46.4555]);

  //Fechas anual
var ANIOS = [2016, 2017, 2018, 2019, 2020, 2021, 2022];
var DIA_INICIO = [8, 15];     //Formato [Mes, Día]: 15 de Agosto
var DIA_FIN    = [10, 30];     //Formato [Mes, Día]:1 de octubre, excluido → hasta el 30 de septiembre incluido

  //Fecha colapso
var COLAPSO = ['2022-06-20', '2022-07-16'];
var PRE = ['2022-06-01','2022-07-02'];
var POST = ['2022-07-04','2022-08-15'];

// ===== 1. DATOS: SENTINEL-2 NIVEL 1C (serie homogénea desde 2016) ============
var S2TOA = ee.ImageCollection('COPERNICUS/S2_HARMONIZED');
var CS    = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var BANDAS = ['B2', 'B3', 'B4', 'B8', 'B11', 'B12'];
var visNieve = {bands: ['B11', 'B8', 'B3'], min: 0, max: 0.6};   // nieve y hielo en cian
var visRGB   = {bands: ['B4', 'B3', 'B2'],  min: 0, max: 0.6};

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


// ====== 3. Fechas colapso PRE/POST =======================

var pre = S2TOA.filterBounds(aoi)
    .filterDate(PRE[0],PRE[1])
    .linkCollection(CS, ['cs_cdf']) //Unimos a imágenes de Sentinel-2 la banda cs_cdf de Cloud Score
    .map(mascaraS2)
    .map(function (img) { return img.clip(aoi); });   // recorta cada imagen al AOI
    
Map.addLayer(pre, visRGB, 'Color verdadero PRE', false);

print('Nº de imagenes PRE:', pre.size());

var post = S2TOA.filterBounds(aoi)
    .filterDate(POST[0],POST[1])
    .linkCollection(CS, ['cs_cdf']) //Unimos a imágenes de Sentinel-2 la banda cs_cdf de Cloud Score
    .map(mascaraS2)
    .map(function (img) { return img.clip(aoi); });   // recorta cada imagen al AOI
    
Map.addLayer(post, visRGB, 'Color verdadero POST', false);

print('Nº de imagenes POST:', pre.size());

var post = S2TOA.filterBounds(aoi)
    .filterDate(POST[0],POST[1])
    .map(function (img) { return img.clip(aoi); });   // recorta cada imagen al AOI
    
Map.addLayer(post, visRGB, 'Martin me obligo a esto im sory', false);

print('Nº de imagenes de matilda:', pre.size());


//Colección filtrada por zona y fechas   
var pre = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(aoi)
  .filterDate(PRE[0],PRE[1]);

//Nubosidad de cada escena, para elegir ventanas
print(ui.Chart.feature.byFeature({
  features: pre, xProperty: 'system:time_start', yProperties: ['CLOUDY_PIXEL_PERCENTAGE'] 
}).setOptions({title:'Nubosidad por escena PRE(%)'}));

//Colección filtrada por zona y fechas   
var post = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(aoi)
  .filterDate(POST[0],POST[1]);

//Nubosidad de cada escena, para elegir ventanas
print(ui.Chart.feature.byFeature({
  features: post, xProperty: 'system:time_start', yProperties: ['CLOUDY_PIXEL_PERCENTAGE'] 
}).setOptions({title:'Nubosidad por escena POST(%)'}));