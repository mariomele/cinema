{
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const pad = n => String(n).padStart(2, '0');
const KEY = 'ciak.v1';
const R = {
  ok:   {l:'Buona',   s:'B', c:[62,207,142]},
  hold: {l:'Riserva', s:'R', c:[242,182,50]},
  ng:   {l:'Scarto',  s:'S', c:[255,93,93]}
};
const TAGS = ['Fuoco','Battuta','Recitazione','Audio','Macchina','Luce','Raccordo','Falso partito','Rumore','MOS','Pick-up','Wild track'];
const SIZES = ['Totale','Campo lungo','Figura intera','Piano americano','Mezza figura','Primo piano','Primissimo piano','Dettaglio','Insert','Quinta (OTS)','Soggettiva','Due / gruppo'];
const MOVES = ['Fisso','Panoramica','Tilt','Carrellata avanti','Carrellata indietro','Carrellata laterale','Dolly in','Dolly out','Orbita','Pedestal su','Pedestal giù','Gru su','Gru giù','Zoom in','Zoom out','Crash zoom','Whip pan','Rack focus','Seguendo il soggetto','Camera a mano'];
const prime = (pre, fs, t) => fs.map(f => `${pre} ${f}mm ${t}`);
const GEAR = {
  bodies: [
    {brand:'ARRI', items:['ARRI ALEXA 35 Xtreme','ARRI ALEXA 35','ARRI ALEXA 265','ARRI ALEXA Mini LF','ARRI ALEXA LF','ARRI ALEXA Mini','ARRI ALEXA 65','ARRI ALEXA SXT','ARRI AMIRA','ARRI ALEXA XT','ARRI ALEXA Classic']},
    {brand:'RED', items:['RED V-RAPTOR [X] 8K VV','RED V-RAPTOR XL [X] 8K VV','RED V-RAPTOR XE 8K VV','RED V-RAPTOR 8K VV','RED V-RAPTOR 8K S35','RED KOMODO-X 6K','RED KOMODO 6K','RED DSMC2 MONSTRO 8K VV','RED DSMC2 HELIUM 8K S35','RED DSMC2 GEMINI 5K S35','RED DSMC2 DRAGON-X 6K S35','RED WEAPON 8K VV','RED EPIC-W 8K S35','RED RAVEN 4.5K']},
    {brand:'Sony', items:['Sony VENICE 2','Sony VENICE','Sony BURANO','Sony FX9','Sony FX6','Sony FX5','Sony FX3','Sony FX2','Sony FX30','Sony FR7','Sony PXW-FS7 II','Sony Alpha 7S III','Sony Alpha 7 IV','Sony Alpha 7 V','Sony Alpha 1 II','Sony Alpha 7R V','Sony Alpha 9 III','Sony Alpha 6700','Sony ZV-E1','Sony F65','Sony PMW-F55','Sony PXW-FS5 II','Sony Alpha 7S II','Sony Alpha 7 III','Sony Alpha 7C II','Sony Alpha 6600','Sony ZV-E10 II']},
    {brand:'Canon', items:['Canon EOS C400','Canon EOS C500 Mark II','Canon EOS C300 Mark III','Canon EOS C300 Mark II','Canon EOS C200','Canon EOS C80','Canon EOS C70','Canon EOS C50','Canon EOS R5 C','Canon EOS R5 Mark II','Canon EOS R5','Canon EOS R6 Mark II','Canon EOS R3','Canon XF605','Canon EOS C700 FF','Canon EOS C500','Canon EOS C100 Mark II','Canon EOS R6','Canon EOS R7','Canon EOS R8','Canon EOS 5D Mark IV','Canon XF705']},
    {brand:'Blackmagic', items:['Blackmagic URSA Cine 12K LF','Blackmagic URSA Cine 17K 65','Blackmagic URSA Mini Pro 12K OLPF','Blackmagic URSA Mini Pro 4.6K G2','Blackmagic PYXIS 12K','Blackmagic PYXIS 6K','Blackmagic Cinema Camera 6K','Blackmagic Pocket 6K Pro','Blackmagic Pocket 6K G2','Blackmagic Pocket 4K','Blackmagic Micro Studio Camera 4K G2','Blackmagic URSA Mini Pro 4.6K','Blackmagic URSA Broadcast G2','Blackmagic Pocket 6K']},
    {brand:'Panasonic', items:['Panasonic LUMIX S1II','Panasonic LUMIX S1H','Panasonic LUMIX S5II','Panasonic LUMIX S5IIX','Panasonic LUMIX GH7','Panasonic LUMIX GH6','Panasonic LUMIX GH5S','Panasonic LUMIX GH5','Panasonic LUMIX BS1H','Panasonic LUMIX BGH1','Panasonic AU-EVA1','Panasonic VariCam LT','Panasonic VariCam 35','Panasonic AG-CX350','Panasonic LUMIX S5','Panasonic LUMIX G9II','Panasonic LUMIX GH5 II']},
    {brand:'Nikon', items:['Nikon ZR','Nikon Z9','Nikon Z8','Nikon Z6III','Nikon Zf','Nikon Z7II','Nikon Z6II','Nikon Z5II']},
    {brand:'Fujifilm', items:['Fujifilm GFX ETERNA 55','Fujifilm GFX100 II','Fujifilm X-H2S','Fujifilm X-H2','Fujifilm X-T5','Fujifilm GFX100S','Fujifilm X-S20','Fujifilm X-T4']},
    {brand:'DJI', items:['DJI Ronin 4D 8K','DJI Ronin 4D 6K','DJI Inspire 3','DJI Mavic 3 Pro','DJI Air 3','DJI Avata 2','DJI Osmo Pocket 3','DJI Osmo Action 5 Pro','DJI Mavic 4 Pro','DJI Mini 4 Pro','DJI Osmo 360']},
    {brand:'Z CAM · Kinefinity', items:['Z CAM E2-F6','Z CAM E2-S6','Z CAM E2-F8','Z CAM E2-M4','Kinefinity MAVO Edge 8K','Kinefinity MAVO Edge 6K','Kinefinity MAVO LF','Kinefinity TERRA 4K','Z CAM E2C']},
    {brand:'Leica · Sigma', items:['Leica SL3','Leica SL2-S','Sigma fp','Sigma fp L','Sigma BF']},
    {brand:'Alta velocità', items:['Phantom VEO 4K','Phantom Flex4K','Phantom TMX 7510','Freefly Ember S5K','Chronos 2.1-HD']},
    {brand:'Smartphone e action cam', items:['Apple iPhone 17 Pro','Apple iPhone 16 Pro','Apple iPhone 15 Pro','GoPro HERO13 Black','GoPro HERO12 Black','Insta360 X4','Insta360 Ace Pro 2','Samsung Galaxy S25 Ultra']}
  ],
  lenses: [
    {brand:'Generiche', sets:[
      {name:'Fisse (solo focale)', items:['14mm','18mm','21mm','24mm','25mm','28mm','32mm','35mm','40mm','50mm','65mm','75mm','85mm','100mm','135mm']},
      {name:'Zoom (solo escursione)', items:['16-35mm','18-35mm','24-70mm','24-105mm','28-135mm','70-200mm','100-400mm']}]},
    {brand:'DZOFilm', sets:[
      {name:'Vespid 2 (T1.9)', items:prime('Vespid2', [18,24,35,50,85,105], 'T1.9')},
      {name:'Vespid (T2.1)', items:['Vespid 16mm T2.8', ...prime('Vespid', [25,35,50,75,100,125], 'T2.1'), 'Vespid 90mm T2.8 Macro']},
      {name:'Gnosis macro (T2.8)', items:prime('Gnosis', [32,65,90], 'T2.8 Macro')},
      {name:'X-Tract probe', items:['X-Tract 18-28mm T8 · 0°','X-Tract 18-28mm T8 · 90°','X-Tract 18-28mm T8 · 360°']},
      {name:'Catta Ace zoom', items:['Catta Ace 18-35mm T2.9','Catta Ace 35-80mm T2.9','Catta Ace 70-135mm T2.9']},
      {name:'Pictor zoom', items:['Pictor 14-30mm T2.8','Pictor 20-55mm T2.8','Pictor 50-125mm T2.8']}]},
    {brand:'ARRI · Zeiss', sets:[
      {name:'ARRI Signature Prime (T1.8)', items:prime('ARRI Signature', [12,15,18,21,25,29,35,40,47,58,75,95,125,150,200,280], 'T1.8')},
      {name:'ARRI Signature Zoom (T2.8)', items:['ARRI Signature Zoom 16-32mm T2.8','ARRI Signature Zoom 24-75mm T2.8','ARRI Signature Zoom 45-135mm T2.8','ARRI Signature Zoom 65-300mm T2.8']},
      {name:'ARRI Ultra Prime (T1.9)', items:prime('ARRI Ultra Prime', [16,20,24,32,40,50,65,85,100,135], 'T1.9')},
      {name:'ARRI/Zeiss Master Prime (T1.3)', items:prime('Master Prime', [14,16,18,21,25,27,32,35,40,50,65,75,100,135], 'T1.3')},
      {name:'Zeiss Supreme Prime (T1.5)', items:prime('Zeiss Supreme', [18,21,25,29,35,50,65,85,100,135], 'T1.5')},
      {name:'Zeiss CP.3 (T2.1)', items:prime('Zeiss CP.3', [21,25,28,35,50,85,100,135], 'T2.1')},
      {name:'Zeiss Nano Prime (T1.5)', items:prime('Zeiss Nano Prime', [18,24,35,50,85,100], 'T1.5')},
      {name:'ARRI Master Anamorphic 2x (T1.9)', items:prime('Master Anamorphic', [28,35,40,50,60,75,100,135], 'T1.9 2x')},
      {name:'ARRI Alura zoom', items:['ARRI Alura 15.5-45mm T2.8','ARRI Alura 30-80mm T2.8','ARRI Alura 18-80mm T2.6','ARRI Alura 45-250mm T2.6']},
      {name:'Zeiss CP.2 (T2.1)', items:prime('Zeiss CP.2', [15,18,21,25,28,35,50,85,100,135], 'T2.1')},
      {name:'Zeiss Super Speed (T1.3)', items:prime('Zeiss Super Speed', [18,25,35,50,85], 'T1.3')},
      {name:'Zeiss Standard Speed (T2.1)', items:prime('Zeiss Standard Speed', [16,24,32,50,85], 'T2.1')},
      {name:'Zeiss LWZ.3', items:['Zeiss LWZ.3 21-100mm T2.9-3.9']}]},
    {brand:'Cooke', sets:[
      {name:'S4/i (T2)', items:prime('Cooke S4/i', [14,16,18,21,25,27,32,35,40,50,65,75,100,135], 'T2')},
      {name:'S7/i full frame (T2)', items:prime('Cooke S7/i', [18,21,25,27,32,35,40,50,65,75,100,135], 'T2')},
      {name:'Panchro/i Classic (T2.2)', items:prime('Cooke Panchro/i', [18,21,25,32,40,50,65,75,100,135], 'T2.2')},
      {name:'Mini S4/i (T2.8)', items:prime('Cooke Mini S4/i', [18,21,25,32,40,50,75,100,135], 'T2.8')},
      {name:'Anamorphic/i 2x (T2.3)', items:prime('Cooke Anamorphic/i', [25,32,40,50,75,100,135], 'T2.3 2x')}]},
    {brand:'Leitz · Angénieux · Fujinon', sets:[
      {name:'Leitz Summilux-C (T1.4)', items:prime('Summilux-C', [16,18,21,25,29,35,40,50,65,75,100,135], 'T1.4')},
      {name:'Angénieux Optimo zoom', items:['Angénieux Optimo 15-40mm T2.6','Angénieux Optimo 28-76mm T2.6','Angénieux Optimo 45-120mm T2.8','Angénieux Optimo 24-290mm T2.8']},
      {name:'Angénieux EZ zoom', items:['Angénieux EZ-1 30-90mm T2','Angénieux EZ-2 15-40mm T2']},
      {name:'Fujinon Premista zoom', items:['Fujinon Premista 19-45mm T2.9','Fujinon Premista 28-100mm T2.9','Fujinon Premista 80-250mm T2.9-3.5']},
      {name:'Fujinon MK zoom', items:['Fujinon MK 18-55mm T2.9','Fujinon MK 50-135mm T2.9']},
      {name:'Fujinon Cabrio zoom', items:['Fujinon Cabrio 19-90mm T2.9','Fujinon Cabrio 20-120mm T3.5','Fujinon Cabrio 25-300mm T3.5-3.85']},
      {name:'Leitz Summicron-C (T2)', items:prime('Summicron-C', [15,18,21,25,29,35,40,50,75,100,135], 'T2')},
      {name:'Angénieux Optimo Style', items:['Angénieux Optimo Style 16-40mm T2.8','Angénieux Optimo Style 30-76mm T2.8','Angénieux Optimo Style 48-130mm T3','Angénieux Optimo Style 25-250mm T3.5']},
      {name:'Panavision Primo (T1.9)', items:prime('Panavision Primo', ['14.5','17.5',21,27,35,40,50,75,100,150], 'T1.9')}]},
    {brand:'Canon', sets:[
      {name:'Sumire Prime', items:['Sumire 14mm T3.1','Sumire 20mm T1.5','Sumire 24mm T1.5','Sumire 35mm T1.5','Sumire 50mm T1.3','Sumire 85mm T1.3','Sumire 135mm T2.2']},
      {name:'CN-E Prime', items:['CN-E 14mm T3.1','CN-E 24mm T1.5','CN-E 35mm T1.5','CN-E 50mm T1.3','CN-E 85mm T1.3','CN-E 135mm T2.2']},
      {name:'RF zoom', items:['Canon RF 15-35mm F2.8 L','Canon RF 24-70mm F2.8 L','Canon RF 70-200mm F2.8 L','Canon RF 24-105mm F4 L','Canon RF 28-70mm F2 L']},
      {name:'RF fissi', items:['Canon RF 35mm F1.4 L VCM','Canon RF 50mm F1.2 L','Canon RF 85mm F1.2 L','Canon RF 100mm F2.8 L Macro']},
      {name:'CN-E zoom', items:['Canon CN-E 15.5-47mm T2.8','Canon CN-E 30-105mm T2.8','Canon CN-E 18-80mm T4.4','Canon CN-E 70-200mm T4.4','Canon CN-E 30-300mm T2.95-3.7']},
      {name:'RF altri', items:['Canon RF 24-105mm F2.8 L Z','Canon RF 10-20mm F4 L','Canon RF 14-35mm F4 L','Canon RF 100-500mm F4.5-7.1 L','Canon RF 24mm F1.4 L VCM','Canon RF 50mm F1.8','Canon RF-S 18-150mm']},
      {name:'EF', items:['Canon EF 16-35mm F2.8 L III','Canon EF 24-70mm F2.8 L II','Canon EF 70-200mm F2.8 L IS III','Canon EF 24-105mm F4 L II','Canon EF 50mm F1.2 L','Canon EF 85mm F1.4 L','Canon EF 100mm F2.8 L Macro']}]},
    {brand:'Sony', sets:[
      {name:'G Master zoom', items:['Sony FE 16-35mm F2.8 GM II','Sony FE 24-70mm F2.8 GM II','Sony FE 70-200mm F2.8 GM OSS II','Sony FE 12-24mm F2.8 GM','Sony FE 28-70mm F2 GM']},
      {name:'G Master fissi', items:['Sony FE 14mm F1.8 GM','Sony FE 24mm F1.4 GM','Sony FE 35mm F1.4 GM','Sony FE 50mm F1.2 GM','Sony FE 50mm F1.4 GM','Sony FE 85mm F1.4 GM II','Sony FE 135mm F1.8 GM']},
      {name:'G e zoom compatti', items:['Sony FE PZ 16-35mm F4 G','Sony E PZ 18-105mm F4 G','Sony FE 24-50mm F2.8 G','Sony FE 16-25mm F2.8 G','Sony FE 40mm F2.5 G','Sony FE 35mm F1.8','Sony FE 85mm F1.8','Sony FE 70-200mm F4 G II','Sony E 16-55mm F2.8 G']},
      {name:'Cine e G', items:['Sony FE C 16-35mm T3.1 G','Sony FE PZ 28-135mm F4 G','Sony FE 20-70mm F4 G','Sony FE 24-105mm F4 G','Sony FE 20mm F1.8 G','Sony FE 90mm F2.8 Macro G']}]},
    {brand:'Sigma · Samyang · Tokina', sets:[
      {name:'Sigma Cine FF High Speed (T1.5)', items:['Sigma Cine 14mm T2', ...prime('Sigma Cine', [20,24,28,35,40,50,85,105,135], 'T1.5')]},
      {name:'Sigma Cine zoom', items:['Sigma Cine 18-35mm T2','Sigma Cine 50-100mm T2','Sigma Cine 24-35mm T2.2']},
      {name:'Sigma Art', items:['Sigma 24-70mm F2.8 DG DN Art','Sigma 28-45mm F1.8 DG DN Art','Sigma 18-35mm F1.8 Art','Sigma 35mm F1.4 DG DN Art','Sigma 50mm F1.4 DG DN Art','Sigma 85mm F1.4 DG DN Art']},
      {name:'Samyang Xeen CF (T1.5)', items:['Xeen CF 16mm T2.6', ...prime('Xeen CF', [24,35,50,85], 'T1.5')]},
      {name:'Tokina Vista (T1.5)', items:prime('Tokina Vista', [18,25,35,50,85,105], 'T1.5')},
      {name:'Tokina Cinema zoom', items:['Tokina Cinema 11-20mm T2.9','Tokina Cinema 25-75mm T2.9','Tokina Cinema 50-135mm T2.9']},
      {name:'Sigma DG DN zoom', items:['Sigma 16-28mm F2.8 DG DN','Sigma 28-70mm F2.8 DG DN','Sigma 18-50mm F2.8 DC DN','Sigma 100-400mm DG DN','Sigma 24mm F1.4 DG DN Art','Sigma 105mm F2.8 DG DN Macro Art']},
      {name:'Samyang VDSLR / cine', items:['Samyang 14mm T3.1','Samyang 24mm T1.5','Samyang 35mm T1.5','Samyang 50mm T1.5','Samyang 85mm T1.5','Samyang 135mm T2.2','Samyang AF 35-150mm F2-2.8']},
      {name:'Tamron', items:['Tamron 17-28mm F2.8','Tamron 28-75mm F2.8 G2','Tamron 35-150mm F2-2.8','Tamron 70-180mm F2.8 G2','Tamron 28-200mm F2.8-5.6']}]},
    {brand:'Anamorfiche', sets:[
      {name:'Atlas Orion 2x (T2)', items:prime('Atlas Orion', [25,32,40,50,65,80,100], 'T2 2x')},
      {name:'Atlas Mercury 1.5x FF (T2.2)', items:[...prime('Atlas Mercury', [24,27,32,36,42,54,72,95], 'T2.2 1.5x'), 'Atlas Mercury 138mm T2.6 1.5x']},
      {name:'DZOFilm Arcana 1.5x FF (T2.1)', items:prime('DZOFilm Arcana', [32,45,75], 'T2.1 1.5x')},
      {name:'Laowa Nanomorph 1.5x S35 (T2.4)', items:prime('Laowa Nanomorph', [27,35,50,65,80], 'T2.4 1.5x')},
      {name:'Laowa Proteus 2x', items:prime('Laowa Proteus', [28,35,45,60,85,100], 'T2 2x')},
      {name:'DZOFilm Pavo 2x', items:prime('DZOFilm Pavo', [28,32,40,55,75,100], 'T2.1 2x')},
      {name:'Blazar Remus 1.5x', items:prime('Blazar Remus', [33,45,65], 'T2 1.5x')},
      {name:'Hawk V-Lite 2x', items:prime('Hawk V-Lite', [28,35,45,55,65,80,110,140], 'T2.2 2x')},
      {name:'Sirui Venus 1.6x', items:['Sirui Venus 35mm T2.9 1.6x','Sirui Venus 50mm T2.9 1.6x','Sirui Venus 75mm T2.9 1.6x']}]},
    {brand:'Vintage', sets:[
      {name:'Canon K35', items:['Canon K35 18mm T1.5','Canon K35 24mm T1.5','Canon K35 35mm T1.3','Canon K35 55mm T1.3','Canon K35 85mm T1.3']},
      {name:'Cooke Speed Panchro', items:prime('Cooke Speed Panchro', [18,25,32,40,50,75], 'T2.3')},
      {name:'Lomo e Kowa anamorfiche', items:['Lomo Roundfront 35mm 2x','Lomo Roundfront 50mm 2x','Lomo Roundfront 75mm 2x','Kowa Prominar 40mm 2x','Kowa Prominar 50mm 2x','Kowa Prominar 75mm 2x','Kowa Prominar 100mm 2x']},
      {name:'Fotografiche', items:['Helios 44-2 58mm f/2','Nikon AI-S 50mm f/1.4','Leica Summilux-R 50mm f/1.4','Contax Zeiss 50mm f/1.4','Olympus Zuiko 50mm f/1.4']}]},
    {brand:'Laowa', sets:[
      {name:'Ranger zoom (T2.9)', items:['Laowa Ranger 16-30mm T2.9','Laowa Ranger 28-75mm T2.9','Laowa Ranger 75-180mm T2.9']},
      {name:'Probe e grandangoli', items:['Laowa 24mm T14 2x Macro Probe','Laowa 12mm f/2.8 Zero-D','Laowa 9mm f/2.8 Zero-D']}]},
    {brand:'Panasonic · Fujifilm · Nikon', sets:[
      {name:'Lumix S', items:['Lumix S 24-105mm F4','Lumix S 20-60mm F3.5-5.6','Lumix S PRO 24-70mm F2.8','Lumix S 18-40mm F4.5-6.3','Lumix S 50mm F1.8','Lumix S 85mm F1.8']},
      {name:'Lumix / Leica MFT', items:['Leica DG 12-60mm F2.8-4','Leica DG 10-25mm F1.7','Lumix G X 12-35mm F2.8','Lumix G 25mm F1.7']},
      {name:'Fujinon X', items:['Fujinon XF 16-55mm F2.8','Fujinon XF 18-55mm F2.8-4','Fujinon XF 23mm F1.4','Fujinon XF 33mm F1.4','Fujinon XF 56mm F1.2']},
      {name:'Nikkor Z', items:['Nikkor Z 24-70mm f/2.8 S','Nikkor Z 14-24mm f/2.8 S','Nikkor Z 70-200mm f/2.8 VR S','Nikkor Z 35mm f/1.4','Nikkor Z 50mm f/1.8 S','Nikkor Z 85mm f/1.8 S']}]}
  ]
};
/* per-camera suggestions: shown first in Profilo / Codec / ISO */
const PROFILES = [
  [/^ARRI/, {look:['LogC4','LogC3','Rec.709'], codec:['ARRIRAW','ProRes 4444 XQ','ProRes 4444','ProRes 422 HQ']}],
  [/^RED/, {look:['Log3G10','Rec.709'], codec:['R3D HQ','R3D MQ','R3D LQ','ProRes 4444 XQ','ProRes 422 HQ']}],
  [/^Sony (VENICE|BURANO)/, {look:['S-Log3','Rec.709'], codec:['X-OCN XT','X-OCN ST','X-OCN LT','XAVC 4K','ProRes 422 HQ']}],
  [/^Sony/, {look:['S-Log3','S-Cinetone','HLG','Rec.709'], codec:['XAVC S-I','XAVC S','XAVC HS','ProRes RAW']}],
  [/^Canon/, {look:['C-Log2','C-Log3','Canon 709','HLG'], codec:['Cinema RAW Light','XF-AVC','XF-AVC S','XF-HEVC S']}],
  [/^Blackmagic/, {look:['BMD Film Gen5','Rec.709'], codec:['BRAW 3:1','BRAW 5:1','BRAW 8:1','BRAW 12:1','BRAW Q0','BRAW Q5','ProRes 422 HQ']}],
  [/^Panasonic/, {look:['V-Log','HLG','Rec.709'], codec:['ProRes RAW','ProRes 422 HQ','H.265 10-bit','H.264']}],
  [/^Nikon/, {look:['N-Log','HLG','Rec.709'], codec:['N-RAW','ProRes RAW','ProRes 422 HQ','H.265 10-bit']}],
  [/^Fujifilm/, {look:['F-Log2','F-Log','Eterna'], codec:['ProRes 422 HQ','ProRes RAW','H.265 10-bit']}],
  [/^DJI/, {look:['D-Log','D-Log M','HLG','Rec.709'], codec:['ProRes RAW','ProRes 422 HQ','H.265 10-bit']}],
  [/^Apple/, {look:['Apple Log','HDR','SDR'], codec:['ProRes 422 HQ','ProRes 422','HEVC']}],
  [/^Z CAM/, {look:['Z-Log2','Rec.709'], codec:['ZRAW','ProRes 422 HQ','H.265 10-bit']}],
  [/^Kinefinity/, {look:['KineLOG3','Rec.709'], codec:['ProRes RAW','ProRes 422 HQ']}],
  [/^GoPro/, {look:['GP-Log','Flat','Natural'], codec:['HEVC','H.264']}]
];
// native (base) ISO in log, only where well documented
const BASE_ISO = {'Sony FX6':['800','12800'], 'Sony FX3':['800','12800'], 'Sony FX30':['800','2500'], 'Sony FX9':['800','4000'], 'Sony VENICE 2':['800','3200'], 'Sony VENICE':['500','2500'], 'Sony BURANO':['800','3200'], 'Sony Alpha 7S III':['640','12800'],
  'Canon EOS C70':['800','3200'], 'Canon EOS C300 Mark III':['800','3200'], 'Canon EOS C400':['800','3200','12800'], 'Canon EOS C80':['800','3200','12800'],
  'Panasonic LUMIX S1H':['640','4000'], 'Blackmagic Cinema Camera 6K':['400','3200'], 'Blackmagic Pocket 6K Pro':['400','3200'], 'Blackmagic Pocket 4K':['400','3200'],
  'ARRI ALEXA 35':['800'], 'ARRI ALEXA Mini LF':['800'], 'ARRI ALEXA Mini':['800'], 'RED KOMODO 6K':['800'], 'RED V-RAPTOR 8K VV':['800']};
// what each body can do: internal ND (false = none, use filters), resolutions, codecs, profiles, max fps.
// first match wins per key, so models come before their brand; missing keys fall back to the generic lists.
// shortcut: hand-written from maker specs, main cinema bodies only; others use brand defaults or the full lists.
const ND = {arri:['Clear','0.6','1.2','1.8'], venice:['Clear','0.3','0.6','0.9','1.2','1.5','1.8','2.1','2.4'], sonyv:['Clear','1/4','1/8','1/16','1/32','1/64','1/128'],
  steps3:['Clear','1/4','1/16','1/64'], canon:['Clear','2 stop','4 stop','6 stop','8 stop','10 stop'], st3:['Clear','2 stop','4 stop','6 stop'], dens3:['Clear','0.6','1.2','1.8'],
  edns:['Clear','0.6','0.9','1.2','1.5','1.8','2.1'], st7:['Clear','2 stop','3 stop','4 stop','5 stop','6 stop','7 stop'], st9:['Clear','2 stop','3 stop','4 stop','5 stop','6 stop','7 stop','8 stop','9 stop']};
const PRORES = ['ProRes 4444 XQ','ProRes 4444','ProRes 422 HQ','ProRes 422'];
const SPECS = [
  [/ALEXA 265/, {nd:false, fps:60}],
  [/ALEXA 35|ALEXA 265/, {nd:ND.arri, res:['4.6K 3:2 Open Gate','4.6K 16:9','4K 16:9','4K 2:1','3.3K 6:5','3K 1:1','2K 16:9','HD'], look:['LogC4','Rec.709'], fps:120}],
  [/ALEXA (Mini LF|LF)/, {nd:ND.arri, res:['4.5K LF Open Gate','4.5K LF 2.39:1','3.8K LF UHD','2.8K LF 1:1','HD'], fps:90}],
  [/ALEXA Mini$/, {nd:ND.arri, res:['3.4K Open Gate','3.2K','2.8K','4K UHD','2.8K 4:3 anamorfico','HD'], fps:200}],
  [/AMIRA/, {nd:['Clear','0.6','1.2','2.1'], res:['4K UHD','3.2K','2.8K','HD'], codec:PRORES, fps:200}],
  [/ALEXA 65/, {nd:false, res:['6.5K Open Gate','5.1K','4.3K','HD'], codec:['ARRIRAW'], fps:60}],
  [/^ARRI/, {nd:false, res:['3.4K Open Gate','2.8K','HD'], fps:120}],
  [/V-RAPTOR XL/, {nd:ND.st7}],
  [/V-RAPTOR.*VV/, {res:['8K 17:9','8K 2.4:1','7K','6K','5K','4K','2K'], fps:600}],
  [/V-RAPTOR.*S35/, {res:['8K 17:9','6K','5K','4K','2K'], fps:400}],
  [/KOMODO-X/, {res:['6K 17:9','6K 2.4:1','5K','4K','2K'], fps:240}],
  [/KOMODO/, {res:['6K 17:9','6K 2.4:1','5K','4K','2K'], codec:['R3D HQ','R3D MQ','R3D LQ','ProRes 422 HQ','ProRes 422'], fps:120}],
  [/^RED/, {nd:false, res:['8K','6K','5K','4K','2K'], codec:['R3D HQ','R3D MQ','R3D LQ','R3D ELQ','ProRes 4444 XQ','ProRes 422 HQ']}],
  [/VENICE 2/, {nd:ND.venice, res:['8.6K 3:2','8.2K 17:9','8.2K 2.39:1','6K 3:2','5.8K 17:9','4K 17:9','4K 4:3'], codec:['X-OCN XT','X-OCN ST','X-OCN LT','ProRes 4444 XQ','ProRes 422 HQ','XAVC 4K'], fps:120}],
  [/VENICE/, {nd:ND.venice, res:['6K 3:2','6K 17:9','4K 4:3','4K 17:9','UHD','HD'], codec:['X-OCN XT','X-OCN ST','X-OCN LT','XAVC 4K','ProRes 4444','ProRes 422 HQ'], fps:120}],
  [/BURANO/, {nd:ND.edns, res:['8.6K 17:9','8.6K 16:9','6K 17:9','4K 17:9','UHD','HD'], codec:['X-OCN LT','XAVC H','XAVC-I','XAVC-L'], fps:120}],
  [/FX9|FR7|FS7/, {nd:ND.sonyv, res:['DCI 4K','UHD','FHD'], codec:['XAVC-I','XAVC-L','ProRes RAW (esterno)'], fps:180}],
  [/FX6/, {nd:ND.sonyv, res:['DCI 4K','UHD','FHD'], codec:['XAVC S-I','XAVC S','XAVC HS','ProRes RAW (esterno)'], fps:240}],
  [/FS5/, {nd:ND.sonyv, res:['UHD','FHD'], codec:['XAVC L','XAVC S'], fps:240}],
  [/F65|F55/, {nd:false, codec:['F65RAW','X-OCN','XAVC 4K'], fps:120}],
  [/^Sony (FX3|FX30|FX2)/, {res:['DCI 4K','UHD','FHD'], fps:240}],
  [/^Sony/, {nd:false, res:['UHD','FHD'], fps:120}],
  [/C70|C300 Mark III|C500 Mark II|C400|C80|C200|C300 Mark II|C700/, {nd:ND.canon}],
  [/C400/, {res:['6K 17:9','DCI 4K','UHD','2K','FHD'], fps:180}],
  [/C500 Mark II|C700/, {res:['5.9K 17:9','DCI 4K','UHD','2K','FHD'], fps:120}],
  [/C70|C300 Mark III|C80/, {res:['DCI 4K','UHD','2K','FHD'], fps:180}],
  [/R5 C|R5 Mark II|R5$/, {res:['8K DCI','8K UHD','DCI 4K','UHD','2K','FHD'], fps:120}],
  [/XF605|XF705/, {nd:ND.steps3, res:['UHD','FHD'], codec:['XF-AVC','XF-HEVC','H.264'], look:['Canon Log 3','HLG','BT.709']}],
  [/^Canon/, {nd:false, res:['DCI 4K','UHD','FHD'], fps:120}],
  [/URSA Cine/, {nd:ND.st3, res:['12K 3:2 Open Gate','12K 17:9','9K','8K','4K'], codec:['BRAW 3:1','BRAW 5:1','BRAW 8:1','BRAW 12:1','BRAW Q0','BRAW Q5'], fps:100}],
  [/URSA Mini Pro 12K/, {nd:ND.st3, res:['12K 17:9','12K 2.4:1','8K','6K','4K'], codec:['BRAW 5:1','BRAW 8:1','BRAW 12:1','BRAW 18:1','BRAW Q0','BRAW Q5'], fps:220}],
  [/URSA/, {nd:ND.st3, res:['4.6K','4K DCI','UHD','3K','HD'], fps:120}],
  [/Pocket 6K Pro/, {nd:ND.st3}],
  [/Pocket 6K/, {res:['6K 3:2','6K 2.4:1','5.7K 17:9','4K DCI','3.7K 6:5 anamorfico','2.8K 17:9','HD'], codec:['BRAW 3:1','BRAW 5:1','BRAW 8:1','BRAW 12:1','BRAW Q0','BRAW Q5'], fps:120}],
  [/Pocket 4K/, {res:['4K DCI','UHD','2.6K','HD'], fps:120}],
  [/Cinema Camera 6K|PYXIS 6K/, {res:['6K 3:2 Open Gate','6K 17:9','6K 2.4:1','4K DCI','4K 2.4:1','HD'], codec:['BRAW 3:1','BRAW 5:1','BRAW 8:1','BRAW 12:1','BRAW Q0','BRAW Q5'], fps:100}],
  [/^Blackmagic/, {nd:false}],
  [/EVA1|VariCam/, {nd:ND.dens3, res:['5.7K','DCI 4K','UHD','2K','FHD'], codec:['ProRes 4444','ProRes 422 HQ','AVC-Intra'], fps:120}],
  [/CX350/, {nd:ND.steps3, res:['UHD','FHD'], codec:['HEVC','H.264'], fps:120}],
  [/S1H|S1II|S5II/, {res:['6K 3:2','5.9K 16:9','DCI 4K','UHD','FHD'], fps:120}],
  [/GH7|GH6/, {res:['5.7K','DCI 4K','UHD','FHD'], fps:240}],
  [/^Panasonic/, {nd:false, res:['DCI 4K','UHD','FHD'], fps:120}],
  [/Ronin 4D/, {nd:ND.st9, res:['8K','6K','DCI 4K','UHD','2K'], codec:['ProRes RAW','ProRes 422 HQ','H.264'], fps:120}],
  [/^DJI/, {nd:false}],
  [/MAVO Edge/, {nd:ND.edns}],
  [/^Nikon Z(R|9|8)/, {res:['8K','6K','DCI 4K','UHD','FHD'], fps:120}],
  [/^(Nikon|Fujifilm X|Leica|Sigma|Z CAM|Kinefinity|Apple|GoPro|Insta360|Samsung|Phantom|Freefly|Chronos)/, {nd:false}]
].concat(PROFILES);
const camSpec = body => { body = String(body||''); const out = {}; if (!body) return out;
  SPECS.forEach(([re, sp]) => { if (re.test(body)) for (const k in sp) if (!(k in out)) out[k] = sp[k]; }); return out; };
const bodyHints = body => { const sp = camSpec(body); return {look:sp.look||[], codec:sp.codec||[], res:sp.res||[], nd:sp.nd||[], iso:BASE_ISO[String(body||'')]||[]}; };
const PRESETS = {
  cam: ['A','B','C','D','E','F'],
  stop: ['1.3','1.4','1.6','1.8','1.9','2','2.1','2.2','2.5','2.8','3.2','3.5','4','4.5','5','5.6','6.3','7.1','8','9','10','11','13','14','16','22'],
  iso: ['50','64','80','100','125','160','200','250','320','400','500','640','800','1000','1250','1600','2000','2500','3200','4000','5000','6400','8000','10000','12800','16000','25600'],
  shutter: ['360°','270°','180°','172.8°','144°','90°','45°','22.5°','11.25°','1/24','1/25','1/30','1/48','1/50','1/60','1/96','1/100','1/120','1/125','1/200','1/250','1/500','1/1000'],
  wb: ['2700','2800','3000','3200','3400','3600','4000','4300','4500','5000','5200','5600','6000','6500','7000','7500','8000'],
  fps: ['23.976','24','25','29.97','30','48','50','59.94','60','72','96','100','119.88','120','150','180','200','240'],
  nd: ['Clear','1/4 (0.6)','1/8 (0.9)','1/16 (1.2)','1/32 (1.5)','1/64 (1.8)','1/128 (2.1)','ND variabile'],
  look: ['S-Log3','S-Cinetone','HLG','Rec.709','LogC4','LogC3','Log3G10','C-Log2','C-Log3','Canon 709','BMD Film Gen5','V-Log','N-Log','F-Log2','F-Log','D-Log','D-Log M','Apple Log','Z-Log2','KineLOG3','GP-Log'],
  codec: ['ARRIRAW','R3D HQ','R3D MQ','X-OCN ST','XAVC S-I','XAVC S','XAVC HS','Cinema RAW Light','XF-AVC','BRAW 3:1','BRAW 5:1','BRAW 8:1','BRAW 12:1','N-RAW','ZRAW','ProRes RAW','ProRes 4444 XQ','ProRes 4444','ProRes 422 HQ','ProRes 422','H.265 10-bit','H.264'],
  res: ['8K','6K','5.7K','4.6K','DCI 4K','UHD 4K','3.8K','2K','FHD','Open Gate'],
  aspect: ['16:9','9:16','Open Gate (OG)','Open Gate 3:2','17:9 (DCI)','2.39:1','2.40:1','2.35:1','2.76:1','2.20:1','2:1','1.90:1','1.85:1','1.66:1','1.43:1 (IMAX)','4:3','3:2','5:4','6:5','1:1','4:5','3:4','2:3',
    'Anamorfico 2x','Anamorfico 1.8x','Anamorfico 1.65x','Anamorfico 1.5x','Anamorfico 1.33x','Anamorfico 1.25x','Super 35','Full frame','Large format','Super 16'],
  filter: ['ND 0.3','ND 0.6','ND 0.9','ND 1.2','ND 1.5','ND 1.8','ND 2.1','ND 2.4','ND variabile','IRND 0.3','IRND 0.6','IRND 0.9','IRND 1.2','IRND 1.5','IRND 1.8','IRND 2.1','ND Grad 0.3 soft','ND Grad 0.6 soft','ND Grad 0.9 soft','ND Grad 0.6 hard','ND Grad 0.9 hard','Polarizzatore','Polarizzatore rotante','Hot Mirror','Clear / Optical Flat',
    'Black Pro-Mist 1/8','Black Pro-Mist 1/4','Black Pro-Mist 1/2','Black Pro-Mist 1','Pro-Mist 1/8','Pro-Mist 1/4','Pro-Mist 1/2','Glimmerglass 1/8','Glimmerglass 1/4','Glimmerglass 1/2','Black Satin 1/8','Black Satin 1/4','Black Satin 1/2','Hollywood Black Magic 1/8','Hollywood Black Magic 1/4','Black Diffusion FX 1/4','Black Diffusion FX 1/2','Classic Soft 1/4','Soft FX 1/2','CineBloom 10%','CineBloom 20%','Fog 1/2','Diffusione',
    'Low Con 1','Ultra Con 1','Coral 1/2','Antique Suede','85','81EF','80A','Streak blu','Streak ambra','Star 4 punte','Star 6 punte','Diottria +1/2','Diottria +1','Diottria +2','Diottria +3','Split diopter']
};
const FILTER_FAMS = [['Densità neutra (ND)', /^(IR)?ND /], ['Diffusione', /Mist|Glimmer|Satin|Hollywood|Diffusi|Soft|Bloom|Fog/], ['Contrasto e colore', /Con |Coral|Suede|^8/],
  ['Effetti', /Streak|Star/], ['Diottrie', /Diottria|diopter/], ['Polarizzatori e protezione', /./]]; // first match wins
const filterFam = v => FILTER_FAMS.findIndex(([, re]) => re.test(v));
const filterSplit = v => { const m = /^(.+?) (\+?\d[\d./]*%?)( soft| hard)?$/.exec(v); return m ? [m[1] + (m[3] || ''), m[2]] : [v, v]; }; // 'Black Pro-Mist 1/4' → series + strength
const RIGS = ['Cavalletto','Spalla','A mano','Easyrig','Gimbal','Steadicam','Slider','Dolly','Gru / Jib','Car mount','Drone','Sottomarino / Splash'];
const ANGLES = ['Altezza occhi','Bassa','Alta','Dal basso','Dall’alto','Zenitale','Rasoterra','Olandese','Soggettiva'];
const SETUP_KEYS = ['size','move','rig','angle','fps','iso','stop','shutter','wb','nd','filter','look','codec','res','aspect','sound'];
const CONT = [['cast','Personaggi in scena'],['costumi','Costumi'],['trucco','Trucco e capelli'],['oggetti','Oggetti di scena'],['scenografia','Scenografia e arredo'],['note','Note di raccordo (posizioni, sguardi, mani, liquidi, luce)']];
const isTouch = matchMedia('(pointer:coarse)').matches;

/* ---------- date / time helpers ---------- */
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const hhmm = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtDate = iso => { if (!iso) return ''; const [y,m,d] = iso.split('-').map(Number); return new Date(y, m-1, d).toLocaleDateString(loc(), {weekday:'short', day:'numeric', month:'short'}); };
const fmtDur = s => { if (s == null || s === '' || isNaN(s)) return ''; if (s > 0 && s < 1) return '<0:01'; s = Math.round(s); return `${Math.floor(s/60)}:${pad(s%60)}`; };
const parseDur = v => { v = String(v||'').trim(); if (!v) return null; if (v.includes(':')) { const [m,s] = v.split(':').map(Number); return (m||0)*60 + (s||0); } const n = Number(v.replace(',','.')); return isNaN(n) ? null : n; };
// marker durante il take: o = secondi dal Motore, n = nota. TC del punto = TC d'inizio del take + o
const ptTC = (t, o, c) => { const v = (c ? tcFor(t, c) : '') || t.tc || '', m = /^(\d\d)[:;.](\d\d)[:;.](\d\d)[:;.](\d\d)$/.exec(v); if (!m) return '';
  const r = Math.round(Number(t.fps) || Number(P()?.fps) || 25), f = (((+m[1] * 60 + +m[2]) * 60 + +m[3]) * r + +m[4] + Math.round(o * r)) % (86400 * r);
  return [Math.floor(f / r / 3600), Math.floor(f / r / 60) % 60, Math.floor(f / r) % 60, f % r].map(x => String(x).padStart(2, '0')).join(':'); };
// marker buttons of the project: name and DaVinci Resolve colour; points saved before these existed are the first button
const MKCOL = {Blue:'#3c8ce6', Cyan:'#3fd0d8', Green:'#46b85a', Yellow:'#f1d43a', Red:'#e5484d', Pink:'#f08bc0', Purple:'#9b6be0', Fuchsia:'#d63fb0', Rose:'#f0a0a8', Lavender:'#b9a6f0', Sky:'#8fd0f5', Mint:'#8fe0b8', Lemon:'#f2ee8a', Sand:'#cdb38a', Cocoa:'#8a6a4f', Cream:'#f3ead2'};
const MKNAME = {Blue:'Blu', Cyan:'Ciano', Green:'Verde', Yellow:'Giallo', Red:'Rosso', Pink:'Rosa', Purple:'Viola', Fuchsia:'Fucsia', Rose:'Rosa antico', Lavender:'Lavanda', Sky:'Cielo', Mint:'Menta', Lemon:'Limone', Sand:'Sabbia', Cocoa:'Cacao', Cream:'Crema'};
const mkTypes = p => p?.mk?.length ? p.mk : [{id:'m', name:'Marker', color:'Blue'}];
const mkOf = (p, x) => mkTypes(p).find(k => k.id === x.k) || mkTypes(p)[0];
// "10:42:07:12 Fuoco — note"; with col the Resolve colour goes in brackets, for Claude
const ptsTxt = (t, c, col) => (t.pts || []).map(x => { const k = mkOf(P(), x); return `${ptTC(t, x.o, c) || '+' + fmtDur(x.o)}${col ? ` [${k.color}]` : ''} ${k.name}${x.n ? ' — ' + x.n : ''}`; }).join(', ');
const fmtClock = ms => { const t = Math.max(0, ms)/1000; return `${pad(Math.floor(t/60))}:${pad(Math.floor(t%60))}.${Math.floor((t*10)%10)}`; };
const tcNow = (fps = 25, off = 0) => { const d = new Date(Date.now() + off), r = Math.round(Number(fps)) || 25; return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}:${pad(Math.min(r-1, Math.floor(d.getMilliseconds()/1000*r)))}`; };
const incClip = v => String(v||'').replace(/(\d+)(?!.*\d)/, m => String(Number(m)+1).padStart(m.length, '0'));
const parseEighths = v => { v = String(v||'').trim(); if (!v) return 0; let n = 0; const w = v.match(/^(\d+)(?:\s+(\d+)\/8)?$/), f = v.match(/^(\d+)\/8$/); if (f) n = +f[1]; else if (w) n = (+w[1])*8 + (+(w[2]||0)); return n; };
const fmtEighths = n => { const p = Math.floor(n/8), r = n%8; return (p ? p : '') + (r ? (p ? ' ' : '') + r + '/8' : (p ? '' : '0')); };
const setupLine = o => [o.size, o.move, o.rig, o.angle, o.lens, o.stop && 'T'+o.stop, o.iso && 'ISO '+o.iso, o.shutter, o.wb && o.wb+'K', o.nd && o.nd !== 'Clear' && 'ND '+o.nd, o.filter, o.look, o.aspect, o.sound && 'Audio '+o.sound].filter(Boolean).join(' · ');
const sumDur = ts => ts.reduce((a,t) => a + (Number(t.dur)||0), 0);
const fmtLong = s => { s = Math.round(s); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return h ? `${h}h ${pad(m)}m` : `${m}m ${pad(x)}s`; };

/* ---------- state ---------- */
function newDay(n, date) { return {id:uid(), n, date:date||localDate(), location:'', call:'', first:'', lunchIn:'', lunchOut:'', wrap:'', notes:''}; }
function newProject(o = {}) {
  const days = (o.dates || [localDate()]).map((d,i) => Object.assign(newDay(i+1, d), {location:o.location||''}));
  return {id:uid(), title:o.title||'Nuovo progetto', client:o.client||'', director:o.director||'', dop:'', supervisor:'', production:o.production||'', fps:'25', format:'', notes:'',
    days, dayId:days[0].id, scenes:[], takes:[], trash:[],
    slate:{scene:'1', shot:'A', take:1, cam:'A', card:'A001', clip:'', lens:'', recStart:null, lastDur:0, tcStart:'', notes:'', tags:[], size:'', move:'', fps:'', iso:'', stop:'', shutter:'', wb:'', filter:'', sound:''}, tcAuto:true, created:Date.now()};
}
let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.projects)) S = {v:1, theme:'auto', cur:null, projects:[], tab:'ciak', filter:'all', q:''};
  if (!S.projects.some(p => p.id === S.cur)) S.cur = S.projects[0]?.id || null;
  S.projects.forEach(migrate);
}
function migrate(p) {
  if (p.tcAuto === undefined) p.tcAuto = true;
  if (!p.shotStyle) p.shotStyle = p.shotNum ? 'num' : 'let'; delete p.shotNum;
  p.trash = p.trash || [];
  p.slate = Object.assign({audio:[], clip:'', tcStart:'', notes:'', tags:[], size:'', move:'', fps:'', iso:'', stop:'', shutter:'', wb:'', filter:'', sound:''}, p.slate);
  (p.scenes||[]).forEach(s => { s.cont = Object.assign({cast:'', costumi:'', trucco:'', oggetti:'', scenografia:'', note:''}, s.cont); s.photos = s.photos || []; s.audio = s.audio || []; if (s.est === undefined) s.est = null; });
  (p.takes||[]).forEach(t => { t.fav = !!t.fav; t.photos = t.photos || []; t.tags = t.tags || []; t.audio = t.audio || []; });
}
let saveT;
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Memoria piena: esporta un backup'); } }
function save() { clearTimeout(saveT); saveT = setTimeout(persist, 120); }
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { clearTimeout(saveT); persist(); } });
addEventListener('pagehide', persist);
const P = () => S.projects.find(p => p.id === S.cur) || null;
const D = () => { const p = P(); return p.days.find(d => d.id === p.dayId) || p.days[0]; };
const dayOf = (p, id) => p.days.find(d => d.id === id);

/* ---------- photo store (IndexedDB) ---------- */
const idb = (() => {
  let dbp;
  const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('ciak-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('p', mode); const q = fn(t.objectStore('p')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return {get:k => tx('readonly', s => s.get(k)), set:(k,v) => tx('readwrite', s => s.put(v,k)), del:k => tx('readwrite', s => s.delete(k))};
})();
function compress(file, max = 1400, q = .74) {
  return new Promise((res, rej) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max/Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', q)); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); };
    img.src = u;
  });
}

async function addFiles(files, push, collect) {
  files = [...(files||[])]; if (!files.length) return 0; collect(); let ok = 0;
  if (files.length > 1) toast(`Carico ${files.length} foto…`);
  for (const f of files) { try { const data = await compress(f); const pid = uid(); await idb.set(pid, data); push(pid); ok++; } catch (x) {} }
  if (ok < files.length) toast(`${files.length - ok} foto non caricate`);
  return ok;
}
/* ---------- ui helpers ---------- */
let toastT;
// the notice is short and never takes taps; undo lives in the ↶ button of the top bar, always there, for the last 30 actions of the open project
const UNDO = [];
function toast(msg, action, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>`;
  if (fn) { UNDO.push({fn, m:msg, ctx:S.cur}); if (UNDO.length > 30) UNDO.shift(); undoBtn(); }
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 1600);
}
function undoBtn() { const b = $('#undo'); if (!b) return; const top = UNDO.filter(x => x.ctx === S.cur).at(-1); b.disabled = !top; b.title = top ? `Annulla: ${top.m}` : 'Niente da annullare'; }
function undoLast() { const i = UNDO.findLastIndex(x => x.ctx === S.cur); if (i < 0) return; const [e] = UNDO.splice(i, 1); e.fn(); undoBtn(); toast(`Annullato: ${e.m}`); }
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
/* ---------- languages: the UI is written in Italian; i18n.js maps each Italian text (or pattern with {0}…) to the other languages ---------- */
const LANGS = [['it','Italiano'],['en','English'],['es','Español'],['fr','Français'],['de','Deutsch'],['pt','Português'],['zh','中文']];
const LOCALE = {it:'it-IT', en:'en-GB', es:'es-ES', fr:'fr-FR', de:'de-DE', pt:'pt-PT', zh:'zh-CN'};
let LANG = 'it';
let pdfOn = false; // Chinese dates would print as empty boxes in Helvetica
const loc = () => pdfOn && LANG === 'zh' ? 'en-GB' : LOCALE[LANG];
const compile = d => d && {d, pats: Object.keys(d).filter(k => /\{\d\}/.test(k)).map(k => {
  const ids = [...k.matchAll(/\{(\d)\}/g)].map(m => +m[1]);
  return [new RegExp('^' + k.split(/\{\d\}/).map(s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('(.*?)') + '$'), k, ids, k.split('{')[0]]; }).sort((x, y) => y[1].replace(/\{\d\}/g, '').length - x[1].replace(/\{\d\}/g, '').length)}; // most specific pattern wins
let DICT = null, DICT_PDF = null; // PDF uses Helvetica, which has no Chinese glyphs: zh PDFs fall back to English
const trWith = (D, s) => {
  if (!D || typeof s !== 'string') return s; const core = s.trim(); if (!core) return s;
  let o = D.d[core];
  if (o == null) for (const [re, k, ids, pre] of D.pats) { if (!core.startsWith(pre)) continue; const m = re.exec(core); if (m) { o = D.d[k].replace(/\{(\d)\}/g, (_, i) => { const c = m[ids.indexOf(+i) + 1] ?? ''; return D.d[c.trim()] ?? c.split(' · ').map(x => D.d[x.trim()] ?? D.d['· ' + x.trim()]?.replace(/^·\s*/, '') ?? x).join(' · '); }); break; } }
  if (o == null && core.includes(' · ')) { const parts = core.split(' · '), t = parts.map(x => trWith(D, x)); if (t.some((x, i) => x !== parts[i])) o = t.join(' · '); } // lines joined from pieces
  return o == null ? s : s.replace(core, o);
};
const tr = s => trWith(DICT, s), trPdf = s => trWith(DICT_PDF, s);
const SKIP_TR = 'textarea,script,style,.notr';
const trDone = new WeakMap(); // text node → value we wrote, so our own write is not translated again
const trOrig = new WeakMap(); // node or element → its Italian text/attributes, so the language can change live
const trText = n => { if (trDone.get(n) === n.nodeValue) return; const v = tr(n.nodeValue); if (v !== n.nodeValue) { trOrig.set(n, n.nodeValue); n.nodeValue = v; trDone.set(n, v); } };
function trTree(root) {
  if (!DICT) return;
  if (root.nodeType === 3) { if (!root.parentElement?.closest(SKIP_TR)) trText(root); return; }
  if (root.nodeType !== 1 || root.closest(SKIP_TR)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (!n.parentElement.closest(SKIP_TR)) trText(n);
  for (const el of [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')]) for (const a of ['placeholder','aria-label','title']) { const v = el.getAttribute?.(a); if (v) { const t = tr(v); if (t !== v) { const o = trOrig.get(el) || {}; o[a] ??= v; trOrig.set(el, o); el.setAttribute(a, t); } } }
}
const trObs = new MutationObserver(ms => { for (const m of ms) if (m.type === 'characterData') trTree(m.target); else m.addedNodes.forEach(trTree); });
function setLang(l) {
  LANG = LOCALE[l] ? l : 'it'; const L = self.L10N || {};
  DICT = LANG === 'it' ? null : compile(L[LANG]); DICT_PDF = LANG === 'zh' ? compile(L.en) : DICT;
  document.documentElement.lang = LANG; trObs.disconnect();
  if (DICT) { trObs.observe(document.body, {childList:true, subtree:true, characterData:true}); trTree(document.body); }
  document.title = tr('Script Supervisor · Note di edizione');
  const b = $('#langBtn'); if (b) b.textContent = LANG === 'zh' ? '中' : LANG.toUpperCase();
}
function switchLang(l) {
  if (l === LANG) return; S.lang = l; save(); try { localStorage.setItem('cinema-lang', l); } catch {} // una lingua per la home e tutte le app
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; // back to Italian, then translate again
  while ((n = w.nextNode())) if (trOrig.has(n) && trDone.get(n) === n.nodeValue) { n.nodeValue = trOrig.get(n); trOrig.delete(n); trDone.delete(n); }
  for (const el of document.body.querySelectorAll('[placeholder],[aria-label],[title]')) { const o = trOrig.get(el); if (o) { for (const a in o) el.setAttribute(a, o[a]); trOrig.delete(el); } }
  setLang(l); render();
}
function langMenu() {
  openDlg(`<div class="dh"><h2>Lingua</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="langlist notr">${LANGS.map(([k,l]) => `<button type="button" class="${LANG===k?'on':''}" data-k="${k}" lang="${k}">${l}</button>`).join('')}</div>`,
    e => { const b = e.target.closest('[data-k]'); if (b) { closeDlg(); switchLang(b.dataset.k); } else if (e.target.closest('[data-a=close]')) closeDlg(); });
}
const autoLang = () => (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2).toLowerCase()).find(x => LOCALE[x]) || 'en';
const dlg = $('#dlg'), dform = $('#dlgForm');
function openDlg(html, onClick) { dform.innerHTML = html; dform.onclick = onClick || null; dform.onchange = null; dform.oninput = null; dform.onsubmit = null; if (!dlg.open) dlg.showModal(); }
function closeDlg() { dlg.close(); dform.onclick = null; dlgGuard = null; }
// an editor sets dlgGuard (returns true when there are unsaved edits): a tap outside, Esc or ✕ then asks instead of throwing them away
let dlgGuard = null;
function softClose() { if (!dlgGuard?.()) { closeDlg(); return; }
  buzz(20); if (dform.querySelector('.dirty')) return;
  (dform.querySelector('.dact') || dform.lastElementChild).insertAdjacentHTML('beforebegin', '<div class="dirty" role="alert"><span>Modifiche non salvate</span><button type="button" class="btn sm danger" data-a="discard">Scarta</button></div>'); }
dlg.addEventListener('click', e => { if (e.target === dlg) softClose(); else if (e.target.closest('[data-a="discard"]')) closeDlg(); });
dlg.addEventListener('cancel', e => { if (dlgGuard?.()) { e.preventDefault(); softClose(); } });
function ask(msg, ok = 'Conferma', danger = true) {
  return new Promise(res => {
    openDlg(`<p style="font-size:17px;margin:4px 0 16px">${esc(msg)}</p><div class="dact"><button type="button" class="btn" data-a="no">Annulla</button><button type="button" class="btn ${danger?'danger':'pri'}" data-a="yes">${esc(ok)}</button></div>`,
      e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; closeDlg(); res(a === 'yes'); });
    const onC = () => { if (!dlg.open) { dlg.removeEventListener('close', onC); res(false); } }; dlg.addEventListener('close', onC);
  });
}
function holdConfirm({title, msg, label = 'Tieni premuto per eliminare', reason = false}) {
  return new Promise(res => {
    let done = false, timer = null;
    const onClose = () => { if (!dlg.open) finish(false); };
    const finish = v => { if (done) return; done = true; clearTimeout(timer); dlg.removeEventListener('close', onClose); closeDlg(); res(v); };
    openDlg(`<div class="dh"><h2>${esc(title)}</h2><button type="button" class="x" data-a="no" aria-label="Annulla">✕</button></div>
      <p style="margin:0 0 14px;font-size:16px">${esc(msg)}</p>
      ${reason ? `<label class="fld" style="margin-bottom:14px"><span>Motivo (facoltativo)</span><input name="reason" placeholder="Es. registrato per errore, doppione"></label>` : ''}
      <button type="button" class="holdbtn" id="holdBtn"><i></i><span>${esc(label)}</span></button>
      <p class="note" id="holdHint" style="text-align:center">Tieni premuto finché la barra non si riempie.</p>
      <div class="dact"><button type="button" class="btn" data-a="no" style="flex:1">Annulla</button></div>`,
      e => { if (e.target.closest('[data-a="no"]')) finish(false); });
    dlg.addEventListener('close', onClose);
    const hb = $('#holdBtn'), start = e => { e.preventDefault(); hb.classList.add('go'); buzz(10);
      timer = setTimeout(() => { buzz([30,40,60]); const r = reason ? String(new FormData(dform).get('reason')||'').trim() : ''; finish({ok:true, reason:r}); }, 1500); };
    const stop = () => { if (done) return; clearTimeout(timer); if (hb.classList.contains('go')) { hb.classList.remove('go'); $('#holdHint').textContent = 'Non hai tenuto premuto abbastanza: riprova.'; } };
    hb.addEventListener('pointerdown', start); ['pointerup','pointerleave','pointercancel'].forEach(ev => hb.addEventListener(ev, stop));
    hb.addEventListener('contextmenu', e => e.preventDefault());
    hb.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(e); });
    hb.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') stop(); });
  });
}
const nextShot = v => { v = String(v||'').trim(); const m = v.match(/^(.*?)([A-Za-z])$/); if (m) { const c = m[2]; if (c === 'Z' || c === 'z') return m[1] + (c === 'Z' ? 'AA' : 'aa'); return m[1] + String.fromCharCode(c.charCodeAt(0)+1); } const n = v.match(/^(.*?)(\d+)$/); return n ? n[1] + (Number(n[2])+1) : v + 'A'; };
const prevShot = v => { v = String(v||'').trim(); const m = v.match(/^(.*?)([B-Zb-z])$/); if (m) return m[1] + String.fromCharCode(m[2].charCodeAt(0)-1); const n = v.match(/^(.*?)(\d+)$/); return n && Number(n[2]) > 1 ? n[1] + (Number(n[2])-1) : v; };
/* slate formats: scene-shot-take as 1-A-1, 1-1-1 or 1-1A-1 (shot = scene + letter) */
const SHOT_STYLES = [['let','1-A-1','Lettere','Sc. 1 · Inq. A, B, C'],['num','1-1-1','Numeri','Sc. 1 · Inq. 1, 2, 3'],['scn','1-1A-1','Numero + lettera','Inq. 1A, 1B… poi 2A, 2B']];
const shotIdx = v => { v = String(v||'').trim(); let m = v.match(/^\d*([A-Za-z])$/); if (m) return m[1].toUpperCase().charCodeAt(0) - 64; return /^\d+$/.test(v) ? +v : 0; };
const fmtShot = (i, style, scene) => style === 'num' ? String(i) : (style === 'scn' ? String(scene||'').trim() : '') + String.fromCharCode(64 + i);
const firstShot = (p, scene) => fmtShot(1, p.shotStyle, scene);
// A ↔ 1 ↔ 1A when the format changes mid-shoot
// 1A format: number and letter step separately; a new number starts again from A
const stepShotNum = (v, d) => { const m = String(v||'').trim().match(/^(\d*)([A-Za-z]*)$/); if (!m) return v; return Math.max(1, (+m[1] || 1) + d) + (m[2] ? (m[2] === m[2].toLowerCase() ? 'a' : 'A') : 'A'); };
// shot index in its own sequence: A/1 → 1; number+letter (1A, 1B, 2A) ranks among that scene's shots
const shotKey = v => { const m = String(v||'').trim().match(/^(\d*)([A-Za-z]?)$/); return m ? [+m[1] || 0, m[2] ? m[2].toUpperCase().charCodeAt(0) - 64 : 0] : null; };
const seqShot = (ts, t, style, scene) => {
  const k = shotKey(t.shot); if (!k) return t.shot;
  if (!(k[0] && k[1])) return convShot(t.shot, style, scene || t.scene);
  const all = [...new Set(ts.filter(x => x.scene === t.scene).map(x => x.shot))].filter(v => { const q = shotKey(v); return q && q[0] && q[1]; })
    .sort((a, b) => { const x = shotKey(a), y = shotKey(b); return x[0] - y[0] || x[1] - y[1]; });
  const i = all.indexOf(t.shot) + 1; return i >= 1 && i <= 26 ? fmtShot(i, style, scene || t.scene) : t.shot;
};
const convShot = (v, style, scene) => { const i = shotIdx(v); return i >= 1 && i <= 26 ? fmtShot(i, style, scene) : v; };
/* cameras rolling on a take: o.cam is the main one (its clip is tracked), o.cams all of them */
const slateCode = s => `${String(s.scene).trim()}-${String(s.shot).trim()}-${String(s.take).trim()}`;
const camsOf = o => [...new Set([o.cam, ...(o.cams||[])].filter(Boolean))].sort(natCmp);
const camLabel = o => camsOf(o).join('+');
function toggleCam(o, v) { const c = camsOf(o), n = c.includes(v) ? c.filter(x => x !== v) : [...c, v].sort(natCmp); if (!n.length) return false; o.cams = n;
  if (!n.includes(o.cam)) { const old = o.cam; o.xclips = o.xclips || {}; o.xcards = o.xcards || {}; if (old && o.clip) o.xclips[old] = o.clip; if (old && o.card) o.xcards[old] = o.card; o.cam = n[0]; o.clip = o.xclips[o.cam] || ''; o.card = o.xcards[o.cam] || ''; delete o.xclips[o.cam]; delete o.xcards[o.cam]; }
  return true; }
/* clip names per camera: o.clip is the main camera's, o.xclips holds B, C… */
const clipFor = (o, c) => c === o.cam ? (o.clip||'') : ((o.xclips||{})[c] || '');
function setClip(o, c, v) { if (c === o.cam) o.clip = v; else (o.xclips = o.xclips || {})[c] = v; }
const clipOkFor = (o, c) => c === o.cam ? !!o.clipOk : !!(o.xok||{})[c];
const camOff = (p, c) => (p.tcOff || {})[c] || 0;
// TC of every rolling camera at one instant, each with its own sync offset
function startTC(p, s, fps) { const now = Date.now(), at = c => tcNow(fps, camOff(p, c) + now - Date.now());
  s.tcStart = at(s.cam); s.xtcStart = Object.fromEntries(camsOf(s).filter(c => c !== s.cam).map(c => [c, at(c)])); }
const tcFor = (t, c) => c === t.cam ? (t.tc || '') : ((t.xtc || {})[c] || '');
/* roll / card per camera: o.card is the main camera's, o.xcards holds B, C… */
const cardFor = (o, c) => c === o.cam ? (o.card || '') : ((o.xcards || {})[c] || '');
const camClips = o => camsOf(o).map(c => [c, clipFor(o, c)]).filter(x => x[1]);
const clipLabel = (o, mark) => { const cc = camClips(o), m = c => mark ? (clipOkFor(o, c) ? ' ✓' : ' (prevista)') : ''; return cc.length > 1 ? cc.map(([c, v]) => c + ' ' + v + m(c)).join(' · ') : cc.length ? cc[0][1] + m(cc[0][0]) : ''; };
// ARRI/RED-style names carry the roll (A001C014): a new roll replaces that part, the clip number stays
const ROLLPART = /^[A-Z]+\d+(?=[A-Z]+\d)/i, rollSwap = (v, r) => r && ROLLPART.test(v) ? v.replace(ROLLPART, r) : v;
// file name in the ARRI/RED form ROLL + C + number: "7" or "C7" with roll A001 → A001C007; Sony-style C0001 without a roll stays as typed
const fileName = (v, roll) => { const m = /^C?(\d+)$/i.exec(v = String(v || '').trim()); return m && (roll || /^\d+$/.test(v)) ? (roll || '') + 'C' + m[1].padStart(3, '0') : v; };
// every rolling camera without a file name gets one in the main camera's form: roll B001, file B001C001
function fillCams(s) { const mp = ROLLPART.exec(s.clip || ''); if (!mp) return;
  const w = (/\d+$/.exec(s.clip) || ['001'])[0].length;
  camsOf(s).forEach(c => { if (clipFor(s, c)) return; const r = cardFor(s, c) || c + '001'; if (c === s.cam) s.card = r; else (s.xcards = s.xcards || {})[c] = r; setClip(s, c, r + 'C' + '1'.padStart(w, '0')); }); }
// standard file name A003C031: camera index (A–Z), reel counter (001–999, +1 with every newly formatted card), C, clip counter on that reel (001–999)
const FN = /^([A-Z])(\d{3})(C)(\d{3})$/i, LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], N999 = Array.from({length: 999}, (_, i) => String(i + 1).padStart(3, '0'));
// names saved in an earlier form (C031 with roll A003, A3C31, A003C0031) → A003C031, so every camera gets the drums; anything else stays as typed
const fnNorm = (v, card) => { v = String(v || '').trim(); if (!v || FN.test(v)) return v; const r = /^([A-Z])(\d{1,3})$/i.exec(card || ''), n = x => String(+x).padStart(3, '0');
  let m = /^C?(\d{1,4})$/i.exec(v); if (m && r && +m[1] >= 1 && +m[1] <= 999) return r[1].toUpperCase() + n(r[2]) + 'C' + n(m[1]);
  m = /^([A-Z])(\d{1,4})C(\d{1,4})$/i.exec(v); if (m && +m[2] >= 1 && +m[2] <= 999 && +m[3] >= 1 && +m[3] <= 999) return m[1].toUpperCase() + n(m[2]) + 'C' + n(m[3]);
  return v; };
const fnParts = (v, c, card) => { const m = FN.exec(v || ''); if (m) return m.slice(1).map(x => x.toUpperCase());
  const r = /^([A-Z])(\d{3})$/i.exec(card || ''); return [r ? r[1].toUpperCase() : (c || 'A'), r ? r[2] : '001', 'C', '001']; };
const decClip = v => String(v||'').replace(/(\d+)(?!.*\d)/, m => String(Math.max(1, Number(m)-1)).padStart(m.length, '0'));
const camChips = (o, act = 'camt') => PRESETS.cam.map(v => `<button type="button" class="chip camc ${camsOf(o).includes(v) ? 'on' : ''}" data-a="${act}" data-v="${v}" aria-pressed="${camsOf(o).includes(v)}">${v}</button>`).join('');
const stepNum = (v, d) => { const n = String(v).match(/^(.*?)(\d+)$/); if (!n) return v; return n[1] + Math.max(1, Number(n[2]) + d); };
const natCmp = (a, b) => String(a).localeCompare(String(b), 'it', {numeric:true, sensitivity:'base'});
const byTime = (a, b) => a.created - b.created;
const isVoid = t => t.kind === 'void';
const rateCounts = ts => (ts = ts.filter(t => !isVoid(t)), {all:ts.length, ok:ts.filter(t=>t.rating==='ok').length, hold:ts.filter(t=>t.rating==='hold').length, ng:ts.filter(t=>t.rating==='ng').length});

/* ---------- header & tabs ---------- */
function renderTop() {
  const p = P(), d = D();
  $('#pTitle').textContent = p.title;
  $('#pSub').textContent = [p.client, `G${d.n} · ${fmtDate(d.date)}`, d.location].filter(Boolean).join(' · ');
  $('#daySel').innerHTML = p.days.map(x => `<option value="${esc(x.id)}" ${x.id===d.id?'selected':''}>G${esc(x.n)} · ${esc(fmtDate(x.date))}</option>`).join('');
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
}
function render() {
  const home = S.view !== 'project' || !S.projects.some(x => x.id === S.cur);
  if (home) S.view = 'home';
  document.body.classList.toggle('homemode', home);
  ['home','ciak','scene','report','progetto'].forEach(t => $('#v-'+t).hidden = home ? t !== 'home' : S.tab !== t);
  if (home) { selMode = false; selIds.clear(); $('#selBar')?.remove(); document.body.classList.remove('ciakmode','rolling','selmode'); clearInterval(tick);
    $('#pTitle').textContent = 'Script Supervisor'; $('#pSub').textContent = `${S.projects.length} ${S.projects.length===1?'progetto':'progetti'} · note di edizione`; vHome(); return; }
  renderTop(); undoBtn();
  if (S.tab !== 'ciak') { selMode = false; selIds.clear(); document.body.classList.remove('selmode'); $('#selBar')?.remove(); }
  document.body.classList.toggle('ciakmode', S.tab === 'ciak');
  ({ciak:vCiak, scene:vScene, report:vReport, progetto:vProgetto})[S.tab]();
}
// first file name typed: switch that row to drums
document.addEventListener('change', e => { const t = e.target, s = P()?.slate; if (!s || !t.matches?.('#v-ciak .rrow input')) return;
  const c = t.dataset.xcard || t.dataset.xclip || s.cam, v = t.value.trim();
  // roll and file name stay in step: a new roll goes into the file name, a typed A002C001 sets the roll
  if (t.matches('.croll')) { const f = clipFor(s, c), nf = f ? rollSwap(f, v) : v ? v + 'C001' : ''; if (nf !== f) { setClip(s, c, nf); save(); vCiak(); } return; }
  const fv = fileName(v, cardFor(s, c)); if (fv !== v) { setClip(s, c, fv); save(); vCiak(); return; }
  const r = (ROLLPART.exec(v) || [''])[0]; if (r && r !== cardFor(s, c)) { if (c === s.cam) s.card = r; else (s.xcards = s.xcards || {})[c] = r; save(); vCiak(); return; }
  if (!rollType && v) vCiak(); });
$('#daySel').addEventListener('change', e => { P().dayId = e.target.value; save(); render(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { S.tab = b.dataset.tab; save(); render(); scrollTo({top:0}); } });

/* ---------- CIAK view ---------- */
let rollType = false; // roll/file rows as text inputs instead of drums
// clip names with the same prefix and digits, from 1 to 999: C012 → C001…C999
const clipRange = v => { const m = /(\d+)(?!.*\d)/.exec(v); if (!m) return [v]; const n = +m[1], at = m.index;
  return Array.from({length: Math.max(n, 999)}, (_, i) => v.slice(0, at) + String(i + 1).padStart(m[1].length, '0') + v.slice(at + m[1].length)); };
let tagsAll = false;
// tags on the slate: the 4 most used in this project, plus any already chosen; "Altri tag" shows all 12
function tagList(p, on) { if (tagsAll) return TAGS;
  const n = t => p.takes.filter(x => x.tags?.includes(t)).length, top = [...TAGS].sort((a, b) => n(b) - n(a)).slice(0, 4);
  return TAGS.filter(t => top.includes(t) || on.includes(t)); }
let tick, rollsOpenV = null; // roll editor open/closed: closes again after every take
function clockMs() { const s = P().slate; return s.recStart ? Date.now() - s.recStart : (s.lastDur||0)*1000; }
function runClock() { clearInterval(tick); tick = setInterval(() => { const c = $('#clock'); if (c) c.textContent = fmtClock(clockMs()); }, 100); }
// new shot: the usual lenses and sizes as one-tap chips, so the setup sheet is needed only for the rest
function quickRow(s) {
  const lenses = [...new Set([s.lens, ...((S.recent || {}).lens || []), ...(S.lenses || [])].filter(Boolean))].slice(0, 6);
  const sizes = [...new Set([s.size, ...((S.recent || {}).size || []), ...SIZES].filter(Boolean))].slice(0, 8);
  const row = (k, l, vs) => vs.length ? `<div class="qrow"><span>${l}</span><div>${vs.map(v => `<button type="button" class="chip ${s[k] === v ? 'on' : ''}" data-a="qset" data-k="${k}" data-v="${esc(v)}">${esc(k === 'lens' ? shortLens(v) : v)}</button>`).join('')}</div></div>` : '';
  return `<div class="quick">${lensSet(s).items.length > 1 ? '' : row('lens', 'Ottica', lenses)}${row('size', 'Tipo', sizes)}</div>`;
}
// the lens set in use = the catalogue series of the current lens, else your own lenses; change it by picking a lens of another set in Camera e setup
function lensSet(s) {
  for (const g of GEAR.lenses) for (const st of g.sets) if (st.items.includes(s.lens)) return {name: (g.brand === 'Generiche' ? '' : g.brand + ' ') + st.name, items: st.items};
  return {name: 'Le tue ottiche', items: S.lenses || []};
}
function lensDrum(s) {
  const set = lensSet(s); if (set.items.length < 2) return '';
  return `<div class="lensrow"><span>Ottica<small>${esc(set.name)}</small></span><div class="cdial ld">${['', ...set.items].map(v => `<div class="di" data-v="${esc(v)}">${esc(v ? shortLens(v) : '—')}</div>`).join('')}</div></div>`;
}
const shortLens = v => String(v).replace(/^(ZEISS|Zeiss|ARRI|Cooke|Canon|Sony|Sigma|Angénieux|Leitz|Atlas|DZOFilm|Laowa|Tokina|Fujinon|Panavision|Samyang|Xeen|Schneider|Hawk|Kowa|Lomo|Viltrox)\s+/, ''); // brand off: the chip stays short
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const slateSetup = s => [s.body && shortBody(s.body), s.lens, s.stop && 'T' + s.stop, s.iso && 'ISO ' + s.iso, s.shutter, s.wb && s.wb + 'K', s.fps && s.fps + 'fps'].filter(Boolean).join(' · ') || 'Modello, ottica, esposizione';
function nextLabel() { const s = P().slate; return `Sc. ${s.scene} · Inq. ${s.shot} · Take ${s.take}`; }

function vCiak() { mkMeta();
  const p = P(), s = p.slate, live = !!s.recStart, d = D();
  const last = p.takes.filter(t => t.dayId === d.id && !isVoid(t)).sort(byTime).pop();
  const tcSt = ltcOut ? 'LTC ●' : Object.keys(p.tcOff||{}).length ? 'sync' : p.tcAuto ? 'ora del giorno' : 'off';
  const rollCams = camsOf(s).length ? [s.cam, ...camsOf(s).filter(c => c !== s.cam)] : [''], rollsOpen = !live && !(s.lastDur > 0) && (rollsOpenV ?? (!s.clip && !p.noClip));
  const judge = !live && s.lastDur > 0;
  document.body.classList.toggle('rolling', live);
  const el = $('#v-ciak');
  el.innerHTML = `
  <div class="ccol">
  <section class="slate ${live?'rolling':''} ${judge?'judge':''}" id="slate">
    <div class="clap"></div>
    <div class="sgrid">
      <div class="cell"><label for="sScene">Scena</label><input class="big" id="sScene" value="${esc(s.scene)}" inputmode="text" autocomplete="off">
        <div class="stp"><button type="button" data-a="sc-" aria-label="Scena precedente">−</button><button type="button" data-a="sc+" aria-label="Scena successiva">+</button></div></div>
      <div class="cell"><label for="sShot">Inquadratura</label><input class="big" id="sShot" value="${esc(s.shot)}" autocomplete="off" autocapitalize="characters">
        ${p.shotStyle === 'scn' ? `<div class="stp2"><span>N°</span><button type="button" data-a="sn-" aria-label="Numero inquadratura precedente">−</button><button type="button" data-a="sn+" aria-label="Numero inquadratura successivo">+</button></div>
        <div class="stp2"><span>Lett.</span><button type="button" data-a="sh-" aria-label="Lettera precedente">−</button><button type="button" data-a="sh+" aria-label="Lettera successiva">+</button></div>` : `<div class="stp"><button type="button" data-a="sh-" aria-label="Inquadratura precedente">−</button><button type="button" data-a="sh+" aria-label="Inquadratura successiva">+</button></div>`}</div>
      <div class="cell"><label for="sTake">Take</label><input class="big" id="sTake" value="${esc(s.take)}" inputmode="numeric" autocomplete="off">
        <div class="stp"><button type="button" data-a="tk-" aria-label="Take precedente">−</button><button type="button" data-a="tk+" aria-label="Take successivo">+</button></div></div>
    </div>
    <div class="strip">
      <button type="button" class="sbtn ${tcSt === 'off' ? '' : 'on'}" data-a="tcsync"><small>TC</small><b>${tcSt}</b></button>
      <button type="button" class="sbtn grow" data-a="setup"><small>Camera e setup</small><b id="setupSum">${esc(slateSetup(s))}</b></button>
    </div>
    ${live || judge ? '' : lensDrum(s)}
    ${String(s.take) === '1' && !live && !judge ? quickRow(s) : ''}
    <button type="button" class="rolls ${rollsOpen ? 'open' : ''}" data-a="rolls" aria-expanded="${rollsOpen}"><span class="rlab">Roll e file<b>${rollsOpen ? 'Chiudi' : 'Modifica'}</b></span>
      ${rollCams.map(c => { const main = c === s.cam || !c, cd = main ? s.card : cardFor(s, c), v = main ? s.clip : clipFor(s, c);
        return `<span class="rl ${v ? '' : 'need'}"><i>${esc(c || '·')}</i><span>${esc(cd || '—')}</span><b>${esc(v || 'nome file?')}</b></span>`; }).join('')}</button>
    <div class="cpanel" ${rollsOpen ? '' : 'hidden'}>
      <div class="camrow2"><span>Girano</span>${camChips(s)}</div>
    <div class="clips"><div class="chead"><span>Cam</span><span>Roll</span><span>Nome file</span></div>${(camsOf(s).length ? [s.cam, ...camsOf(s).filter(c => c !== s.cam)] : ['']).map(c => { const main = c === s.cam || !c; let v = main ? s.clip : clipFor(s, c); const id = main ? 'sClip' : 'xc' + esc(c), cd = main ? s.card : cardFor(s, c);
      const inputs = `<input class="croll" ${main ? 'id="sCard"' : `data-xcard="${esc(c)}"`} value="${esc(cd)}" placeholder="${esc((c || 'A') + '001')}" autocapitalize="characters" autocomplete="off" aria-label="Roll cam ${esc(c || 'A')}"><input class="cfile" id="${id}" ${main ? '' : `data-xclip="${esc(c)}"`} value="${esc(v)}" placeholder="${esc((cd || (c || 'A') + '001') + 'C001')}" autocapitalize="characters" autocomplete="off" aria-label="Nome file cam ${esc(c || 'A')}">`;
      const drum = (kind, cur, list) => `<div class="cdial rd" data-kind="${kind}" data-c="${esc(c)}">${list.map(x => `<div class="di" data-v="${esc(x)}">${esc(x)}</div>`).join('')}</div>`;
      const nv = fnNorm(v, cd); if (nv !== v) { setClip(s, c || s.cam, nv); v = nv; save(); }
      const std = !v || FN.test(v), typing = rollType || !std, fp = fnParts(v, c, cd);
      const fdrum = (i, list) => `<div class="cdial rd" data-kind="fn" data-i="${i}" data-c="${esc(c)}">${list.map(x => `<div class="di" data-v="${x}">${x}</div>`).join('')}</div>`;
      return `<div class="rrow ${typing ? '' : 'fn'} ${v ? '' : 'need'}"><i class="cb">${esc(c || '·')}</i>${typing ? inputs
        : fdrum(0, LETTERS) + fdrum(1, N999) + '<span class="fnc" aria-hidden="true">C</span>' + fdrum(3, N999)}<button type="button" class="cmore" data-a="rolltype" aria-label="${typing ? 'Usa i rulli' : 'Scrivi a mano'}">${typing ? '↕' : '✎'}</button></div>`; }).join('')}</div>
    <div class="cardnew"><span>Card piena?</span>${(camsOf(s).length ? [s.cam, ...camsOf(s).filter(c => c !== s.cam)] : ['']).map(c => `<button type="button" class="chip" data-a="card+" ${c ? `data-c="${esc(c)}"` : ''}>Nuova card${c ? ' ' + esc(c) : ''}</button>`).join('')}</div>
    ${s.clip || p.noClip ? '' : '<div class="cliphint"><p>Scrivi il nome della prossima clip (es. A001C001 o C001): poi avanza da sola a ogni take.</p><button type="button" data-a="noclip">Non uso i nomi file</button></div>'}
    </div>
    <div class="notebox">
      <div class="nbh">Nota per il take ${esc(s.take)}</div>
      ${dwrap(`<textarea class="snotes" id="sNotes" rows="1" placeholder="Recitazione, tecnica, raccordo…">${esc(s.notes)}</textarea>`, 'onslate')}
      <div class="tagrow">${tagList(p, s.tags).map(t => `<button type="button" class="chip ${s.tags.includes(t)?'on':''}" data-a="stag" data-t="${esc(t)}">${esc(t)}</button>`).join('')}<button type="button" class="chip more" data-a="tagsall" aria-expanded="${tagsAll}">${tagsAll ? 'Meno' : 'Altri tag'}</button></div>
      <div class="slmemo">${memoUI(s.audio)}</div>
    </div>
    <div class="qact">
      <button type="button" data-a="newshot"><svg viewBox="0 0 24 24"><path d="M4 7h11v10H4z"/><path d="m15 10 5-3v10l-5-3"/></svg>Nuova inq.</button>
      <button type="button" data-a="void"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M6.5 17.5 17.5 6.5"/></svg>Clip a vuoto</button>
      <button type="button" data-a="dslate"><svg viewBox="0 0 24 24"><path d="M3 9h18v11H3z"/><path d="M3 9 4.5 4l16 2.5L21 9"/></svg>Ciak digitale</button>
    </div>
  </section>
  <div class="dock ${live?'live':''} ${judge?'judge':''}" role="region" aria-label="Comandi ciak">
    ${live && mkTypes(p).length > 1 ? `<div class="ptpick">${mkTypes(p).map(k => `<button type="button" class="ptchip" data-a="pt" data-k="${esc(k.id)}" style="--c:${MKCOL[k.color] || MKCOL.Blue}">${esc(k.name)}<small>${(s.pts || []).filter(x => mkOf(p, x) === k).length || ''}</small></button>`).join('')}</div>` : ''}
    <div class="drow">
      <div class="dclock"><span class="rec" aria-hidden="true"></span><b id="clock">${fmtClock(clockMs())}</b><small>${live?'IN REGISTRAZIONE':judge?'Valuta il take ↓':'Sc. '+esc(s.scene)+' · '+esc(s.shot)+' · T'+esc(s.take)}</small></div>
      ${live || judge ? '' : `<div class="dquick"><button type="button" data-a="sc+"><small>Nuova</small><b>+ Scena</b></button><button type="button" data-a="sh+"><small>Nuova</small><b>+ Inq.</b></button></div>`}
      ${judge ? '' : (live ? (mkTypes(p).length > 1 ? '' : `<button type="button" class="ptbtn" data-a="pt" style="--c:${MKCOL[mkTypes(p)[0].color]}">${esc(mkTypes(p)[0].name)}<small>${(s.pts || []).length || ''}</small></button>`) : `<button type="button" class="ptbtn off" data-a="pt" aria-disabled="true" aria-label="Marker"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4h11l-2.5 4L17 12H6"/></svg></button>`)}
      <button type="button" class="recbtn ${live?'live':''}" data-a="rec"><i></i>${live?'Stop':'Motore'}</button>
    </div>
    <div class="rate3">
      <button type="button" class="rbtn ok" data-a="save" data-r="ok">BUONA<small>${esc(slateCode(s))}</small></button>
      <button type="button" class="rbtn hold" data-a="save" data-r="hold">RISERVA<small>${esc(slateCode(s))}</small></button>
      <button type="button" class="rbtn ng" data-a="save" data-r="ng">SCARTO<small>${esc(slateCode(s))}</small></button>
    </div>
  </div>
  </div>
  <section class="sec" id="listSec"></section>`;
  renderList();
  const ld = document.querySelector('#v-ciak .ld'); if (ld) dial(ld, s.lens || '', (v, old) => { s.lens = v; pushRecent('lens', v); save(); $('#setupSum').textContent = slateSetup(s);
    toast(`Ottica → ${v ? shortLens(v) : 'nessuna'}`, 'Annulla', () => { s.lens = old; save(); vCiak(); }); }, 'Ottica');
  // roll / file drums: save at once, no redraw (keeps the drum under the finger)
  document.querySelectorAll('#v-ciak .rd[data-kind="fn"]').forEach(el => { const c = el.dataset.c || s.cam, i = +el.dataset.i;
    // one block changes, the others stay; the roll (card) is always the first two blocks
    const set = name => { setClip(s, c, name); const r = name.slice(0, 4); if (c === s.cam) s.card = r; else (s.xcards = s.xcards || {})[c] = r; save();
      el.closest('.rrow')?.classList.remove('need'); };
    const what = ['Camera', 'Reel', '', 'Clip'][i] + ' cam ' + (c || 'A');
    dial(el, fnParts(clipFor(s, c), c, cardFor(s, c))[i], v => { const before = clipFor(s, c), p = fnParts(before, c, cardFor(s, c)); p[i] = v; const name = p.join(''); set(name);
      toast(`${what} → ${name}`, 'Annulla', () => { setClip(s, c, before); if (before) { const r = before.slice(0, 4); if (c === s.cam) s.card = r; else s.xcards[c] = r; } save(); vCiak(); }); }, what); });
  document.querySelectorAll('#v-ciak .rd:not([data-kind="fn"])').forEach(el => { const c = el.dataset.c || s.cam;
    const set = v => { if (el.dataset.kind === 'clip') setClip(s, c, v); else { if (c === s.cam) s.card = v; else (s.xcards = s.xcards || {})[c] = v;
      const f = clipFor(s, c), nf = rollSwap(f, v); if (nf !== f) { setClip(s, c, nf); save(); return vCiak(); } } save(); };
    const what = (el.dataset.kind === 'clip' ? 'Nome file' : 'Roll') + ' cam ' + (c || 'A');
    dial(el, el.dataset.kind === 'card' ? cardFor(s, c) : clipFor(s, c), (v, old) => { set(v); toast(`${what} → ${v}`, 'Annulla', () => { set(old); vCiak(); }); }, what); });
  if (live) runClock(); else clearInterval(tick);
}

function renderList() {
  const p = P(), d = D(), q = (S.q||'').toLowerCase().trim();
  const all = p.takes.filter(t => t.dayId === d.id);
  const c = rateCounts(all);
  let ts = all.filter(t => S.filter === 'all' || t.rating === S.filter);
  if (q) ts = ts.filter(t => [t.scene, t.shot, 'sc'+t.scene, t.notes, t.card, clipLabel(t), t.lens, (t.tags||[]).join(' ')].join(' ').toLowerCase().includes(q));
  const groups = new Map();
  ts.forEach(t => { const k = t.scene + '\u0000' + t.shot; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); });
  const gl = [...groups.values()].sort((a,b) => Math.max(...b.map(t=>t.created)) - Math.max(...a.map(t=>t.created)));
  const seg = [['all','Tutti',''],['ok','Buone','var(--ok)'],['hold','Riserve','var(--hold)'],['ng','Scarti','var(--ng)']];
  document.body.classList.toggle('selmode', selMode);
  $('#selBar')?.remove();
  if (selMode) { const bar = document.createElement('div'); bar.id = 'selBar'; bar.className = 'selbar';
    bar.innerHTML = `<b>${selIds.size} selezionat${selIds.size === 1 ? 'o' : 'i'}</b><button type="button" data-a="selall">Tutti</button><button type="button" data-a="selfrom" ${selIds.size ? '' : 'disabled'}>Da qui in poi</button><button type="button" class="pri" data-a="batch" ${selIds.size ? '' : 'disabled'}>Modifica…</button>`;
    document.body.appendChild(bar); }
  $('#listSec').innerHTML = `
    <div class="lhead"><h2>Ciak di oggi</h2><span class="n">${c.all} ciak · ${fmtLong(sumDur(all))} girati</span>${all.length ? `<button type="button" class="btn sm ${selMode?'pri':''}" data-a="selmode">${selMode ? 'Fine' : 'Seleziona'}</button>` : ''}</div>
    ${backupDue(P()) && !selMode ? `<button type="button" class="undobar bkbar" data-a="backup">⤓ ${backupDue(P())} take ${backupDue(P()) === 1 ? 'non ancora salvato' : 'non ancora salvati'} in un file · Fai il backup</button>` : ''}
    ${P().undo && Date.now() - P().undo.at < 864e5 && !selMode ? `<button type="button" class="undobar" data-a="undobatch">↶ Annulla l’ultima modifica di ${P().undo.takes.length} take</button>` : ''}
    ${selMode ? `<p class="note" style="margin:0 0 8px">Tocca i take da modificare insieme: ottica o altri dati camera, scena e inquadratura, nomi clip o numeri di take.</p>` : ''}
    <div class="seg" role="tablist">${seg.map(([k,l,col]) => `<button type="button" class="${S.filter===k?'on':''}" data-a="filter" data-f="${k}">${col?`<i class="d" style="background:${col}"></i>`:''}${l} ${c[k]}</button>`).join('')}</div>
    <input class="search" id="q" type="search" placeholder="Cerca scena, nota, card, tag…" value="${esc(S.q||'')}">
    <div id="groups">${gl.length ? gl.map(g => {
      const gc = rateCounts(g);
      const gon = selMode && g.every(t => selIds.has(t.id));
      return `<div class="grp"><div class="ghd">${selMode ? `<button type="button" class="gsel ${gon ? 'on' : ''}" data-a="selgrp" data-ids="${esc(g.map(t => t.id).join(' '))}" aria-pressed="${gon}"><span class="tck ${gon ? 'on' : ''}">✓</span><h3>Sc. ${esc(g[0].scene)} <span>· Inq. ${esc(g[0].shot)}</span></h3></button><button type="button" class="btn sm" data-a="selscene" data-scene="${esc(g[0].scene)}">Tutta la scena ${esc(g[0].scene)}</button>` : `<h3>Sc. ${esc(g[0].scene)} <span>· Inq. ${esc(g[0].shot)}</span></h3><span class="c">${gc.all} take · ${pl(gc.ok, 'buona', 'buone')}</span>`}</div>
      ${g.sort((a,b)=>b.created-a.created).map(takeRow).join('')}</div>`;
    }).join('') : `<div class="empty"><b>${all.length ? 'Nessun ciak con questo filtro' : 'Ancora nessun ciak'}</b>${all.length ? 'Cambia filtro o ricerca.' : 'Premi Motore all’azione, poi Buona, Riserva o Scarto: il ciak si salva e la lavagna passa al take successivo.'}</div>`}</div>`;
}
let selMode = false, selIds = new Set();
function takeRow(t) {
  const act = selMode ? 'tsel' : 'edit', on = selMode && selIds.has(t.id), ck = selMode ? `<button type="button" class="tck ${on ? 'on' : ''}" data-a="tsel" data-id="${esc(t.id)}" aria-label="Seleziona ${esc(slateCode(t))}" aria-pressed="${on}">✓</button>` : '';
  if (isVoid(t)) return `<article class="take vrow ${on ? 'picked' : ''}">${ck}<button type="button" class="tmain" data-a="${act}" data-id="${esc(t.id)}" ${selMode ? `aria-pressed="${on}"` : ''}>
      <span class="tn">∅</span><span class="tmeta"><b>Clip a vuoto</b> · ${esc([t.time, t.cam && 'Cam '+camLabel(t), clipLabel(t, true)].filter(Boolean).join(' · '))}</span>
      ${t.notes?`<span class="tnote">${esc(t.notes)}</span>`:''}</button></article>`;
  const meta = [t.rating ? '' : 'Da valutare', t.time, fmtDur(t.dur), t.cam && 'Cam '+camLabel(t), t.size, t.lens].filter(Boolean).join(' · '), clips = clipLabel(t) || t.card;
  return `<article class="take ${t.rating?'r-'+t.rating:''} ${on ? 'picked' : ''}">
    ${selMode ? ck : `<button type="button" class="fav ${t.fav?'on':''}" data-a="fav" data-id="${esc(t.id)}" aria-label="Scelta regia" aria-pressed="${t.fav}">★</button>`}
    <button type="button" class="tmain" data-a="${act}" data-id="${esc(t.id)}" ${selMode ? `aria-pressed="${on}"` : ''}>
      <span class="tn code">${esc(slateCode(t))}</span>
      <span class="tmeta">${esc(meta)}${t.photos?.length?` · ${t.photos.length} foto`:''}${t.audio?.length?` · ${t.audio.length} audio`:''}${t.pts?.length?` · ${t.pts.length} marker`:''}</span>
      ${clips ? `<span class="tclip">${esc(clips)}</span>` : ''}
      ${t.notes?`<span class="tnote">${esc(t.notes)}</span>`:''}
      ${t.tags?.length?`<span class="ttags">${t.tags.map(x=>`<span>${esc(x)}</span>`).join('')}</span>`:''}
    </button>
    ${selMode ? '' : `<div class="rpick">${Object.keys(R).map(k => `<button type="button" class="${k} ${t.rating===k?'on':''}" data-a="rate" data-id="${esc(t.id)}" data-r="${k}" aria-label="${R[k].l}">${R[k].s}</button>`).join('')}</div>`}
  </article>`;
}

// next take for a scene/shot: 1 when new, otherwise after the highest one already shot (any day)
const nextTake = (p, sc, sh) => 1 + Math.max(0, ...p.takes.filter(t => !isVoid(t) && String(t.scene).trim() === String(sc).trim() && String(t.shot).trim().toUpperCase() === String(sh).trim().toUpperCase()).map(t => parseInt(t.take) || 0));
function syncSlateInputs() { const s = P().slate, l = $('#nextLbl'); if (l) l.textContent = 'In lavagna: ' + nextLabel();
  const sm = document.querySelector('.dclock small'); if (sm && !s.recStart && !s.lastDur) sm.textContent = `Sc. ${s.scene} · ${s.shot} · T${s.take}`;
  document.querySelectorAll('.rbtn small').forEach(x => x.textContent = slateCode(s)); }
document.addEventListener('input', e => {
  const p0 = P(); if (!p0) return; const t = e.target, s = p0.slate;
  const map = {sScene:'scene', sShot:'shot', sTake:'take', sCam:'cam', sCard:'card', sClip:'clip', sLens:'lens', sNotes:'notes'};
  if (map[t.id]) { s[map[t.id]] = map[t.id] === 'take' ? (parseInt(t.value) || t.value) : t.value;
    if (t.id === 'sScene' || t.id === 'sShot') { s.take = nextTake(P(), s.scene, s.shot); const k = $('#sTake'); if (k) k.value = s.take; }
    save(); syncSlateInputs(); return; }
  if (t.id === 'q') { S.q = t.value; save(); const pos = t.selectionStart; renderList(); const n = $('#q'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} return; }
  if (t.dataset.sk) { s[t.dataset.sk] = t.value.trim(); save(); return; }
  if (t.dataset.xclip) { setClip(s, t.dataset.xclip, t.value.trim()); save(); return; }
  if (t.dataset.xcard) { (s.xcards = s.xcards || {})[t.dataset.xcard] = t.value.trim(); save(); return; }
  if (t.dataset.mk === 'name') { const p = P(); p.mk = mkTypes(p); const k = p.mk.find(x => x.id === t.dataset.id); if (k) { k.name = t.value.trim() || 'Marker'; save(); } return; }
  if (t.dataset.pf) { P()[t.dataset.pf] = t.value; save(); if (t.dataset.pf === 'title' || t.dataset.pf === 'client') renderTop(); return; }
  if (t.dataset.df) { const d = dayOf(P(), t.dataset.day); if (d) { d[t.dataset.df] = t.value; save(); if (t.dataset.df === 'date' || t.dataset.df === 'location') renderTop(); } }
});

// clip names of the other rolling cameras, as saved on a take
const xcardsNow = s => Object.fromEntries(camsOf(s).filter(c => c !== s.cam).map(c => [c, cardFor(s, c)]).filter(x => x[1]));
const xclipsNow = s => Object.fromEntries(camsOf(s).filter(c => c !== s.cam).map(c => [c, clipFor(s, c)]).filter(x => x[1]));
function advanceClips(s) { camsOf(s).forEach(c => { const v = clipFor(s, c); if (v) setClip(s, c, incClip(v)); }); }
function setSlate(k, v) { P().slate[k] = v; save(); vCiak(); }
// keyboard (iPad / computer) on the Ciak view: Space = Motore/Stop, B · R · S (or 1 · 2 · 3) = Buona · Riserva · Scarto
document.addEventListener('keydown', e => {
  if (dlg.open || e.metaKey || e.ctrlKey || e.altKey || e.repeat || S.view !== 'project' || S.tab !== 'ciak' || selMode) return;
  if (e.target.closest?.('input,textarea,select,[contenteditable],[role=spinbutton]')) return;
  const r = {b:'ok', 1:'ok', r:'hold', 2:'hold', s:'ng', 3:'ng'}[e.key.toLowerCase()];
  if (e.key === ' ') { e.preventDefault(); document.querySelector('#v-ciak [data-a=rec]')?.click(); }
  else if (r) { e.preventDefault(); saveTake(r); }
});
/* lock-screen marker: a silent audio loop makes iOS/Android show media controls; the three buttons rate the take */
let lockMk = null;
const MK_ACTS = ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward'];
function silentWav(sec = 2, rate = 8000) {
  const n = sec * rate, b = new DataView(new ArrayBuffer(44 + n)), w = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, rate, true); b.setUint32(28, rate, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b], {type: 'audio/wav'}));
}
function mkMeta() {
  if (!lockMk || !S.cur) return; const s = P().slate;
  navigator.mediaSession.metadata = new MediaMetadata({title: `Sc. ${s.scene} · ${s.shot} · T${s.take}`, artist: '⏮ Scarto   ⏯ Buona   ⏭ Riserva', album: P().title,
    artwork: [{src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png'}]});
  navigator.mediaSession.playbackState = 'playing';
}
async function setLockMk(on) {
  if (!('mediaSession' in navigator)) { toast('Questo browser non mostra i comandi sullo schermo bloccato'); return; }
  if (!on) { lockMk?.pause(); lockMk = null; MK_ACTS.forEach(a => { try { navigator.mediaSession.setActionHandler(a, null); } catch (e) {} }); navigator.mediaSession.metadata = null; return; }
  lockMk = new Audio(silentWav()); lockMk.loop = true;
  try { await lockMk.play(); } catch (e) { lockMk = null; toast('Non riesco ad attivare l’audio: riprova'); return; }
  const rate = r => () => { if (S.view !== 'project' || !S.cur) return; saveTake(r); lockMk.play().catch(() => {}); mkMeta(); };
  const h = {play: rate('ok'), pause: rate('ok'), previoustrack: rate('ng'), nexttrack: rate('hold'), seekbackward: null, seekforward: null};
  MK_ACTS.forEach(a => { try { navigator.mediaSession.setActionHandler(a, h[a]); } catch (e) {} });
  mkMeta(); toast('Marker attivo: blocca il telefono e usa ⏮ ⏯ ⏭');
}
function saveTake(rating) {
  const p = P(), s = p.slate, d = D();
  let dur = s.recStart ? (Date.now() - s.recStart)/1000 : (s.lastDur || null);
  const start = s.recStart ? new Date(s.recStart) : new Date();
  const take = String(s.take).trim() || '1';
  const dup = p.takes.some(t => !isVoid(t) && t.dayId === d.id && String(t.scene) === String(s.scene) && String(t.shot) === String(s.shot) && String(t.take) === take);
  if (!s.tcStart && p.tcAuto) startTC(p, s, s.fps || p.fps);
  const t = {id:uid(), dayId:d.id, scene:String(s.scene).trim(), shot:String(s.shot).trim(), take, cam:s.cam, cams:camsOf(s), card:s.card, body:s.body||'', clip:s.clip||'', xclips:xclipsNow(s), xcards:xcardsNow(s), clipOk:false, tc:s.tcStart||'', xtc:{...(s.xtcStart||{})}, lens:s.lens,
    ...Object.fromEntries(SETUP_KEYS.map(k => [k, s[k] || ''])), fps:s.fps||p.fps,
    startAt: s.recStart || Date.now(), dur: dur ? Math.round(dur*10)/10 : null, rating, fav:false, tags:[...s.tags], notes:s.notes.trim(), pts:[...(s.pts||[])], photos:[], audio:[...(s.audio||[])], time:hhmm(start), created:Date.now()};
  p.takes.push(t);
  if (!d.first) d.first = t.time;
  const prevClips = [s.clip, {...(s.xclips||{})}]; s.take = (parseInt(take) || 0) + 1; s.recStart = null; s.lastDur = 0; s.tcStart = ''; s.xtcStart = {}; s.notes = ''; s.tags = []; s.audio = []; s.pts = []; advanceClips(s);
  rollsOpenV = null; save(); buzz(rating === 'ok' ? 30 : [20,40,20]);
  vCiak();
  if (!rating) { toast(`Sc.${t.scene}/${t.shot}/T${t.take} salvato da valutare: lo trovi nella lista`); return; }
  toast(`${dup?'Attenzione, take doppio · ':''}Sc.${t.scene}/${t.shot}/T${t.take} · ${R[rating].l}`, 'Annulla', () => {
    p.takes = p.takes.filter(x => x.id !== t.id); s.take = t.take; s.notes = t.notes; s.tags = t.tags; s.audio = t.audio; s.pts = t.pts; [s.clip, s.xclips] = prevClips; save(); vCiak();
  });
}

/* ---------- take editor ---------- */
async function editTake(id) {
  const p = P(), t = p.takes.find(x => x.id === id); if (!t) return;
  const w = JSON.parse(JSON.stringify(t));
  let applyAll = false;
  const siblings = () => p.takes.filter(x => x !== t && !isVoid(x) && x.dayId === w.dayId && String(x.scene) === String(w.scene) && String(x.shot) === String(w.shot));
  const f = (k, l, attrs = '') => `<label class="fld"><span>${l}</span><input name="${k}" value="${esc(k==='dur'?fmtDur(w.dur):(w[k]??''))}" ${attrs}></label>`;
  const draw = async () => {
    openDlg(`
      <div class="dhead"><div class="dh"><h2>${isVoid(w) ? 'Clip a vuoto · ' + esc(w.clip||'') : `Sc. ${esc(w.scene)} · ${esc(w.shot)} · T${esc(w.take)}`}</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <div class="rseg4">${Object.keys(R).map(k=>`<button type="button" class="${k} ${w.rating===k?'on':''}" data-a="r" data-r="${k}">${R[k].l}</button>`).join('')}<button type="button" class="fv ${w.fav?'on':''}" data-a="fv" aria-pressed="${w.fav}" aria-label="Scelta della regia">★</button></div></div>
      <label class="fld" style="margin-top:4px"><span>Note</span>${dwrap(`<textarea name="notes" placeholder="Cosa è successo in questo take">${esc(w.notes)}</textarea>`)}</label>
      ${w.pts?.length ? `<p class="fld" style="margin:16px 0 6px"><span>Marker durante il take</span></p><div class="ptlist">${w.pts.map((x, i) => `<div class="ptrow" style="--c:${MKCOL[mkOf(P(), x).color] || MKCOL.Blue}"><b>${esc(ptTC(w, x.o) || '+' + fmtClock(x.o * 1000))}</b>${mkTypes(P()).length > 1 ? `<select name="ptk_${i}" aria-label="Tipo di marker">${mkTypes(P()).map(k => `<option value="${esc(k.id)}"${k === mkOf(P(), x) ? ' selected' : ''}>${esc(k.name)}</option>`).join('')}</select>` : ''}<input name="pt_${i}" value="${esc(x.n)}" placeholder="Cosa succede qui" aria-label="Nota del marker" autocomplete="off"><button type="button" class="x" data-a="ptdel" data-i="${i}" aria-label="Elimina marker">✕</button></div>`).join('')}</div>` : ''}
      <div class="dtags" style="margin-top:10px">${TAGS.map(x=>`<button type="button" class="chip ${w.tags.includes(x)?'on':''}" data-a="tg" data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <p class="fld" style="margin:16px 0 6px"><span>Foto di continuity</span></p>
      <div class="photos" id="phs">${w.photos.map(pid=>`<div class="ph" data-pid="${esc(pid)}"><img alt="" data-a="view" data-pid="${esc(pid)}"><button type="button" data-a="phdel" data-pid="${esc(pid)}" aria-label="Rimuovi foto">✕</button></div>`).join('')}
        <label class="addph"><b>+</b>Scatta<input type="file" accept="image/*" capture="environment" hidden id="phIn"></label><label class="addph"><b>▦</b>Album<input type="file" accept="image/*" multiple hidden id="phAl"></label></div>
      <p class="fld" style="margin:16px 0 6px"><span>Note vocali</span></p>${memoUI(w.audio)}
      ${isVoid(w) ? '' : `<button type="button" class="camsum2" data-a="cam"><span>Camera e setup ›</span><b>${esc(camSummary(w) || 'Tocca per inserire camera, ottica, esposizione')}</b></button>`}
      <details class="more"><summary>Ciak, clip e timecode<small>${esc([clipLabel(w)||w.card, w.tc, fmtDur(w.dur), w.time].filter(Boolean).join(' · '))}</small></summary>
        <div class="grid3">${f('scene','Scena')}${f('shot','Inquadratura')}${f('take','Take','inputmode="numeric"')}</div>
        <div class="grid3" style="margin-top:10px">${f('clip', camsOf(w).length > 1 ? 'Clip cam ' + esc(w.cam) : 'Clip')}${f('tc','Timecode','placeholder="01:02:03:04" inputmode="numeric"')}${f('dur','Durata','placeholder="0:45" inputmode="numeric"')}</div>
        ${camsOf(w).length > 1 ? `<div class="grid3" style="margin-top:10px">${camsOf(w).filter(c => c !== w.cam).map(c => `<label class="fld"><span>Roll cam ${esc(c)}</span><input name="xcard_${esc(c)}" value="${esc(cardFor(w, c))}" autocapitalize="characters"></label><label class="fld"><span>Clip cam ${esc(c)}</span><input name="xclip_${esc(c)}" value="${esc(clipFor(w, c))}" autocapitalize="characters"></label><label class="fld"><span>TC cam ${esc(c)}</span><input name="xtc_${esc(c)}" value="${esc(tcFor(w, c))}"></label>`).join('')}</div>` : ''}
        <div class="grid2" style="margin-top:10px">${f('time','Ora','type="time"')}<label class="fld"><span>Giornata</span><select name="dayId">${p.days.map(d=>`<option value="${esc(d.id)}" ${d.id===w.dayId?'selected':''}>G${esc(d.n)} · ${esc(fmtDate(d.date))}</option>`).join('')}</select></label></div>
      </details>
      <div class="dact"><button type="button" class="linkdel" data-a="del">Elimina ciak…</button><button type="button" class="btn pri" data-a="ok">Salva</button></div>`, onClick);
    for (const el of dform.querySelectorAll('.ph')) { const src = await idb.get(el.dataset.pid).catch(()=>null); if (src) el.querySelector('img').src = src; }
    $('#phIn').onchange = $('#phAl').onchange = async e => { const n = await addFiles(e.target.files, pid => w.photos.push(pid), collect); if (n) draw(); };
  };
  const collect = () => { const fd = new FormData(dform); for (const k of ['scene','shot','take','cam','card','clip','tc','lens','time','notes','dayId',...SETUP_KEYS]) if (fd.has(k)) w[k] = String(fd.get(k)).trim(); if (fd.has('dur')) w.dur = parseDur(fd.get('dur'));
    for (const [k, v] of fd) if (k.startsWith('xclip_')) { const c = k.slice(6), nv = String(v).trim(); if (nv !== clipFor(t, c) && w.xok) delete w.xok[c]; setClip(w, c, nv); }
      else if (k.startsWith('xcard_')) (w.xcards = w.xcards || {})[k.slice(6)] = String(v).trim();
      else if (k.startsWith('xtc_')) (w.xtc = w.xtc || {})[k.slice(4)] = String(v).trim();
      else if (k.startsWith('pt_') && w.pts?.[+k.slice(3)]) w.pts[+k.slice(3)].n = String(v).trim();
      else if (k.startsWith('ptk_') && w.pts?.[+k.slice(4)]) w.pts[+k.slice(4)].k = String(v); };
  const onClick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'close') { softClose(); return; }
    if (a === 'cam') { collect(); const sib = siblings();
      camSheet(w, {back: draw, title: `Camera · Sc.${w.scene}/${w.shot}/T${w.take}`, shotCount: sib.length, all: () => applyAll, setAll: v => applyAll = v}); }
    if (a === 'r') { collect(); w.rating = w.rating === b.dataset.r ? null : b.dataset.r; dform.querySelectorAll('.rseg4 [data-r]').forEach(x => x.classList.toggle('on', x.dataset.r === w.rating)); }
    if (a === 'fv') { w.fav = !w.fav; b.classList.toggle('on', w.fav); b.setAttribute('aria-pressed', w.fav); if (w.fav && !w.rating) { w.rating = 'ok'; dform.querySelectorAll('.rseg4 [data-r]').forEach(x => x.classList.toggle('on', x.dataset.r === 'ok')); } }
    if (a === 'view') { collect(); viewPhoto(b.dataset.pid, {scene:w.scene, pending: () => w.photos.map(id => ({id, scene:String(w.scene), label:`Sc. ${w.scene} / ${w.shot} / T${w.take}`})), add: pid => { collect(); w.photos.push(pid); draw(); }}); }
    if (a === 'mrec') { collect(); memoToggle(b, m => { if (m) { w.audio.push(m); } draw(); }); }
    if (a === 'mplay') memoPlay(b, b.dataset.mid);
    if (a === 'mdel') { collect(); w.audio = w.audio.filter(x => x.id !== b.dataset.mid); draw(); }
    if (a === 'tg') { const x = b.dataset.t; w.tags = w.tags.includes(x) ? w.tags.filter(y=>y!==x) : [...w.tags, x]; b.classList.toggle('on'); }
    if (a === 'phdel') { collect(); w.photos = w.photos.filter(x => x !== b.dataset.pid); draw(); }
    if (a === 'ptdel') { collect(); w.pts.splice(+b.dataset.i, 1); draw(); }
    if (a === 'ok') { collect(); if (w.clip !== t.clip) w.clipOk = false; const gone = [...t.photos.filter(x => !w.photos.includes(x)), ...(t.audio||[]).map(m=>m.id).filter(x => !w.audio.some(m => m.id === x))];
      const sib = applyAll ? siblings() : [], before = [t, ...sib].map(x => [x, JSON.parse(JSON.stringify(x))]); let undone = false;
      Object.assign(t, w, {updated:Date.now()}); sib.forEach(x => { SHOT_KEYS.forEach(k => x[k] = w[k]); x.updated = Date.now(); });
      setTimeout(() => undone || gone.forEach(x => idb.del(x).catch(()=>{})), 7000); // removed photos stay until the undo is gone
      save(); closeDlg(); render(); toast(sib.length ? `Ciak aggiornato + ${sib.length} take della stessa inquadratura` : 'Ciak aggiornato', 'Annulla', () => {
        undone = true; before.forEach(([x, b]) => { for (const k in x) delete x[k]; Object.assign(x, b); }); save(); render(); toast('Modifica annullata'); }); }
    if (a === 'del') {
      closeDlg();
      const r = await holdConfirm({title:`Eliminare Sc.${t.scene} / ${t.shot} / T${t.take}?`, msg:'Il ciak non viene cancellato: va nel Cestino (scheda Progetto), da dove puoi ripristinarlo.', reason:true});
      if (!r) { editTake(id); return; }
      trashTake(p, t, r.reason);
    }
  };
  draw(); collect(); const base = JSON.stringify(w); dlgGuard = () => { if (!dform.querySelector("[name=notes]")) return false; collect(); return JSON.stringify(w) !== base; };
}

/* ---------- SCENE view ---------- */
function vScene() {
  const p = P();
  const planned = new Set(p.scenes.map(s => String(s.num)));
  const extra = [...new Set(p.takes.map(t => String(t.scene)))].filter(n => !planned.has(n));
  const list = [...p.scenes].sort((a,b) => natCmp(a.num, b.num));
  const done = list.filter(s => s.done);
  const pgTot = list.reduce((a,s) => a + parseEighths(s.pages), 0), pgDone = done.reduce((a,s) => a + parseEighths(s.pages), 0);
  const estTot = list.reduce((a,s) => a + (Number(s.est)||0), 0), estDone = done.reduce((a,s) => a + (Number(s.est)||0), 0);
  const pct = list.length ? Math.round((pgTot ? pgDone/pgTot : done.length/list.length) * 100) : 0;
  $('#v-scene').innerHTML = `
    <div class="sec"><div class="lhead"><h2>Piano scene</h2><div class="row"><button type="button" class="btn sm" data-a="importscript">Importa copione</button><button type="button" class="btn sm" data-a="fromshotlist" title="Inquadrature previste dalla shot list con lo stesso titolo">Da Shot List</button><button type="button" class="btn sm pri" data-a="addscene">+ Scena</button></div></div>
    ${list.length ? `<div class="prog card"><div class="pbig"><b>${pct}%</b><span>girato</span></div>
      <div class="pinfo"><div><b>${done.length}</b> di ${list.length} scene</div>${pgTot?`<div><b>${esc(fmtEighths(pgDone))}</b> di ${esc(fmtEighths(pgTot))} pagine</div>`:''}${estTot?`<div><b>${fmtDur(estDone)}</b> di ${fmtDur(estTot)} stimati</div>`:''}</div>
      <div class="bar full"><i style="width:${pct}%;background:var(--ok)"></i></div></div>` : ''}
    <div style="margin-top:12px">${list.map(s => sceneRow(s, p)).join('')}</div>
    ${extra.length ? `<h3 style="margin:18px 0 8px">Girate fuori piano</h3>${extra.sort(natCmp).map(n => sceneRow({id:'', num:n, desc:'Scena non presente nel piano', ie:'', dn:'', set:'', pages:'', done:false, cont:{}, photos:[]}, p)).join('')}` : ''}
    ${!list.length && !extra.length ? `<div class="empty"><b>Nessuna scena</b>Incolla il copione con “Importa copione” oppure aggiungi le scene a mano. Per ognuna avrai ciak, buone, stato e scheda di raccordo.</div>` : ''}
    </div>`;
}
// Shot List → inquadrature previste per scena: progetto con lo stesso titolo, scene con lo stesso numero.
// Reimportare sostituisce l'elenco della scena, quindi niente doppioni; un'inquadratura è girata se c'è un ciak con quella scena e inquadratura
const SL_LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // lettere di Shot List: niente I e O
const slLetter = i => i < SL_LET.length ? SL_LET[i] : SL_LET[Math.floor(i / SL_LET.length) - 1] + SL_LET[i % SL_LET.length];
const tnorm = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
function fromShotList(p, sl) {
  let n = 0;
  for (const x of sl.scenes || []) {
    const shots = x.shots || []; let sc = p.scenes.find(y => tnorm(y.num) === tnorm(x.num));
    if (!sc && !shots.length) continue;
    if (!sc) { sc = {id:uid(), num:String(x.num ?? ''), ie:x.ie || '', dn:x.dn || '', set:x.set || '', pages:'', desc:x.desc || '', est:null, done:false, cont:{cast:(x.cast || []).join(', '), costumi:'', trucco:'', oggetti:'', scenografia:'', note:''}, photos:[], audio:[]}; p.scenes.push(sc); }
    sc.plan = shots.map((h, i) => ({id:h.id || uid(), l:slLetter(i), i:i + 1, size:h.size || '', lens:h.lens ? h.lens + 'mm' : '', move:h.move || '', desc:h.desc || ''}));
    n += shots.length;
  }
  return n;
}
const plShot = (p, s, x) => p.shotStyle === 'num' ? String(x.i) : (p.shotStyle === 'scn' ? String(s.num).trim() : '') + x.l;
const plDone = (p, s, x) => { const l = plShot(p, s, x).toUpperCase(); return p.takes.some(t => !isVoid(t) && String(t.scene).trim() === String(s.num).trim() && String(t.shot).trim().toUpperCase() === l); };
// self-check: scena nuova solo se ha inquadrature, numero di Shot List per ogni stile, niente doppioni al secondo import, girata dal ciak
console.assert((() => { const p = {shotStyle:'let', scenes:[{id:'s', num:'2'}], takes:[{scene:'2', shot:'b', take:'1'}]}, sl = {scenes:[{num:'2', shots:[{id:'a', lens:85}, {id:'b'}]}, {num:'5', shots:[]}]};
  const n = fromShotList(p, sl) + fromShotList(p, sl), sc = p.scenes[0], [a, b] = sc.plan;
  return n === 4 && p.scenes.length === 1 && sc.plan.length === 2 && a.lens === '85mm' && !plDone(p, sc, a) && plDone(p, sc, b) && plShot({shotStyle:'scn'}, sc, b) === '2B' && plShot({shotStyle:'num'}, sc, b) === '2' && slLetter(8) === 'J'; })(), 'supervisor shot list self-check failed');
function sceneRow(s, p) {
  const ts = p.takes.filter(t => String(t.scene) === String(s.num)); const c = rateCounts(ts);
  const plan = s.plan || [], pd = plan.filter(x => plDone(p, s, x)).length;
  const shots = new Set(ts.map(t => t.shot)).size;
  const hasCont = s.cont && Object.values(s.cont).some(Boolean) || (s.photos||[]).length;
  return `<div class="scn ${s.done?'done':''}">
    <div class="no">${esc(s.num)}</div>
    <div ${s.id?`data-a="editscene" data-id="${esc(s.id)}" role="button" tabindex="0"`:''}>
      <div class="meta">${esc([s.ie, s.dn, s.set, s.pages && s.pages+' pag.', s.est && 'stim. '+fmtDur(s.est)].filter(Boolean).join(' · '))}</div>
      <div class="ds">${esc(s.desc || 'Senza descrizione')}</div>
      <div class="pr">${c.all} ciak · ${shots} inq. · <b style="color:var(--ok)">${pl(c.ok, 'buona', 'buone')}</b>${c.hold?` · ${pl(c.hold, 'riserva', 'riserve')}`:''}${hasCont?' · <span class="rk">raccordi</span>':''}</div>
    </div>
    <div class="act"><button type="button" class="btn sm" data-a="shoot" data-n="${esc(s.num)}">Gira</button>
    ${s.id?`<button type="button" class="chk ${s.done?'on':s.partial?'part':''}" data-a="done" data-id="${esc(s.id)}" aria-label="Stato: ${s.done?'completata':s.partial?'parziale':'da girare'} (tocca per cambiare)">${s.partial && !s.done ? '½' : '✓'}</button>`:''}</div>
    ${plan.length ? `<div class="plan"><span class="plh">Inquadrature previste: ${pd} di ${plan.length} girate</span>${plan.map(x => { const ok = plDone(p, s, x);
      return `<button type="button" class="plsh ${ok ? 'on' : ''}" data-a="plshoot" data-s="${esc(s.id)}" data-id="${esc(x.id)}"><i aria-hidden="true">${ok ? '✓' : ''}</i><b class="notr">${esc(plShot(p, s, x))}</b>${x.size ? `<span>${esc(x.size)}</span>` : ''}${x.lens ? `<span class="notr">${esc(x.lens)}</span>` : ''}${x.desc ? `<span class="d notr">${esc(x.desc)}</span>` : ''}</button>`; }).join('')}</div>` : ''}
  </div>`;
}
function editScene(id) {
  const p = P(); const s = id ? p.scenes.find(x => x.id === id) : {id:uid(), num:'', desc:'', ie:'INT', dn:'GIORNO', set:'', pages:'', est:null, done:false, cont:{cast:'', costumi:'', trucco:'', oggetti:'', scenografia:'', note:''}, photos:[], audio:[]};
  const isNew = !id;
  const w = JSON.parse(JSON.stringify(s));
  const opt = (v, arr) => arr.map(x => `<option ${x===v?'selected':''}>${x}</option>`).join('');
  const collect = () => { const fd = new FormData(dform);
    Object.assign(w, {num:String(fd.get('num')).trim(), ie:fd.get('ie'), dn:fd.get('dn'), set:String(fd.get('set')).trim(), pages:String(fd.get('pages')).trim(), est:parseDur(fd.get('est')), desc:String(fd.get('desc')).trim()});
    CONT.forEach(([k]) => w.cont[k] = String(fd.get('c_'+k)||'').trim()); };
  const draw = async () => {
    openDlg(`<div class="dh"><h2>${isNew?'Nuova scena':'Scena '+esc(w.num)}</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="grid3"><label class="fld"><span>Numero</span><input name="num" value="${esc(w.num)}" required></label>
      <label class="fld"><span>Int / Est</span><select name="ie">${opt(w.ie,['INT','EST','INT/EST'])}</select></label>
      <label class="fld"><span>Momento</span><select name="dn">${opt(w.dn,['GIORNO','NOTTE','ALBA','TRAMONTO','SERA','MATTINA'])}</select></label></div>
    <div class="grid3" style="margin-top:10px"><label class="fld"><span>Set / Ambiente</span><input name="set" value="${esc(w.set)}"></label>
      <label class="fld"><span>Pagine</span><input name="pages" value="${esc(w.pages)}" placeholder="1 3/8"></label>
      <label class="fld"><span>Durata stimata</span><input name="est" value="${esc(fmtDur(w.est))}" placeholder="1:30" inputmode="numeric"></label></div>
    <label class="fld" style="margin-top:10px"><span>Descrizione</span><textarea name="desc">${esc(w.desc)}</textarea></label>
    <h3 style="margin:18px 0 8px">Scheda di raccordo</h3>
    <div class="grid2">${CONT.map(([k,l]) => `<label class="fld ${k==='note'||k==='cast'?'full':''}"><span>${l}</span>${dwrap(`<textarea name="c_${k}" rows="2">${esc(w.cont[k])}</textarea>`)}</label>`).join('')}</div>
    <p class="fld" style="margin:14px 0 6px"><span>Note vocali di raccordo</span></p>${memoUI(w.audio)}
    <p class="fld" style="margin:14px 0 6px"><span>Foto di raccordo della scena</span></p>
    <div class="photos">${w.photos.map(pid=>`<div class="ph" data-pid="${esc(pid)}"><img alt="" data-a="view" data-pid="${esc(pid)}"><button type="button" data-a="phdel" data-pid="${esc(pid)}" aria-label="Rimuovi foto">✕</button></div>`).join('')}
      <label class="addph"><b>+</b>Scatta<input type="file" accept="image/*" capture="environment" hidden id="sphIn"></label><label class="addph"><b>▦</b>Album<input type="file" accept="image/*" multiple hidden id="sphAl"></label></div>
    <div class="dact">${isNew?'<span></span>':'<button type="button" class="linkdel" data-a="del">Elimina scena…</button>'}<button type="button" class="btn pri" data-a="ok">Salva</button></div>`, onClick);
    for (const el of dform.querySelectorAll('.ph')) { const src = await idb.get(el.dataset.pid).catch(()=>null); if (src) el.querySelector('img').src = src; }
    $('#sphIn').onchange = $('#sphAl').onchange = async e => { const n = await addFiles(e.target.files, pid => w.photos.push(pid), collect); if (n) draw(); };
  };
  const onClick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') { softClose(); return; }
    const b = e.target.closest('[data-a]');
    if (a === 'phdel') { collect(); w.photos = w.photos.filter(x => x !== e.target.closest('[data-pid]').dataset.pid); draw(); }
    if (a === 'view') { collect(); viewPhoto(b.dataset.pid, {scene:w.num, pending: () => w.photos.map(id => ({id, scene:String(w.num), label:`Sc. ${w.num} · raccordo`})), add: pid => { collect(); w.photos.push(pid); draw(); }}); }
    if (a === 'mrec') { collect(); memoToggle(b, m => { if (m) w.audio.push(m); draw(); }); }
    if (a === 'mplay') memoPlay(b, b.dataset.mid);
    if (a === 'mdel') { collect(); w.audio = w.audio.filter(x => x.id !== b.dataset.mid); draw(); }
    if (a === 'ok') { collect(); if (!w.num) { toast('Inserisci il numero di scena'); return; }
      [...s.photos.filter(x => !w.photos.includes(x)), ...(s.audio||[]).map(m=>m.id).filter(x => !w.audio.some(m => m.id === x))].forEach(x => idb.del(x).catch(()=>{}));
      Object.assign(s, w); if (isNew) p.scenes.push(s); save(); closeDlg(); render(); }
    if (a === 'del') { closeDlg();
      if (!(await holdConfirm({title:`Eliminare la scena ${s.num}?`, msg:'Si cancella la scena dal piano con la sua scheda di raccordo. I ciak girati restano.'}))) { editScene(id); return; }
      const i = p.scenes.indexOf(s); p.scenes.splice(i, 1); save(); render(); toast('Scena eliminata', 'Annulla', () => { p.scenes.splice(i, 0, s); save(); render(); }); }
  };
  draw(); collect(); const base = JSON.stringify(w); dlgGuard = () => { if (!dform.querySelector("[name=num]")) return false; collect(); return JSON.stringify(w) !== base; };
}
function parseScript(text) {
  const lines = String(text).replace(/\r/g,'').split('\n');
  const re = /^\s*(?:(?:SC(?:ENA)?\.?\s*)?(\d+[A-Za-z]?)[\.\)\s-]+)?\s*(INT\.?\s*\/\s*EST\.?|EST\.?\s*\/\s*INT\.?|I\/E\.?|INT\.?|EST\.?|EXT\.?)\s+(.+?)\s*$/i;
  const out = []; let cur = null, n = 0;
  for (const raw of lines) {
    const m = raw.match(re);
    if (m && raw.trim().length < 120 && /^(INT|EST|EXT|I\/E)/i.test(m[2])) {
      if (cur) out.push(cur);
      let rest = m[3].replace(/\s+\d+[A-Za-z]?\s*$/, ''), dn = '';
      const dm = rest.match(/\s*[-–—.,]\s*(GIORNO|NOTTE|ALBA|TRAMONTO|SERA|MATTINA|POMERIGGIO|DAY|NIGHT|DAWN|DUSK|MORNING|EVENING)\b.*$/i);
      if (dm) { dn = dm[1].toUpperCase(); rest = rest.slice(0, dm.index); }
      dn = {DAY:'GIORNO', NIGHT:'NOTTE', DAWN:'ALBA', DUSK:'TRAMONTO', MORNING:'MATTINA', EVENING:'SERA', POMERIGGIO:'GIORNO'}[dn] || dn || 'GIORNO';
      const ieRaw = m[2].toUpperCase().replace(/\s|\./g,'');
      const ie = ieRaw.includes('/') ? 'INT/EST' : ieRaw.startsWith('INT') ? 'INT' : 'EST';
      n = m[1] ? (parseInt(m[1]) || n + 1) : n + 1;
      cur = {num: m[1] || String(n), ie, dn, set: rest.trim().replace(/[\s.\-–—]+$/,''), lines: 0, desc: ''};
    } else if (cur) { if (raw.trim()) { cur.lines++; if (!cur.desc && raw.trim() === raw.trim() && !/^[A-ZÀ-Ü\s'().]+$/.test(raw.trim())) cur.desc = raw.trim().slice(0, 160); } }
  }
  if (cur) out.push(cur);
  return out.map(s => ({...s, pages: fmtEighths(Math.max(1, Math.round(s.lines / 6.9)))}));
}
function importScript() {
  const p = P();
  openDlg(`<div class="dh"><h2>Importa copione</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="note" style="margin:0 0 10px">Incolla la sceneggiatura (o carica un file .txt / .fountain). Riconosco le intestazioni tipo “12. INT. CUCINA – GIORNO” e creo una scena per ciascuna, con una stima delle pagine.</p>
    <label class="btn sm" style="margin-bottom:8px">Carica file<input type="file" accept=".txt,.fountain,text/plain" hidden id="scrIn"></label>
    <label class="fld"><span>Testo del copione</span><textarea name="txt" rows="9" placeholder="1. INT. CUCINA – GIORNO&#10;La nonna apre il barattolo…"></textarea></label>
    <p class="note" id="scrN">—</p>
    <div class="dact"><button type="button" class="btn" data-a="close">Annulla</button><button type="button" class="btn pri" data-a="ok">Aggiungi scene</button></div>`,
  async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') closeDlg();
    if (a === 'ok') { const sc = parseScript(dform.txt.value); if (!sc.length) { toast('Nessuna intestazione di scena trovata'); return; }
      const have = new Set(p.scenes.map(s => String(s.num))); let added = 0;
      sc.forEach(x => { if (have.has(String(x.num))) return; p.scenes.push({id:uid(), num:x.num, ie:x.ie, dn:x.dn, set:x.set, pages:x.pages, desc:x.desc, est:null, done:false, cont:{cast:'', costumi:'', trucco:'', oggetti:'', scenografia:'', note:''}, photos:[]}); added++; });
      save(); closeDlg(); render(); toast(`${added} scene aggiunte${sc.length-added?` · ${sc.length-added} già presenti`:''}`); }
  });
  const upd = () => { const n = parseScript(dform.txt.value).length; $('#scrN').textContent = n ? `${n} scene riconosciute` : 'Nessuna scena riconosciuta finora'; };
  dform.txt.addEventListener('input', upd);
  $('#scrIn').onchange = async e => { const f = e.target.files[0]; if (f) { dform.txt.value = await f.text(); upd(); } };
}

/* ---------- REPORT view ---------- */
/* Daily Progress Report (as on a scripty's wrap report): previous / today / total / remaining */
function progress(p, d) {
  const order = [...p.days].sort((a, b) => natCmp(a.date, b.date) || a.n - b.n), idx = order.findIndex(x => x.id === d.id);
  const before = new Set(order.slice(0, idx).map(x => x.id)), real = p.takes.filter(t => !isVoid(t));
  const when = sc => sc.done ? (sc.doneDay === d.id ? 'today' : before.has(sc.doneDay) || !sc.doneDay ? 'prev' : 'later') : 'open';
  // credited time: longest good take of the scene, else the scene's estimate
  const cred = sc => { const ok = real.filter(t => String(t.scene) === String(sc.num) && (t.rating === 'ok' || t.fav) && t.dur); return ok.length ? Math.max(...ok.map(t => t.dur)) : Number(sc.est) || 0; };
  const sum = (f, w) => p.scenes.filter(sc => w.includes(when(sc))).reduce((a, sc) => a + f(sc), 0);
  const setups = ids => new Set(real.filter(t => ids(t.dayId)).map(t => t.scene + '/' + t.shot)).size;
  const takes = ids => real.filter(t => ids(t.dayId)).length;
  const row = (l, f, rem, fmt = String) => { const a = f(['prev']), b = f(['today']); return [l, fmt(a), fmt(b), fmt(a + b), rem == null ? '—' : fmt(rem)]; };
  const pg = x => x ? fmtEighths(x) : '0';
  return {
    rows: [
      row('Scene completate', w => sum(() => 1, w), p.scenes.filter(sc => !sc.done).length),
      row('Pagine', w => sum(sc => parseEighths(sc.pages), w), sum(sc => parseEighths(sc.pages), ['open', 'later']), pg),
      row('Minuti accreditati', w => sum(cred, w), sum(sc => Number(sc.est) || 0, ['open', 'later']), fmtDur),
      row('Inquadrature', w => w[0] === 'prev' ? setups(id => before.has(id)) : setups(id => id === d.id), null),
      row('Ciak', w => w[0] === 'prev' ? takes(id => before.has(id)) : takes(id => id === d.id), null)],
    doneToday: p.scenes.filter(sc => when(sc) === 'today'),
    partial: [...new Set(real.filter(t => t.dayId === d.id).map(t => String(t.scene)))].map(n => p.scenes.find(sc => String(sc.num) === n) || {num:n}).filter(sc => !sc.done)
  };
}
const PROG_HEAD = ['', 'Precedenti', 'Oggi', 'Tot.', 'Restanti'];
function vReport() {
  const p = P(), d = D(), ts = p.takes.filter(t => t.dayId === d.id).sort(byTime), c = rateCounts(ts);
  const real = ts.filter(t => !isVoid(t)), setups = new Set(real.map(t => t.scene+'/'+t.shot)).size, scenes = new Set(real.map(t => t.scene)).size;
  const tf = (k, l) => `<div class="tfld"><label class="fld"><span>${l}</span><input type="time" data-df="${k}" data-day="${esc(d.id)}" value="${esc(d[k])}"></label><button type="button" class="now" data-a="now" data-k="${k}">Ora</button></div>`;
  const sel = new Map();
  ts.filter(t => t.rating === 'ok' || t.rating === 'hold' || t.fav).forEach(t => { const k = `${t.scene} / ${t.shot}`; if (!sel.has(k)) sel.set(k, []); sel.get(k).push(t); });
  const selKeys = [...sel.keys()].sort(natCmp);
  const w = k => c.all ? (c[k]/c.all*100).toFixed(1) : 0;
  $('#v-report').innerHTML = `
    <div class="sec"><div class="lhead"><h2>Giornata ${esc(d.n)}</h2><span class="n">${d.closed?'<span class="closed">Chiusa</span> ':''}${esc(fmtDate(d.date))}</span></div>
    <div class="card dsum">
      <div class="dsh"><div class="dtot"><b>${c.all}</b><span>ciak</span></div>
        <div class="drc"><span class="ok"><b>${c.ok}</b>buone</span><span class="hold"><b>${c.hold}</b>riserve</span><span class="ng"><b>${c.ng}</b>scarti</span></div></div>
      <div class="bar" aria-hidden="true">${c.all ? `<i style="width:${w('ok')}%;background:var(--ok)"></i><i style="width:${w('hold')}%;background:var(--hold)"></i><i style="width:${w('ng')}%;background:var(--ng)"></i>` : ''}</div>
      <div class="dmini"><span><b>${setups}</b> ${setups === 1 ? 'inquadratura' : 'inquadrature'}</span><span><b>${scenes}</b> ${scenes === 1 ? 'scena' : 'scene'}</span><span><b>${fmtLong(sumDur(ts))}</b> girato</span></div>
    </div>
    ${(() => { const pr = progress(p, d); return `<div class="card prog2"><h3>Avanzamento</h3>
      <table class="ptab"><thead><tr>${PROG_HEAD.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${pr.rows.map(r => `<tr>${r.map((v, i) => i ? `<td class="${i === 2 ? 'td' : ''}">${esc(v)}</td>` : `<th>${esc(v)}</th>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="pnote">${pr.doneToday.length ? `<b>Completate oggi:</b> ${pr.doneToday.map(sc => esc(sc.num)).join(', ')}` : 'Nessuna scena segnata come completata oggi.'}${pr.partial.length ? ` · <b>Parziali:</b> ${pr.partial.map(sc => esc(sc.num)).join(', ')}` : ''}</p>
      <p class="note" style="margin:4px 0 0">Segna le scene finite nella scheda Scene (✓). Minuti accreditati = la buona più lunga di ogni scena, o la durata stimata.</p></div>`; })()}
    <button type="button" class="btn pri big" data-a="closeday" style="margin-top:12px;width:100%">${d.closed ? 'Giornata chiusa · rivedi e invia di nuovo' : 'Chiudi la giornata'}</button>
    <div class="card"><h3>Esporta la giornata</h3>
      <div class="exp">
        <button type="button" class="btn pri" data-a="editor">Report montaggio<small>PDF · file clip, buone, note</small></button>
        <button type="button" class="btn" data-a="ale">Avid ALE<small>metadati per Media Composer</small></button>
        <button type="button" class="btn" data-a="pdfday">Rapporto di edizione<small>PDF della giornata con foto</small></button>
        <button type="button" class="btn" data-a="claudemd">Note per Claude<small>.md · sync audio e tag in DaVinci</small></button>
      </div>
      <p class="note" style="margin:8px 0 0">Excel, DaVinci Resolve e i file di tutte le giornate sono nella scheda Progetto.</p>
      <button type="button" class="btn" data-a="clipmatch" style="width:100%;margin-top:8px">Abbina i nomi clip dalla card</button>
    </div>
    <div class="card"><h3 style="margin-bottom:10px">Orari e luogo</h3>
      <div class="grid2" style="margin-bottom:10px"><label class="fld"><span>Data</span><input type="date" data-df="date" data-day="${esc(d.id)}" value="${esc(d.date)}"></label>
      <label class="fld"><span>Location</span><input data-df="location" data-day="${esc(d.id)}" value="${esc(d.location)}"></label></div>
      <div class="times">${tf('call','Convocazione')}${tf('first','Primo ciak')}${tf('lunchIn','Inizio pausa')}${tf('lunchOut','Fine pausa')}${tf('wrap','Fine riprese')}</div>
    </div>
    <div class="card"><h3>Selezione per il montaggio</h3>
      <div class="sel">${selKeys.length ? selKeys.map(k => `<div class="selr"><span class="k">${esc(k)}</span><span class="v">${sel.get(k).sort((a,b)=>Number(a.take)-Number(b.take)).map(t=>`<span class="pill ${t.rating==='hold'?'hold':''}">${t.fav?'★ ':''}T${esc(t.take)}${t.cam?' '+esc(camLabel(t)):''}</span>`).join('')}</span></div>`).join('') : '<p class="note">Le buone (verde) e le riserve (ambra) compaiono qui, divise per scena e inquadratura. La stella indica la scelta della regia.</p>'}</div>
    </div>
    <div class="card"><label class="fld"><span>Note di giornata (ritardi, problemi, cambi di piano, raccordi da ricordare)</span>${dwrap(`<textarea data-df="notes" data-day="${esc(d.id)}" rows="5">${esc(d.notes)}</textarea>`)}</label></div>
    </div>`;
}

/* ---------- HOME (projects) + PROGETTO view ---------- */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (S.view === 'home') vHome(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function dayRange(p) { const ds = p.days.map(d => d.date).filter(Boolean).sort(); if (!ds.length) return ''; return ds.length === 1 || ds[0] === ds[ds.length-1] ? fmtDate(ds[0]) : `${fmtDate(ds[0])} – ${fmtDate(ds[ds.length-1])}`; }
function dayHint(p) {
  const t = localDate(), sorted = [...p.days].sort((a,b) => natCmp(a.date, b.date));
  const today = sorted.find(d => d.date === t); if (today) return `Oggi · Giornata ${today.n}`;
  const next = sorted.find(d => d.date > t); if (next) return `Prossima: Giornata ${next.n} · ${fmtDate(next.date)}`;
  return sorted.length ? `Ultima: Giornata ${sorted[sorted.length-1].n} · ${fmtDate(sorted[sorted.length-1].date)}` : '';
}
function projStats(p) { const c = rateCounts(p.takes), sd = p.scenes.filter(s => s.done).length;
  return [`${c.all} ciak`, c.ok && pl(c.ok, 'buona', 'buone'), `${p.days.length} ${p.days.length === 1 ? 'giornata' : 'giornate'}`, p.scenes.length && `${sd}/${p.scenes.length} scene`].filter(Boolean).join(' · '); }
function appSettings() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `      <div class="card" style="margin-top:28px"><h2 style="font-size:19px;line-height:1.1;margin-bottom:6px">Impostazioni dell’app</h2>
        <div class="tog"><div><b>Schermo sempre acceso</b><span>Il telefono non si spegne mentre l’app è aperta.</span></div><button type="button" class="sw ${S.wake?'on':''}" data-a="wake" aria-pressed="${!!S.wake}" aria-label="Schermo sempre acceso"></button></div>
        <p class="fld" style="margin:12px 0 6px"><span>Aspetto</span></p>
        <div class="seg">${[['auto','Auto'],['light','Chiaro · sole'],['dark','Scuro']].map(([k,l])=>`<button type="button" class="${(S.theme||'auto')===k?'on':''}" data-a="theme" data-k="${k}">${l}</button>`).join('')}</div>
        <p class="fld" style="margin:14px 0 6px"><span>Lingua</span></p>
        <div class="seg langs notr">${LANGS.map(([k,l]) => `<button type="button" class="${LANG===k?'on':''}" data-a="lang" data-k="${k}" lang="${k}">${l}</button>`).join('')}</div>
        <p class="fld" style="margin:14px 0 6px"><span>App sul telefono</span></p>
        ${standalone() ? '<p class="note" style="margin:0">Stai usando l’app installata. Funziona anche senza rete.</p>'
          : installEvt ? '<button type="button" class="btn pri" data-a="install" style="width:100%">Installa Script Supervisor</button>'
          : `<p class="note" style="margin:0">${ios ? 'Su iPhone: in Safari tocca Condividi e poi “Aggiungi alla schermata Home”.' : 'Dal menu del browser scegli “Installa app” o “Aggiungi a schermata Home”.'}</p>`}
        <p class="note">I dati restano su questo dispositivo anche chiudendo l’app. A fine giornata fai un backup dalla scheda Progetto.</p>
      </div>`;
}
function vHome() {
  const list = [...S.projects].sort((a,b) => (b.opened||b.created||0) - (a.opened||a.created||0));
  const [first, ...rest] = list, sort = S.psort || 'recent', coll = new Intl.Collator('it', {sensitivity:'base', numeric:true});
  if (sort === 'az') rest.sort((a, b) => coll.compare(a.title, b.title));
  if (sort === 'client') rest.sort((a, b) => coll.compare(a.client || '\uffff', b.client || '\uffff') || coll.compare(a.title, b.title));
  $('#v-home').innerHTML = `
    <div class="sec">
      <h1 class="hh">Progetti</h1>
      ${first ? `<article class="resume">
        <div class="clap" aria-hidden="true"></div>
        <div class="rbody"><span class="rk2">${esc(dayHint(first) || 'Ultimo progetto')}</span>
          <h2>${esc(first.title)}</h2>
          <p>${esc([first.client, first.days[0]?.location, dayRange(first)].filter(Boolean).join(' · '))}</p>
          <p class="rs">${esc(projStats(first))}</p>
          <button type="button" class="btn pri big" data-a="openproj" data-id="${esc(first.id)}">${first.takes.length ? 'Riprendi' : 'Apri'}</button></div>
      </article>` : `<div class="empty"><b>Nessun progetto</b>Crea il primo progetto: titolo, cliente e giornate di ripresa. Poi apri e lavori lì dentro.</div>`}
      <div class="row" style="margin-top:12px"><button type="button" class="btn pri" data-a="newproj" style="flex:1">+ Nuovo progetto</button>
        <label class="btn" style="flex:1">Importa progetto<input type="file" accept="application/json,.json" hidden id="impIn"></label></div>
      ${rest.length ? `<h3 style="margin:24px 0 8px">Altri progetti <small class="pcount">${rest.length}</small></h3>
      ${rest.length > 4 ? `<div class="pfind"><input type="search" id="pq" placeholder="Cerca titolo, cliente, luogo…" autocomplete="off" aria-label="Cerca progetti">
        <div class="seg">${[['recent','Recenti'],['az','A–Z'],['client','Cliente']].map(([k,l]) => `<button type="button" class="${sort===k?'on':''}" data-a="psort" data-k="${k}">${l}</button>`).join('')}</div></div>` : ''}
      <div class="plist2">${rest.map((x, i) => { const cl = x.client || 'Senza cliente', head = sort === 'client' && cl !== (rest[i-1]?.client || 'Senza cliente') ? `<h4 class="pgrp">${esc(cl)}</h4>` : '';
        return `${head}<div class="pcard" data-q="${esc([x.title, x.client, ...x.days.map(d => d.location)].join(' ').toLowerCase())}">
        <button type="button" class="pmain" data-a="openproj" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><span>${esc([sort === 'client' ? '' : x.client, dayRange(x), projStats(x)].filter(Boolean).join(' · '))}</span></button>
        <button type="button" class="pdel" data-a="delproj" data-id="${esc(x.id)}" aria-label="Elimina ${esc(x.title)}">✕</button></div>`; }).join('')}</div>
      <p class="note pnone" hidden>Nessun progetto trovato.</p>` : ''}
      ${appSettings()}
      <p class="credit">Created by <b>Mario Mele</b></p>
    </div>`;
  $('#impIn').onchange = importBackup;
  const q = $('#pq'); if (q) q.oninput = () => { const t = q.value.trim().toLowerCase(); let n = 0;
    document.querySelectorAll('#v-home .pcard').forEach(c => { const hit = !t || c.dataset.q.includes(t); c.hidden = !hit; n += hit; });
    document.querySelectorAll('#v-home .pgrp').forEach(h => { let e = h.nextElementSibling, any = false; while (e && !e.classList.contains('pgrp')) { any ||= !e.hidden; e = e.nextElementSibling; } h.hidden = !any; });
    $('#v-home .pnone').hidden = n > 0; };
}
function openProject(id, push = true) {
  const p = S.projects.find(x => x.id === id); if (!p) return;
  S.cur = id; S.view = 'project'; S.tab = 'ciak'; p.opened = Date.now();
  const td = p.days.find(d => d.date === localDate()); if (td) p.dayId = td.id;
  save(); if (push) try { history.pushState({v:'project'}, ''); } catch (e) {}
  render(); scrollTo({top:0});
}
// tap on the project title: switch project, go home, language and look, from anywhere in the project
function projMenu() {
  const cur = P(), others = [...S.projects].filter(x => x.id !== cur.id).sort((a, b) => (b.opened||b.created||0) - (a.opened||a.created||0)).slice(0, 5);
  openDlg(`<div class="dh"><h2>Progetti</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="pmcur"><b>${esc(cur.title)}</b><span>${esc([cur.client, projStats(cur)].filter(Boolean).join(' · '))}</span>
      <button type="button" class="btn sm" data-a="pmtab">Dati del progetto</button></div>
    ${others.length ? `<p class="fld" style="margin:14px 0 6px"><span>Passa a</span></p><div class="pmlist">${others.map(x => `<button type="button" data-a="pmopen" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><span>${esc([x.client, dayHint(x)].filter(Boolean).join(' · '))}</span></button>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:10px"><button type="button" class="btn" data-a="pmhome" style="flex:1">Tutti i progetti</button><button type="button" class="btn" data-a="pmnew" style="flex:1">+ Nuovo progetto</button></div>
    <p class="fld" style="margin:16px 0 6px"><span>Lingua</span></p>
    <div class="seg langs notr">${LANGS.map(([k,l]) => `<button type="button" class="${LANG===k?'on':''}" data-a="pmlang" data-k="${k}" lang="${k}">${l}</button>`).join('')}</div>
    <p class="fld" style="margin:14px 0 6px"><span>Aspetto</span></p>
    <div class="seg">${[['auto','Auto'],['light','Chiaro · sole'],['dark','Scuro']].map(([k,l]) => `<button type="button" class="${(S.theme||'auto')===k?'on':''}" data-a="pmtheme" data-k="${k}">${l}</button>`).join('')}</div>`,
  e => { const b = e.target.closest('[data-a]'), a = b?.dataset.a; if (!a) return;
    if (a === 'close') closeDlg();
    if (a === 'pmtab') { closeDlg(); S.tab = 'progetto'; save(); render(); scrollTo({top:0}); }
    if (a === 'pmopen') { closeDlg(); openProject(b.dataset.id, false); toast(P().title); }
    if (a === 'pmhome') { closeDlg(); goHome(); }
    if (a === 'pmnew') newProjectDlg();
    if (a === 'pmlang') { closeDlg(); switchLang(b.dataset.k); }
    if (a === 'pmtheme') { S.theme = b.dataset.k; save(); if (S.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme;
      b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); render(); } });
}
function goHome(fromPop = false) {
  if (S.view === 'home') return;
  S.view = 'home'; save(); render(); scrollTo({top:0});
  if (!fromPop) try { if (history.state?.v === 'project') history.back(); } catch (e) {}
}
addEventListener('popstate', () => { if (S.view === 'project' && !dlg.open && !vw.open) goHome(true); });
function newProjectDlg() {
  const ref = [...S.projects].sort((a,b) => (b.opened||0) - (a.opened||0))[0] || {};
  openDlg(`<div class="dh"><h2>Nuovo progetto</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="grid2">
      <label class="fld full"><span>Titolo</span><input name="title" placeholder="Es. Spot TV, cortometraggio…" required></label>
      <label class="fld"><span>Cliente</span><input name="client"></label>
      <label class="fld"><span>Produzione</span><input name="production" value=""></label>
      <label class="fld"><span>Regia</span><input name="director" value=""></label>
      <label class="fld"><span>Segretaria di edizione</span><input name="supervisor" value=""></label>
      <label class="fld full"><span>Formato ciak · inquadrature</span><select name="shotStyle">${SHOT_STYLES.map(([k, code, l, ex]) => `<option value="${k}" ${(ref.shotStyle||'let')===k?'selected':''}>${code} · ${l} (${ex})</option>`).join('')}</select></label>
    </div>
    <div class="lhead" style="margin-top:14px"><h3>Giornate di ripresa</h3><button type="button" class="btn sm" data-a="nday+">+ Giornata</button></div>
    <div id="ndays"></div>
    <p class="note">Data e location di ogni giornata. Si cambiano anche dopo, nella scheda Progetto.</p>
    <div class="dact"><button type="button" class="btn" data-a="close">Annulla</button><button type="button" class="btn pri" data-a="ok">Crea e apri</button></div>`,
  e => {
    const el = e.target.closest('[data-a]'), a = el?.dataset.a; if (!a) return;
    if (a === 'close') closeDlg();
    if (a === 'nday+') { const r = [...$('#ndays').children].pop(), [y,m,d] = (r?.querySelector('[type=date]').value || localDate()).split('-').map(Number);
      addRow(localDate(new Date(y, m-1, d+1)), r?.querySelector('[name=dloc]').value || ''); }
    if (a === 'nday-') { if ($('#ndays').children.length > 1) el.closest('.dayed').remove(); }
    if (a === 'ok') {
      const fd = new FormData(dform), g = k => String(fd.get(k)||'').trim();
      if (!g('title')) { toast('Dai un titolo al progetto'); dform.title.focus(); return; }
      const rows = [...$('#ndays').children].map(r => ({date: r.querySelector('[type=date]').value || localDate(), location: r.querySelector('[name=dloc]').value.trim()})).sort((x, y) => x.date.localeCompare(y.date));
      const np = newProject({title:g('title'), client:g('client'), production:g('production'), director:g('director'), dates: rows.map(r => r.date)});
      np.days.forEach((d, i) => d.location = rows[i].location);
      np.supervisor = g('supervisor'); np.shotStyle = g('shotStyle') || 'let'; np.slate.shot = firstShot(np, np.slate.scene);
      S.projects.push(np); closeDlg(); openProject(np.id); toast('Progetto creato');
    }
  });
  const addRow = (date, loc) => $('#ndays').insertAdjacentHTML('beforeend', `<div class="dayed"><input type="date" value="${esc(date)}" aria-label="Data"><input name="dloc" value="${esc(loc)}" placeholder="Location" aria-label="Location"><button type="button" class="btn sm" data-a="nday-" aria-label="Togli giornata">✕</button></div>`);
  addRow(localDate(), '');
}
function vProgetto() {
  const p = P(), d = D();
  const pf = (k, l, full) => `<label class="fld ${full?'full':''}"><span>${l}</span><input data-pf="${k}" value="${esc(p[k])}"></label>`;
  $('#v-progetto').innerHTML = `
    <div class="sec"><button type="button" class="linkbtn tohome" data-a="home">‹ Tutti i progetti</button><div class="lhead"><h2>Progetto</h2><span class="n">${esc(projStats(p))}</span></div>
    <div class="card"><h3 style="margin-bottom:10px">Dati del progetto</h3>
      <div class="grid2">${pf('title','Titolo',1)}${pf('client','Cliente')}${pf('production','Produzione')}${pf('director','Regia')}${pf('dop','Direttore della fotografia')}${pf('supervisor','Segretaria di edizione')}${pf('format','Camera / formato')}${pf('fps','FPS')}</div>
    </div>
    <div class="card"><div class="lhead"><h3>Giornate</h3><button type="button" class="btn sm" data-a="addday">+ Giornata</button></div>
      <div class="plist">${p.days.map(x => `<div class="pi"><div class="t"><b>Giornata ${esc(x.n)}${x.date===localDate()?' · oggi':''}${x.closed?' · chiusa':''} · ${p.takes.filter(t=>t.dayId===x.id).length} ciak</b>
          <div class="dayed"><input type="date" data-df="date" data-day="${esc(x.id)}" value="${esc(x.date)}" aria-label="Data"><input data-df="location" data-day="${esc(x.id)}" value="${esc(x.location)}" placeholder="Location" aria-label="Location"></div></div>
        ${x.id===d.id?'<span class="note" style="margin:0">In uso</span>':`<button type="button" class="btn sm" data-a="pickday" data-id="${esc(x.id)}">Usa</button>`}
        ${p.days.length>1?`<button type="button" class="btn sm danger" data-a="delday" data-id="${esc(x.id)}" aria-label="Elimina giornata">✕</button>`:''}</div>`).join('')}</div>
      <p class="note">Gli orari di ogni giornata si scrivono nel Report.</p>
    </div>
    <div class="card"><h3>Esporta tutto il progetto</h3>
      <div class="exp">
        <button type="button" class="btn pri" data-a="pdfall">Rapporto di edizione<small>PDF di tutte le giornate con foto</small></button>
        <button type="button" class="btn" data-a="editor" data-all="1">Report montaggio<small>PDF · tutte le giornate</small></button>
        <button type="button" class="btn" data-a="xlsx">Excel<small>ciak, buone, scene, giornate</small></button>
        <button type="button" class="btn" data-a="docx">Word<small>.docx · le stesse tabelle dell’Excel</small></button>
        <button type="button" class="btn" data-a="mdx">Markdown<small>.md · le stesse tabelle, in testo</small></button>
        <button type="button" class="btn" data-a="csvx">CSV<small>tutti i ciak, per i fogli di calcolo</small></button>
        <button type="button" class="btn" data-a="resolve">DaVinci Resolve<small>CSV metadati, per nome clip</small></button>
        <button type="button" class="btn" data-a="ale" data-all="1">Avid ALE<small>tutte le giornate</small></button>
        <button type="button" class="btn" data-a="claudemd" data-all="1">Note per Claude<small>.md · sync audio e tag in DaVinci</small></button>
      </div>
      <p class="note" style="margin:8px 0 0">I file della sola giornata sono nella scheda Report.</p>
      <button type="button" class="btn" data-a="clipmatch" style="width:100%;margin-top:8px">Abbina clip dalla card (giornata ${esc(d.n)})</button>
      <button type="button" class="btn" data-a="backup" style="width:100%;margin-top:8px">Backup del progetto (.json con foto e audio)</button>
    </div>
    <div class="card"><h3 style="margin-bottom:6px">Sul set</h3>
      <div class="tog"><div><b>Formato ciak</b><span>Come si chiamano le inquadrature. Puoi cambiarlo in qualsiasi momento.</span></div></div>
      <div class="seg" style="margin-bottom:8px">${SHOT_STYLES.map(([k, code, l]) => `<button type="button" class="${p.shotStyle===k?'on':''}" data-a="shotstyle" data-v="${k}">${code}</button>`).join('')}</div>
      <div class="tog"><div><b>Timecode automatico</b><span>Al Motore registra il TC di ogni camera: ora del telefono, oppure allineato alla camera con Sincronizza. Spegnilo per scriverlo a mano.</span><button type="button" class="linkbtn" data-a="tcsync">Sincronizza con le camere ›</button></div><button type="button" class="sw ${p.tcAuto?'on':''}" data-a="tcauto" aria-pressed="${!!p.tcAuto}" aria-label="Timecode automatico"></button></div>
      <div class="tog"><div><b>Marker sullo schermo bloccato</b><span>Con il telefono in stand-by usi i comandi musicali: ⏮ Scarto · ⏯ Buona · ⏭ Riserva. Ogni tasto salva il ciak e passa al take dopo. Resta attivo finché l’app è aperta.</span></div><button type="button" class="sw ${lockMk?'on':''}" data-a="lockmk" aria-pressed="${!!lockMk}" aria-label="Marker sullo schermo bloccato"></button></div>
    </div>
    <div class="card"><div class="lhead"><h3>Pulsanti Marker</h3>${mkTypes(p).length < 8 ? '<button type="button" class="btn sm" data-a="mkadd">+ Pulsante</button>' : ''}</div>
      <p class="note" style="margin:0 0 10px">Durante il take segnano un punto col suo nome. I colori sono quelli dei marker di DaVinci Resolve.</p>
      <div class="mklist">${mkTypes(p).map(k => `<div class="mkrow" style="--c:${MKCOL[k.color]}"><i aria-hidden="true"></i>
        <input data-mk="name" data-id="${esc(k.id)}" value="${esc(k.name)}" maxlength="20" aria-label="Nome del pulsante" autocomplete="off">
        <select data-mk="color" data-id="${esc(k.id)}" aria-label="Colore">${Object.keys(MKCOL).map(c => `<option value="${c}"${c === k.color ? ' selected' : ''}>${MKNAME[c]}</option>`).join('')}</select>
        ${mkTypes(p).length > 1 ? `<button type="button" class="btn sm danger" data-a="mkdel" data-id="${esc(k.id)}" aria-label="Elimina pulsante">✕</button>` : ''}</div>`).join('')}</div>
    </div>
    <div class="card"><div class="lhead"><h3>Cestino</h3><span class="n">${p.trash.length} ${p.trash.length===1?'ciak':'ciak'}</span></div>
      ${p.trash.length ? `<div class="plist">${[...p.trash].sort((x,y)=>y.deletedAt-x.deletedAt).map(t => `<div class="pi"><div class="t"><b>Sc. ${esc(t.scene)} / ${esc(t.shot)} / T${esc(t.take)}${t.rating?' · '+R[t.rating].l:''}</b>
        <span>${esc([dayOf(p,t.dayId)?'G'+dayOf(p,t.dayId).n:'', 'eliminato ' + new Date(t.deletedAt).toLocaleString(loc(),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}), t.reason].filter(Boolean).join(' · '))}</span></div>
        <button type="button" class="btn sm" data-a="restore" data-id="${esc(t.id)}">Ripristina</button>
        <button type="button" class="btn sm danger" data-a="purge" data-id="${esc(t.id)}" aria-label="Cancella per sempre">✕</button></div>`).join('')}</div>`
      : '<p class="note" style="margin:0">Vuoto. I ciak eliminati finiscono qui e si possono ripristinare.</p>'}
    </div>
    ${appSettings()}
    <div class="card"><button type="button" class="linkdel" data-a="delproj" data-id="${esc(p.id)}" style="width:100%;justify-content:center">Elimina questo progetto…</button></div>
    </div>`;
}

/* ---------- export ---------- */
const loaded = {};
function loadScript(src) { return loaded[src] || (loaded[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error(src)); }; document.head.appendChild(s); })); }
const safeName = s => String(s||'progetto').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w-]+/g,'_').replace(/_+/g,'_').replace(/^_|_$/g,'');
async function deliver(blob, name) {
  const file = new File([blob], name, {type: blob.type});
  if (isTouch && navigator.canShare && navigator.canShare({files:[file]})) {
    try { await navigator.share({files:[file], title:name}); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
  toast('File pronto: ' + name); return true;
}
const imgSize = src => new Promise(res => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res([4,3]); i.src = src; });

const pdfLib = async () => { await loadScript('vendor/jspdf.umd.min.js'); await loadScript('vendor/jspdf.plugin.autotable.min.js'); };
function l10nDoc(doc) { // translate every label written into the PDF
  const f = v => typeof v === 'string' ? trPdf(v) : Array.isArray(v) ? v.map(f) : v, cell = x => x && typeof x === 'object' && !Array.isArray(x) ? {...x, content: f(x.content)} : f(x);
  const text = doc.text.bind(doc), table = doc.autoTable.bind(doc);
  doc.text = (s, ...a) => text(f(s), ...a);
  doc.autoTable = o => { o.margin = {top:14, bottom:16, ...o.margin}; for (const k of ['head','body','foot']) if (o[k]) o[k] = o[k].map(r => Array.isArray(r) ? r.map(cell) : r); return table(o); };
  return doc;
}
/* ---------- PDF look: dark clapper band in the rating colours, number cards, credit footer on every page ---------- */
const PC = {ink:[17,18,20], paper:[243,241,236], line:[226,224,218], soft:[248,247,244], mute:[118,118,114], ok:[22,163,98], hold:[214,146,0], ng:[226,72,72], blue:[58,112,232], violet:[124,92,220], slate:[84,88,96]};
const RCOL = {ok: PC.ok, hold: PC.hold, ng: PC.ng};
const tint = (c, k = .86) => c.map(v => Math.round(v + (255 - v) * k)), deep = c => c.map(v => Math.round(v * .78));
const PDF_TBL = {styles:{fontSize:8, cellPadding:1.8, lineColor:PC.line, lineWidth:.12, valign:'middle', textColor:[32,32,34]}, headStyles:{fillColor:PC.ink, textColor:PC.paper, fontStyle:'bold', fontSize:7.8}, alternateRowStyles:{fillColor:PC.soft}};
function pdfBand(doc, W, kicker, title, right) {
  const h = 26, stripes = [PC.paper, PC.ok, PC.paper, PC.hold, PC.paper, PC.ng];
  doc.setFillColor(...PC.ink); doc.rect(0, 0, W, h, 'F');
  let i = 0; for (let x = -6; x < W; x += 10) { doc.setFillColor(...stripes[i++ % stripes.length]); doc.triangle(x,h, x+5,h, x+8,h-2.6, 'F'); doc.triangle(x,h, x+8,h-2.6, x+3,h-2.6, 'F'); }
  doc.setFont('helvetica','bold'); doc.setFontSize(7.5); doc.setTextColor(...PC.ok); doc.text(kicker, 12, 8.5);
  doc.setTextColor(...PC.paper); doc.setFontSize(18); doc.text(title || 'Progetto', 12, 17.5);
  if (right) { doc.setFontSize(10.5); doc.setFont('helvetica','normal'); doc.text(right, W - 12, 17.5, {align:'right'}); }
  doc.setTextColor(20);
}
function pdfKpi(doc, x, y, w, label, value, col) {
  doc.setFillColor(...tint(col, .88)); doc.roundedRect(x, y, w, 14, 2, 2, 'F');
  doc.setFillColor(...col); doc.roundedRect(x, y, 1.5, 14, .75, .75, 'F');
  doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.setTextColor(...deep(col)); doc.text(String(value), x + 4.5, y + 7.4);
  doc.setFont('helvetica','normal'); doc.setFontSize(7.2); doc.setTextColor(...PC.mute); doc.text(label, x + 4.5, y + 11.8);
  doc.setTextColor(20);
}
function pdfTitle(doc, x, y, text, col = PC.blue) {
  doc.setFillColor(...col); doc.roundedRect(x, y - 3.3, 2.2, 4.2, .6, .6, 'F');
  doc.setFont('helvetica','bold'); doc.setFontSize(10.5); doc.setTextColor(...PC.ink); doc.text(text, x + 4.2, y);
}
function pdfFoot(doc, W, H, M, mid) {
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setDrawColor(...PC.line); doc.setLineWidth(.3); doc.line(M, H - 10, W - M, H - 10);
    doc.setFontSize(7.5); doc.setFont('helvetica','bold'); doc.setTextColor(...PC.ink); doc.text('Script Supervisor', M, H - 5.5);
    const w = doc.getTextWidth('Script Supervisor'); doc.setFont('helvetica','normal'); doc.setTextColor(...PC.mute); doc.text(' · Created by Mario Mele', M + w, H - 5.5);
    doc.text(mid, W / 2, H - 5.5, {align:'center'}); doc.text(`${i} / ${n}`, W - M, H - 5.5, {align:'right'});
  }
}
// coloured bar on the left of a table row, by take rating
const rateStrip = (doc, cell, r) => { if (!RCOL[r]) return; doc.setFillColor(...RCOL[r]); doc.rect(cell.x, cell.y, 1.3, cell.height, 'F'); };
async function exportPDF(all, asBlob = false) {
  if (!asBlob) toast('Preparo il PDF…');
  try { await pdfLib(); } catch (e) { toast('Libreria PDF non disponibile'); return; }
  const {jsPDF} = window.jspdf, p = P();
  const doc = l10nDoc(new jsPDF({orientation:'landscape', unit:'mm', format:'a4'})), W = 297, M = 12;
  const days = all ? [...p.days].sort((a,b)=>natCmp(a.date,b.date)) : [D()];
  let firstPage = true;
  for (const d of days) {
    const ts = p.takes.filter(t => t.dayId === d.id).sort(byTime);
    if (all && !ts.length && days.length > 1) continue;
    if (!firstPage) doc.addPage(); firstPage = false;
    pdfBand(doc, W, 'RAPPORTO DI EDIZIONE', p.title, `Giornata ${d.n} · ${fmtDate(d.date)}`);
    const info = [['Cliente',p.client],['Produzione',p.production],['Regia',p.director],['DoP',p.dop],['Edizione',p.supervisor],['Camera/FPS',[p.format,p.fps&&p.fps+' fps'].filter(Boolean).join(' · ')]];
    const day = [['Location',d.location],['Convocazione',d.call],['Primo ciak',d.first],['Pausa',[d.lunchIn,d.lunchOut].filter(Boolean).join(' - ')],['Fine riprese',d.wrap]];
    const c = rateCounts(ts), setups = new Set(ts.map(t=>t.scene+'/'+t.shot)).size;
    const kv = (arr, x, y) => arr.forEach(([k,v],i) => { doc.setFontSize(8); doc.setFont('helvetica','normal'); doc.setTextColor(...PC.mute); doc.text(k, x, y+i*4.7); doc.setFont('helvetica','bold'); doc.setTextColor(...PC.ink); doc.text(String(v||'—').slice(0, 44), x+25, y+i*4.7); });
    kv(info, M, 33); kv(day, 100, 33);
    [['Ciak',c.all,PC.blue],['Buone',c.ok,PC.ok],['Riserve',c.hold,PC.hold],['Inquadrature',setups,PC.violet],['Scarti',c.ng,PC.ng],['Girato',fmtLong(sumDur(ts)),PC.slate]]
      .forEach(([k,v,col],i) => pdfKpi(doc, 190 + (i%3)*32.3, 30 + Math.floor(i/3)*16.5, 30, k, v, col));
    doc.setTextColor(20);
    const body = ts.map(t => [t.time||'', t.scene, t.shot, t.take, camLabel(t), t.card||'', clipLabel(t), t.tc||'', fmtDur(t.dur), setupLine(t), isVoid(t) ? 'A vuoto' : (t.rating?R[t.rating].l:'—') + (t.fav?' *':''), (t.tags||[]).join(', '), (t.notes||'') + (t.audio?.length ? `${t.notes?' · ':''}[${t.audio.length} nota vocale]` : '')]);
    doc.autoTable({...PDF_TBL,
      startY: 66, margin:{left:M, right:M},
      head:[['Ora','Sc.','Inq.','Take','Cam','Card','Clip','TC','Durata','Setup','Valutazione','Tag','Note']],
      body: body.length ? body : [['','','','','','','','','','','','','Nessun ciak registrato']],
      columnStyles:{0:{cellWidth:12, cellPadding:{top:1.8, bottom:1.8, left:3, right:1}},1:{cellWidth:10,fontStyle:'bold'},2:{cellWidth:10,fontStyle:'bold'},3:{cellWidth:10,fontStyle:'bold'},4:{cellWidth:11},5:{cellWidth:14},6:{cellWidth:19},7:{cellWidth:21},8:{cellWidth:12},9:{cellWidth:36},10:{cellWidth:19,fontStyle:'bold'},11:{cellWidth:24},12:{cellWidth:'auto'}},
      didParseCell: h => { if (h.section === 'body' && h.column.index === 10) { const r = ts[h.row.index]?.rating; if (RCOL[r]) { h.cell.styles.fillColor = tint(RCOL[r], .82); h.cell.styles.textColor = deep(RCOL[r]); } } },
      didDrawCell: h => { if (h.section === 'body' && h.column.index === 0) rateStrip(doc, h.cell, ts[h.row.index]?.rating); }
    });
    // selection
    const sel = new Map();
    ts.filter(t => t.rating === 'ok' || t.rating === 'hold' || t.fav).forEach(t => { const k = `Sc. ${t.scene} / Inq. ${t.shot}`; if (!sel.has(k)) sel.set(k, {ok:[], hold:[]}); sel.get(k)[t.rating==='hold'?'hold':'ok'].push((t.fav?'* ':'')+'T'+t.take+(t.cam?' ('+camLabel(t)+')':'')+(clipLabel(t)?' '+clipLabel(t):'')); });
    if (sel.size) {
      doc.autoTable({...PDF_TBL,
        startY: doc.lastAutoTable.finalY + 7, margin:{left:M, right:M},
        head:[['Selezione per il montaggio','Buone','Riserve']],
        body:[...sel.keys()].sort(natCmp).map(k => [k, sel.get(k).ok.join(', '), sel.get(k).hold.join(', ')]),
        columnStyles:{0:{cellWidth:60, fontStyle:'bold'}, 1:{textColor:deep(PC.ok), fontStyle:'bold'}, 2:{textColor:deep(PC.hold)}},
        didParseCell: h => { if (h.section === 'head' && h.column.index) h.cell.styles.fillColor = h.column.index === 1 ? PC.ok : PC.hold; }
      });
    }
    { const pr = progress(p, d), y0 = doc.lastAutoTable.finalY + 7; doc.autoTable({...PDF_TBL,
        startY: y0, margin:{left:M, right:M}, tableWidth: 150,
        head:[['Avanzamento', ...PROG_HEAD.slice(1)]], body: pr.rows,
        foot:[[{content: ['Completate oggi: ' + (pr.doneToday.map(sc => sc.num).join(', ') || '—'), 'Parziali: ' + (pr.partial.map(sc => sc.num).join(', ') || '—')].join('   ·   '), colSpan:5}]],
        styles:{...PDF_TBL.styles, halign:'center'}, headStyles:{...PDF_TBL.headStyles, fillColor:PC.blue}, footStyles:{fillColor:tint(PC.blue, .9), textColor:[20,20,20], fontStyle:'normal', halign:'left'},
        columnStyles:{0:{halign:'left', fontStyle:'bold', cellWidth:40}, 2:{fontStyle:'bold', textColor:deep(PC.ok)}} });
      // scenes done, as a bar next to the table
      const done = +pr.rows[0][3] || 0, tot = done + (+pr.rows[0][4] || 0), bx = M + 160, bw = W - M - bx;
      if (tot) { pdfTitle(doc, bx, y0 + 4, `${done}/${tot} scene`, PC.ok);
        doc.setFillColor(...tint(PC.ok, .85)); doc.roundedRect(bx, y0 + 8, bw, 5, 2.5, 2.5, 'F');
        doc.setFillColor(...PC.ok); if (done) doc.roundedRect(bx, y0 + 8, Math.max(5, bw * done / tot), 5, 2.5, 2.5, 'F');
        doc.setFontSize(8); doc.setFont('helvetica','bold'); doc.setTextColor(...deep(PC.ok)); doc.text(`${Math.round(done / tot * 100)}%`, bx + bw, y0 + 18, {align:'right'}); doc.setTextColor(20); } }
    if (d.notes) {
      let y = doc.lastAutoTable.finalY + 8; const lines = doc.splitTextToSize(d.notes, W - 2*M - 6);
      if (y + 10 + lines.length*4 > 196) { doc.addPage(); y = 16; }
      pdfTitle(doc, M, y, 'Note di giornata', PC.violet); doc.setFillColor(...tint(PC.violet, .92)); doc.roundedRect(M, y + 2.5, W - 2*M, lines.length * 4 + 5, 2, 2, 'F');
      doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(...PC.ink); doc.text(lines, M + 3, y + 7);
    }
    // continuity photos
    const withPh = ts.filter(t => t.photos?.length);
    if (withPh.length) {
      doc.addPage(); pdfBand(doc, W, 'RAPPORTO DI EDIZIONE', `Foto di continuity · Giornata ${d.n}`, p.title);
      const cw = 64, gap = 5.3; let col = 0, x = M, y = 33, rowH = 0;
      for (const t of withPh) for (const pid of t.photos) {
        const src = await idb.get(pid).catch(() => null); if (!src) continue;
        const [iw, ih] = await imgSize(src); const h = Math.min(cw * ih/iw, 80);
        const wImg = h * iw/ih;
        if (y + h + 8 > 196) { doc.addPage(); y = 16; col = 0; x = M; rowH = 0; }
        doc.addImage(src, 'JPEG', x, y, wImg, h); doc.setDrawColor(...(RCOL[t.rating] || PC.line)); doc.setLineWidth(.6); doc.roundedRect(x, y, wImg, h, 1, 1, 'S');
        doc.setFillColor(...(RCOL[t.rating] || PC.mute)); doc.circle(x + 1.3, y + h + 3, 1.2, 'F');
        doc.setFontSize(8); doc.setFont('helvetica','bold'); doc.setTextColor(...PC.ink); doc.text(`${slateCode(t)}${t.rating?' · '+R[t.rating].l:''}`, x + 3.6, y + h + 4);
        rowH = Math.max(rowH, h + 8); col++; x += cw + gap;
        if (col === 4) { col = 0; x = M; y += rowH + 2; rowH = 0; }
      }
    }
  }
  if (firstPage) { toast('Nessun ciak da esportare'); return null; }
  const dayScenes = new Set(p.takes.filter(t => days.some(d => d.id === t.dayId)).map(t => String(t.scene)));
  await pdfContinuity(doc, p, [...p.scenes].sort((a,b)=>natCmp(a.num,b.num)).filter(s => all || dayScenes.has(String(s.num))), W, M);
  pdfFoot(doc, W, 210, M, `${p.title} · Note di edizione · generato il ${new Date().toLocaleString(loc())}`);
  const name = `${safeName(p.title)}_edizione_${all ? 'completo' : 'G'+D().n+'_'+D().date}.pdf`;
  if (asBlob) return {blob: doc.output('blob'), name};
  deliver(doc.output('blob'), name);
}

// le tabelle dell'edizione: le usa l'Excel (SheetJS) e anche Word, Markdown e CSV (CinemaExport), così hanno gli stessi dati
function editionSheets(p) {
  const sorted = [...p.takes].sort((a,b) => natCmp(dayOf(p,a.dayId)?.date||'', dayOf(p,b.dayId)?.date||'') || byTime(a,b));
  const row = t => { const d = dayOf(p, t.dayId) || {}; return {'Giornata':d.n, 'Data':d.date, 'Ora':t.time, 'Scena':t.scene, 'Inquadratura':t.shot, 'Take':isNaN(+t.take)?t.take:+t.take, 'Camera':camLabel(t), 'Modello camera':t.body||'', 'Card/Roll':camsOf(t).length > 1 ? camsOf(t).map(c => c + ' ' + cardFor(t, c)).join(' · ') : t.card, 'Clip':clipLabel(t), 'Timecode':t.tc, 'Durata':fmtDur(t.dur), 'Durata (s)':t.dur ?? '', 'Obiettivo':t.lens, 'Tipo':t.size||'', 'Movimento':t.move||'', 'Diaframma':t.stop||'', 'ISO':t.iso||'', 'Otturatore':t.shutter||'', 'WB':t.wb||'', 'FPS':t.fps||'', 'ND interno':t.nd||'', 'Filtri':t.filter||'', 'Supporto':t.rig||'', 'Angolazione':t.angle||'', 'Profilo':t.look||'', 'Codec':t.codec||'', 'Risoluzione':t.res||'', 'Formato':t.aspect||'', 'Audio':t.sound||'', 'Valutazione':isVoid(t)?'Clip a vuoto':t.rating?R[t.rating].l:'', 'Scelta regia':t.fav?'★':'', 'Tag':(t.tags||[]).join(', '), 'Note':t.notes, 'Foto':t.photos?.length||0}; };
  const sheets = [], add = (rows, name, widths) => sheets.push({name: tr(name), objs: rows.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [tr(k), tr(v)]))), widths});
  const cw = [9,11,7,7,12,6,8,22,10,12,13,8,10,22,14,12,9,7,10,7,6,12,10,12,12,12,18,10,8,11,12,7,24,48,6];
  add(sorted.map(row), 'Ciak', cw);
  add(sorted.filter(t => t.rating === 'ok').map(row), 'Buone', cw);
  add(sorted.filter(t => t.rating === 'hold').map(row), 'Riserve', cw);
  add([...p.scenes].sort((a,b)=>natCmp(a.num,b.num)).map(s => { const ts = p.takes.filter(t => String(t.scene) === String(s.num)); const c = rateCounts(ts);
    const k = s.cont || {}; return {'Scena':s.num, 'Int/Est':s.ie, 'Momento':s.dn, 'Set':s.set, 'Pagine':s.pages, 'Durata stimata':fmtDur(s.est), 'Descrizione':s.desc, 'Ciak':c.all, 'Buone':c.ok, 'Riserve':c.hold, 'Scarti':c.ng, 'Completata':s.done?'Sì':'No', 'Personaggi':k.cast||'', 'Costumi':k.costumi||'', 'Trucco e capelli':k.trucco||'', 'Oggetti di scena':k.oggetti||'', 'Scenografia':k.scenografia||'', 'Note di raccordo':k.note||'', 'Foto raccordo':(s.photos||[]).length}; }), 'Scene', [8,9,11,20,9,10,40,7,7,8,7,11,20,24,24,24,24,36,8]);
  add(p.days.map(d => { const ts = p.takes.filter(t => t.dayId === d.id); const c = rateCounts(ts);
    return {'Giornata':d.n, 'Data':d.date, 'Location':d.location, 'Convocazione':d.call, 'Primo ciak':d.first, 'Inizio pausa':d.lunchIn, 'Fine pausa':d.lunchOut, 'Fine riprese':d.wrap, 'Ciak':c.all, 'Buone':c.ok, 'Riserve':c.hold, 'Scarti':c.ng, 'Inquadrature':new Set(ts.map(t=>t.scene+'/'+t.shot)).size, 'Girato':fmtLong(sumDur(ts)), 'Note':d.notes}; }), 'Giornate', [9,11,20,12,10,11,10,11,6,7,8,7,12,10,48]);
  sheets.push({name: tr('Progetto'), aoa: [['Progetto',p.title],['Cliente',p.client],['Produzione',p.production],['Regia',p.director],['DoP',p.dop],['Segretaria di edizione',p.supervisor],['Camera / formato',p.format],['FPS',p.fps],['Esportato',new Date().toLocaleString(loc())]].map(r => r.map(tr)), widths: [24, 40]});
  return sheets;
}
// in forma [intestazione, righe…] per CinemaExport; il foglio Progetto è già campo/valore
const editionTables = p => editionSheets(p).map(s => ({name: s.name, rows: s.aoa || (s.objs.length ? [Object.keys(s.objs[0]), ...s.objs.map(o => Object.values(o))] : [])}));

async function exportXLSX() {
  toast('Preparo il file Excel…');
  try { await loadScript('vendor/xlsx.full.min.js'); } catch (e) { toast('Libreria Excel non disponibile'); return; }
  const p = P(), X = window.XLSX, wb = X.utils.book_new();
  for (const s of editionSheets(p)) {
    if (s.aoa) { const info = X.utils.aoa_to_sheet(s.aoa); info['!cols'] = s.widths.map(w => ({wch:w})); X.utils.book_append_sheet(wb, info, s.name); continue; }
    const ws = X.utils.json_to_sheet(s.objs.length ? s.objs : [{}]); if (s.widths) ws['!cols'] = s.widths.map(w => ({wch:w})); if (s.objs.length) ws['!autofilter'] = {ref: ws['!ref']}; X.utils.book_append_sheet(wb, ws, s.name);
  }
  const out = X.write(wb, {bookType:'xlsx', type:'array'});
  deliver(new Blob([out], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), `${safeName(p.title)}_edizione.xlsx`);
}
// Word, Markdown e CSV dalle stesse tabelle, col modulo condiviso ../assets/export.js
function exportDoc(kind) {
  if (!self.CinemaExport) { toast('Libreria di export non disponibile'); return; }
  const p = P(), all = editionTables(p), tabs = all.filter(t => t.rows.length > 1), base = `${safeName(p.title)}_edizione`, title = p.title || tr('Progetto');
  if (kind === 'docx') deliver(new Blob([CinemaExport.docx(title, tabs)], {type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}), base + '.docx');
  else if (kind === 'md') deliver(new Blob([CinemaExport.md(title, tabs)], {type:'text/markdown'}), base + '.md');
  else if (all[0].rows.length > 1) deliver(new Blob([CinemaExport.csv(all[0].rows)], {type:'text/csv'}), base + '.csv'); // tutti i ciak
  else toast('Nessun ciak da esportare');
}

async function backup(asBlob = false) {
  const p = P(), photos = {};
  const toURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(b); });
  for (const pid of [...p.takes.flatMap(t => t.photos||[]), ...(p.trash||[]).flatMap(t => t.photos||[]), ...p.scenes.flatMap(s => s.photos||[])]) { const v = await idb.get(pid).catch(()=>null); if (v) photos[pid] = v; }
  for (const m of [...p.takes.flatMap(t => t.audio||[]), ...(p.trash||[]).flatMap(t => t.audio||[]), ...p.scenes.flatMap(s => s.audio||[]), ...(p.slate.audio||[])]) { const v = await idb.get(m.id).catch(()=>null); if (v) photos[m.id] = typeof v === 'string' ? v : await toURL(v); }
  const blob = new Blob([JSON.stringify({app:'ciak', v:1, exported:new Date().toISOString(), project:p, photos})], {type:'application/json'});
  const name = `${safeName(p.title)}_backup_${localDate()}.json`;
  if (asBlob) return {blob, name};
  if (await deliver(blob, name)) { p.backupAt = Date.now(); save(); render(); }
}
async function importBackup(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (data.app !== 'ciak' || !data.project || !Array.isArray(data.project.takes)) throw new Error('fmt');
    const pr = data.project; migrate(pr); const i = S.projects.findIndex(x => x.id === pr.id);
    if (i >= 0 && !(await ask(`“${pr.title}” esiste già su questo telefono. Sostituirlo con il backup?`, 'Sostituisci'))) return;
    for (const [k, v] of Object.entries(data.photos || {})) { if (typeof v !== 'string') continue; if (v.startsWith('data:image/')) await idb.set(k, v); else if (v.startsWith('data:audio/')) await idb.set(k, await (await fetch(v)).blob()); }
    if (i >= 0) S.projects[i] = pr; else S.projects.push(pr);
    toast('Progetto importato'); openProject(pr.id);
  } catch (x) { toast('File di backup non valido'); }
}

/* ---------- camera & setup sheet: tap a tile, pick or type a value ---------- */
const shortBody = v => String(v).replace(/^(ARRI|RED|Sony|Canon|Blackmagic|Panasonic LUMIX|Panasonic|Nikon|Fujifilm|DJI)\s+/, '');
const CAM_GROUPS = [
  ['Camera', [['body','Modello','Camera'],['lens','Ottica'],['card','Card']]],
  ['Esposizione', [['stop','Diaframma'],['iso','ISO'],['shutter','Otturatore'],['wb','WB'],['fps','FPS'],['nd','ND interno'],['filter','Filtri']]],
  ['Inquadratura', [['size','Tipo'],['move','Movimento'],['rig','Supporto'],['angle','Angolazione']]],
  ['Registrazione', [['res','Risoluzione'],['aspect','Formato di ripresa','Formato'],['codec','Codec'],['look','Profilo'],['sound','Audio (file / roll)','Audio']]]
];
// these open their own page (catalogue, multi-select, free text); the rest scroll inline in the sheet
const PAGE_KEYS = ['body','lens','filter','sound'];
const CAM_LABEL = Object.fromEntries(CAM_GROUPS.flatMap(g => g[1]).map(([k, l]) => [k, l]));
CAM_LABEL.cam = 'Camera';
const CAM_FMT = {stop:v => 'T' + v, wb:v => v + 'K', body:shortBody};
const camFmt = (k, v) => v ? (CAM_FMT[k] || String)(v) : '';
// keys copied to sibling takes with "apply to the whole shot" (card and audio change take by take)
const SHOT_KEYS = ['cam','cams','body','lens', ...SETUP_KEYS.filter(k => k !== 'sound')];
function camOptions(k, o) {
  if (k === 'card') { const c = String(o.cam||'A').trim().toUpperCase() || 'A', cur = String(o.card||'').trim();
    const m = /^([A-Z]*)(\d+)$/i.exec(cur), pre = m ? m[1] : c, w = m ? m[2].length : 3, n = m ? +m[2] : 0;
    // rolls 1…999 (A001…A999); other names (e.g. with suffixes) still go through ✎
    const list = Array.from({length: Math.max(999, n)}, (_, i) => pre + String(i + 1).padStart(w, '0'));
    return cur && !list.includes(cur) ? [cur, ...list] : list; }
  const sp = camSpec(o.body);
  if (k === 'nd' && 'nd' in sp) return sp.nd || [];
  if ((k === 'res' || k === 'codec' || k === 'look') && sp[k]) return sp[k];
  if (k === 'fps' && sp.fps) return PRESETS.fps.filter(v => +v <= sp.fps);
  return {body:S.bodies, lens:S.lenses, size:SIZES, move:MOVES, rig:RIGS, angle:ANGLES, sound:[]}[k] || PRESETS[k] || [];
}
// after a body change: clear values the new body can't record; returns the cleared labels
function fitToBody(o) {
  const gone = ['nd','res','codec','look','fps'].filter(k => { const vs = camOptions(k, o); return o[k] && (k === 'nd' ? camSpec(o.body).nd === false : vs.length) && !vs.includes(o[k]); });
  gone.forEach(k => o[k] = ''); return gone.map(k => CAM_LABEL[k]);
}
const camSummary = o => [camsOf(o).length && 'Cam ' + camLabel(o), o.body && shortBody(o.body), o.card, o.lens, o.stop && 'T' + o.stop, o.iso && 'ISO ' + o.iso, o.shutter, o.wb && o.wb + 'K', o.fps && o.fps + 'fps', o.nd && o.nd !== 'Clear' && 'ND ' + o.nd, o.filter, o.look, o.size, o.move].filter(Boolean).join(' · ');

/* o = object being edited (live slate, or a take copy); opt.back = return to the caller (take editor) instead of the Ciak view */
function camSheet(o = P().slate, opt = {}) {
  const live = !opt.back, again = () => camSheet(o, opt), sp = camSpec(o.body), nat = BASE_ISO[o.body] || [];
  if (sp.nd === false && o.nd) { o.nd = ''; if (live) save(); }
  const strip = k => { const vs = camOptions(k, o); return o[k] && !vs.includes(o[k]) ? [o[k], ...vs] : vs; };
  const tile = ([k, l, short]) => { l = short || l;
    if (k === 'nd' && sp.nd === false) return `<div class="cfield" data-nil><span>${esc(l)}</span><b class="noarr">Non presente · usa i Filtri</b></div>`;
    if (PAGE_KEYS.includes(k)) return `<button type="button" class="cfield" ${o[k] ? '' : 'data-nil'} data-a="pick" data-k="${k}"><span>${esc(l)}</span><b>${esc(camFmt(k, o[k]) || '—')}</b></button>`;
    return `<div class="cfield cdl" data-k="${k}"><span>${esc(l)}</span><div class="cdial" data-k="${k}">${['', ...strip(k)].map(v => `<div class="di ${k === 'iso' && nat.includes(v) ? 'nat' : ''}" data-v="${esc(v)}">${esc(v ? camFmt(k, v) : '—')}</div>`).join('')}</div>
      <button type="button" class="cmore" data-a="pick" data-k="${k}" aria-label="Scrivi a mano">✎</button></div>`; };
  const gsum = fs => fs.map(([k]) => camFmt(k, o[k])).filter(Boolean).join(' · ') || 'Niente impostato';
  const open = S.camOpen || {};
  openDlg(`<div class="dhead slim"><div class="dh"><h2>${esc(opt.title || 'Camera e setup')}</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p class="csum">${esc(camSummary(o) || 'Scorri un valore per sceglierlo')}</p></div>
    <div class="camsrow"><span>Camere</span><div class="dtags camsel">${camChips(o, 'camtd')}</div></div>
    ${CAM_GROUPS.map(([g, fs], i) => i < 2 ? `<h3 class="cgh">${esc(g)}</h3><div class="clist">${fs.map(tile).join('')}</div>`
      : `<details class="cgrp" data-g="${i}" ${open[i] ? 'open' : ''}><summary><span>${esc(g)}</span><em>${esc(gsum(fs))}</em></summary><div class="clist">${fs.map(tile).join('')}</div></details>`).join('')}
    ${o.body && !sp.res ? `<p class="whint">Per ${esc(shortBody(o.body))} non ho le specifiche: vedi tutti i valori.</p>` : ''}
    ${opt.shotCount ? `<label class="applyall"><input type="checkbox" data-a="all" ${opt.all() ? 'checked' : ''}><span>Applica camera, ottica e setup anche ${opt.shotCount === 1 ? 'all’altro take' : `agli altri <b>${opt.shotCount}</b> take`} di questa inquadratura</span></label>` : ''}
    <p class="whint">${esc(opt.hint || (live ? 'I valori restano per i prossimi ciak finché non li cambi.' : 'Le modifiche valgono quando premi Salva nel ciak.'))}</p>
    <div class="dact"><button type="button" class="linkdel" data-a="clr">Svuota tutto…</button><button type="button" class="btn pri" data-a="close">Fatto</button></div>`,
  async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'close') { if (opt.back) opt.back(); else { closeDlg(); vCiak(); } return; }
    if (a === 'pick') { pickField(o, b.dataset.k, again, live); return; }
    if (a === 'all') { opt.setAll(b.checked); return; }
    // own action name: the sheet re-renders before the click reaches the page-level handler
    if (a === 'camtd') { if (toggleCam(o, b.dataset.v)) { if (live) save(); buzz(8); again(); } else toast('Almeno una camera deve girare'); return; }
    if (a === 'clr') { if (!(await ask('Svuotare modello, ottica, esposizione, inquadratura e formato? Camera e card restano.', 'Svuota'))) { again(); return; }
      CAM_GROUPS.flatMap(g => g[1]).forEach(([k]) => { if (k !== 'cam' && k !== 'card') o[k] = ''; }); if (live) save(); again(); }
  });
  dform.onsubmit = e => e.preventDefault();
  // dials measure themselves, so a folded group sets its dials up when first opened
  const initDials = root => root.querySelectorAll('.cdial:not([data-on])').forEach(el => { if (!el.clientHeight) return; el.dataset.on = 1;
    dial(el, o[el.dataset.k] || '', v => { const k = el.dataset.k; o[k] = v; pushRecent(k, v); if (live) save();
      dform.querySelector('.csum').textContent = camSummary(o) || 'Scorri un valore per sceglierlo';
      const d = el.closest('details'); if (d) d.querySelector('em').textContent = gsum(CAM_GROUPS[d.dataset.g][1]); }); });
  initDials(dform);
  dform.querySelectorAll('details.cgrp').forEach(d => d.addEventListener('toggle', () => { (S.camOpen = S.camOpen || {})[d.dataset.g] = d.open; save(); if (d.open) initDials(d); }));
  if (live) dlg.addEventListener('close', () => { if (S.view === 'project' && S.tab === 'ciak') vCiak(); }, {once:true});
}
const FIELD_ORDER = CAM_GROUPS.flatMap(g => g[1].map(f => f[0]));
// catalog as [value, search text] so "zeiss 50", "fx6", "24 70" all match
const CATALOG = {
  body: GEAR.bodies.flatMap(g => g.items.map(x => [x, (g.brand + ' ' + x).toLowerCase()])),
  lens: GEAR.lenses.flatMap(g => g.sets.flatMap(s => s.items.map(x => [x, (g.brand + ' ' + s.name + ' ' + x).toLowerCase()])))
};
const pushRecent = (k, v) => { if (!v) return; S.recent = S.recent || {}; const r = (S.recent[k] || []).filter(x => x !== v); r.unshift(v); S.recent[k] = r.slice(0, 8); };
/* ---------- scroll wheels (iOS-style picker): the row under the centre band is the choice ---------- */
const WH = 44;
// one-value drum. Locked by default so a page scroll passes over it: a tap (or Enter) opens it, scroll or arrows pick, it locks again by itself
let liveDial = null;
const lockDial = () => { const d = liveDial; liveDial = null; d?.lock(); };
document.addEventListener('pointerdown', e => { if (liveDial && !liveDial.el.contains(e.target)) lockDial(); }, true);
function dial(el, sel, onPick, label) {
  const items = [...el.querySelectorAll('.di')], mid = x => x.offsetTop + x.offsetHeight / 2;
  let cur = items.find(x => x.dataset.v === sel) || items[0], t = 0, idle = 0, live = false;
  const mark = () => { items.forEach(x => x.classList.toggle('on', x === cur)); el.setAttribute('aria-valuetext', cur.textContent); };
  const centre = smooth => el.scrollTo({top: mid(cur) - el.clientHeight / 2, behavior: smooth ? 'smooth' : 'auto'});
  const pick = x => { if (x === cur) return; const old = cur.dataset.v; cur = x; mark(); buzz(4); onPick(x.dataset.v, old); };
  const self = {el, lock() { live = false; clearTimeout(idle); el.classList.replace('live', 'lock'); el.setAttribute('aria-expanded', 'false'); requestAnimationFrame(() => centre()); }};
  const rest = () => { clearTimeout(idle); idle = setTimeout(() => { if (liveDial === self) lockDial(); }, 2500); };
  const open = () => { lockDial(); live = true; liveDial = self; el.classList.replace('lock', 'live'); el.setAttribute('aria-expanded', 'true'); requestAnimationFrame(() => centre()); rest(); };
  el.classList.add('lock'); el.tabIndex = 0; el.setAttribute('role', 'spinbutton'); el.setAttribute('aria-expanded', 'false');
  el.setAttribute('aria-label', label || el.closest('.cfield')?.querySelector('span')?.textContent || 'Valore');
  mark(); centre(); requestAnimationFrame(() => centre());
  el.addEventListener('click', e => { if (!live) { open(); return; } const x = e.target.closest('.di'); if (x && x !== cur) { pick(x); centre(true); } rest(); });
  el.addEventListener('keydown', e => { const d = {ArrowUp: -1, ArrowDown: 1}[e.key];
    if (d) { e.preventDefault(); pick(items[Math.max(0, Math.min(items.length - 1, items.indexOf(cur) + d))]); centre(); if (live) rest(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); live ? lockDial() : open(); }
    else if (e.key === 'Escape' && live) { e.preventDefault(); lockDial(); } });
  el.addEventListener('scroll', () => { if (!live) return; rest(); clearTimeout(t); t = setTimeout(() => {
    if (!live || !el.isConnected || !el.clientHeight || !el.offsetParent) return; // a hidden or closed drum resets its scroll: not a choice
    const c = el.scrollTop + el.clientHeight / 2; pick(items.reduce((a, b) => Math.abs(mid(b) - c) < Math.abs(mid(a) - c) ? b : a)); }, 110); }, {passive:true});
}
function wheel(el, items, sel, fmt, onPick, cls) {
  let cur = -1, t = 0;
  const draw = (list, s) => { items = list; el.innerHTML = list.map((v, i) => `<div class="wi ${cls ? cls(v) : ''}" data-i="${i}">${esc(fmt(v))}</div>`).join('');
    cur = Math.max(0, list.indexOf(s)); el.scrollTop = cur * WH; mark(); };
  const mark = () => el.querySelectorAll('.wi').forEach((x, i) => x.classList.toggle('on', i === cur));
  el.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / WH))); if (i === cur) return; cur = i; mark(); buzz(4); onPick(items[i], i); }, 90); }, {passive:true});
  el.addEventListener('click', e => { const x = e.target.closest('.wi'); if (x) el.scrollTo({top: +x.dataset.i * WH, behavior:'smooth'}); });
  draw(items, sel);
  return {draw, get: () => items[cur]};
}
const EXPO = ['stop', 'iso', 'shutter', 'wb', 'fps'];
// exposure on five wheels side by side; every change is saved at once
function expoWheels(o, back, live) {
  const nat = bodyHints(o.body).iso || [];
  openDlg(`<div class="dh"><button type="button" class="x" data-a="back" aria-label="Indietro">‹</button><h2 style="flex:1">Esposizione</h2><button type="button" class="btn sm" data-a="nextf">${esc(CAM_LABEL.nd)} ›</button></div>
    <p class="csum" id="exSum"></p>
    <div class="wheels">${EXPO.map(k => `<div class="wcol"><button type="button" class="wlab" data-a="type" data-k="${k}" aria-label="Scrivi ${esc(CAM_LABEL[k])}">${({stop:'T-stop', shutter:'Shutter'})[k] || CAM_LABEL[k]} ✎</button><div class="wheel" data-k="${k}"></div></div>`).join('')}</div>
    <p class="note">Scorri i rulli: il valore al centro è salvato subito. Tocca il nome di un rullo per scrivere un valore che non c’è.${nat.length ? ' Il punto segna l’ISO nativo.' : ''}</p>
    <div class="dact"><button type="button" class="btn" data-a="none">Svuota</button><button type="button" class="btn pri" data-a="back">Fatto</button></div>`,
  e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, again = () => expoWheels(o, back, live);
    if (a === 'back') back();
    if (a === 'nextf') pickField(o, 'nd', back, live);
    if (a === 'type') pickField(o, b.dataset.k, again, live);
    if (a === 'none') { EXPO.forEach(k => o[k] = ''); if (live) save(); again(); } });
  const sum = () => { $('#exSum').textContent = EXPO.map(k => camFmt(k, o[k])).filter(Boolean).join(' · ') || 'Nessun valore'; };
  EXPO.forEach(k => { const list = ['', ...new Set([...(PRESETS[k] || []), o[k]].filter(Boolean))];
    wheel(dform.querySelector(`.wheel[data-k=${k}]`), list, o[k] || '', v => v ? camFmt(k, v) : '—', v => { o[k] = v; pushRecent(k, v); if (live) save(); sum(); }, k === 'iso' ? v => nat.includes(v) ? 'nat' : '' : null); });
  sum();
}
// lens: Marca → Serie → Ottica; body: Marca → Modello
function gearWheels(k, cur, onUse) {
  const box = dform.querySelector('#gw'); if (!box) return;
  const lens = k === 'lens', brands = lens ? GEAR.lenses : GEAR.bodies, setsOf = g => lens ? g.sets : [{name:'', items:g.items}];
  let bi = 0, si = 0, ii = 0; brands.forEach((g, b) => setsOf(g).forEach((s, x) => { const i = s.items.indexOf(cur); if (i >= 0) { bi = b; si = x; ii = i; } }));
  // shorter rows: drop the words every item of the set starts with ("Cooke S7/i 50mm T2" → "50mm T2")
  const short = items => { const w = items.map(x => x.split(' ')); let n = 0; while (items.length > 1 && w.every(x => x.length > n + 1 && x[n] === w[0][n])) n++; return x => n ? x.split(' ').slice(n).join(' ') : x; };
  box.innerHTML = `<div class="wheels ${lens ? 'w3' : 'w2'}"><div class="wcol"><span class="wlab">Marca</span><div class="wheel" data-w="b"></div></div>${lens ? `<div class="wcol"><span class="wlab">Serie</span><div class="wheel" data-w="s"></div></div>` : ''}<div class="wcol"><span class="wlab">${lens ? 'Ottica' : 'Modello'}</span><div class="wheel" data-w="i"></div></div></div>
    <button type="button" class="btn pri big gwuse" data-a="gwuse"></button>`;
  const btn = box.querySelector('.gwuse'), show = () => { btn.textContent = 'Usa ' + (wi.get() || ''); btn.dataset.v = wi.get() || ''; };
  const set = () => setsOf(brands[bi])[si];
  let lab = short(set().items);
  const wi = wheel(box.querySelector('[data-w=i]'), set().items, set().items[ii], v => lab(v), show);
  const items = () => { lab = short(set().items); wi.draw(set().items, set().items[0]); show(); };
  const ws = lens && wheel(box.querySelector('[data-w=s]'), brands[bi].sets.map(s => s.name), set().name, String, (v, i) => { si = i; items(); });
  wheel(box.querySelector('[data-w=b]'), brands.map(g => g.brand), brands[bi].brand, String, (v, i) => { bi = i; si = 0; if (ws) ws.draw(brands[bi].sets.map(s => s.name), set().name); items(); });
  show();
  btn.onclick = () => onUse(btn.dataset.v);
}
function pickField(o, k, back, live) {
  const label = CAM_LABEL[k], multi = k === 'filter', gear = k === 'lens' ? 'lenses' : k === 'body' ? 'bodies' : '';
  const cur = () => multi ? String(o.filter||'').split(' + ').filter(Boolean) : [o[k]].filter(Boolean);
  const set = v => { o[k] = v; if (gear && v && CATALOG[k].some(c => c[0] === v) && !(S[gear] = S[gear] || []).includes(v)) S[gear].push(v);
    if (k === 'body') { const gone = fitToBody(o); if (gone.length) toast(`Non compatibili con questa camera, azzerati: ${gone.join(', ')}`); }
    if (!multi) pushRecent(k, v); if (live || gear) save(); buzz(8); };
  const next = FIELD_ORDER[FIELD_ORDER.indexOf(k) + 1];
  const chip = v => `<button type="button" class="chip ${cur().includes(v) ? 'on' : ''}" data-a="v" data-v="${esc(v)}">${esc(camFmt(k, v))}</button>`;
  const sec = (t, vs, cls = '') => vs.length ? `<div class="psec">${esc(t)}</div><div class="dtags pgrid ${cls}">${vs.map(chip).join('')}</div>` : '';
  const recent = () => ((S.recent || {})[k] || []).filter(v => !cur().includes(v));
  const results = q => {
    q = q.trim().toLowerCase();
    if (gear) {
      const mine = S[gear] || [];
      if (q) { const tok = q.split(/\s+/).map(t => /^\d/.test(t) ? new RegExp('(^|\\D)' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) : t), hit = s => tok.every(t => typeof t === 'string' ? s.includes(t) : t.test(s));
        const vs = [...new Set([...mine.filter(v => hit(v.toLowerCase())), ...CATALOG[k].filter(c => hit(c[1])).map(c => c[0])])].slice(0, 60);
        return vs.length ? sec(`${vs.length === 60 ? '60+' : vs.length} risultati`, vs, 'long') : `<p class="note">Nessun risultato nel catalogo: premi Usa per scriverlo così.</p>`; }
      return `<div class="psec">Catalogo · scorri ${k === 'lens' ? 'marca, serie e ottica' : 'marca e modello'}</div><div id="gw"></div>`
        + sec(k === 'lens' ? 'Le tue ottiche' : 'Le tue camere', mine.filter(v => !cur().includes(v)), 'long')
        + sec('Usati di recente', recent().filter(v => !mine.includes(v)), 'long');
    }
    const h = bodyHints(o.body)[k] || [], all = (camOptions(k, o) || []).filter(Boolean);
    if (multi && q) { const vs = all.filter(v => v.toLowerCase().includes(q)); return vs.length ? sec(vs.length + ' risultati', vs) : `<p class="note">Nessun filtro così: premi Aggiungi per scriverlo.</p>`; }
    if (multi) { // families, one row per series with only the strengths: tidier than 80 loose chips
      const fam = FILTER_FAMS.map(() => new Map()); all.forEach(v => { const [ser, str] = filterSplit(v), m = fam[filterFam(v)]; m.set(ser, [...(m.get(ser) || []), [v, str]]); });
      const own = [...new Set([...cur(), ...recent()])].filter(v => !all.includes(v) || recent().includes(v));
      return sec('Usati di recente', own) + FILTER_FAMS.map(([t], i) => { const rows = [...fam[i]].filter(([, vs]) => vs.length > 1), solo = [...fam[i]].filter(([, vs]) => vs.length === 1).map(([, vs]) => vs[0][0]);
        return `<div class="psec">${esc(t)}</div>` + rows.map(([ser, vs]) => `<div class="frow"><span>${esc(ser)}</span><div class="dtags">${vs.map(([v, str]) => `<button type="button" class="chip ${cur().includes(v) ? 'on' : ''}" data-a="v" data-v="${esc(v)}">${esc(str)}</button>`).join('')}</div></div>`).join('')
          + (solo.length ? `<div class="dtags fsolo">${solo.map(chip).join('')}</div>` : ''); }).join(''); }
    const hv = h.filter(v => !cur().includes(v)), rv = recent().filter(v => !hv.includes(v));
    const rest = [...new Set([...cur(), ...all])].filter(v => cur().includes(v) || (!hv.includes(v) && !rv.includes(v)));
    return sec((k === 'iso' ? 'ISO nativo · ' : 'Per ') + shortBody(o.body || ''), hv) + sec('Usati di recente', rv) + sec(hv.length || rv.length ? 'Tutti' : '', rest);
  };
  openDlg(`<div class="dh"><button type="button" class="x" data-a="back" aria-label="Indietro">‹</button><h2 style="flex:1">${esc(label)}</h2>${next ? `<button type="button" class="btn sm" data-a="nextf">${esc(CAM_LABEL[next])} ›</button>` : ''}</div>
    <div class="pickin"><input name="v" value="${multi || gear ? '' : esc(o[k]||'')}" placeholder="${gear ? 'Cerca o scrivi: es. ' + (k === 'lens' ? 'zeiss 50, 24-70, signature' : 'fx6, alexa, komodo') : multi ? 'Cerca o scrivi: es. mist, irnd, 1/4' : 'Scrivi ' + esc(label.toLowerCase())}" autocomplete="off" autocapitalize="off" enterkeyhint="done"><button type="button" class="btn pri" data-a="use">${multi ? 'Aggiungi' : 'Usa'}</button></div>
    <div id="pres">${results('')}</div>
    ${gear ? `<p class="note" style="margin-bottom:18px"><button type="button" class="linkbtn" data-a="gear">Gestisci ${k === 'lens' ? 'le tue ottiche' : 'le tue camere'} ›</button></p>` : ''}
    <div class="dact"><button type="button" class="btn" data-a="none">Nessun valore</button><button type="button" class="btn ${multi ? 'pri' : ''}" data-a="back">${multi ? 'Fatto' : 'Annulla'}</button></div>`,
  e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'back') back();
    if (a === 'nextf') EXPO.includes(next) ? expoWheels(o, back, live) : pickField(o, next, back, live);
    if (a === 'none') { set(''); back(); }
    if (a === 'gear') gearMgr(gear, () => pickField(o, k, back, live));
    if (a === 'v') { const v = b.dataset.v;
      if (!multi) { set(v); back(); return; }
      const c = cur(); set((c.includes(v) ? c.filter(x => x !== v) : [...c, v]).join(' + ')); if (!c.includes(v)) pushRecent(k, v); dform.querySelectorAll('[data-a=v]').forEach(x => x.dataset.v === v && x.classList.toggle('on', cur().includes(v))); }
    if (a === 'use') { const v = String(new FormData(dform).get('v')||'').trim();
      if (!multi) { set(v); back(); return; }
      if (v && !cur().includes(v)) { set([...cur(), v].join(' + ')); pushRecent(k, v); } pickField(o, k, back, live); }
  });
  const inp = dform.querySelector('[name=v]');
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); dform.querySelector('[data-a=use]').click(); } });
  const gw = () => gear && gearWheels(k, o[k] || recent()[0], v => { set(v); back(); });
  if (gear || multi) inp.addEventListener('input', () => { $('#pres').innerHTML = results(inp.value); if (!inp.value.trim()) gw(); });
  gw();
}
function gearMgr(tab = 'lenses', back = () => camSheet()) {
  S.lenses = S.lenses || []; S.bodies = S.bodies || [];
  const openSet = new Set();
  const list = () => tab === 'lenses' ? S.lenses : S.bodies;
  const has = x => list().includes(x);
  const draw = () => {
    const cat = tab === 'lenses'
      ? GEAR.lenses.map(g => `<details class="brand" data-b="${esc(g.brand)}"><summary>${esc(g.brand)}<small>${g.sets.filter(s => s.items.every(has)).length}/${g.sets.length} set</small></summary>
          <div class="dtags">${g.sets.map(s => { const on = s.items.every(has), part = !on && s.items.some(has);
            return `<button type="button" class="chip ${on?'on':''} ${part?'part':''}" data-a="set" data-b="${esc(g.brand)}" data-s="${esc(s.name)}">${on?'✓ ':''}${esc(s.name)} <small>${s.items.length}</small></button>`; }).join('')}</div></details>`).join('')
      : GEAR.bodies.map(g => `<details class="brand" data-b="${esc(g.brand)}"><summary>${esc(g.brand)}<small>${g.items.filter(has).length}/${g.items.length}</small></summary>
          <div class="dtags">${g.items.map(x => `<button type="button" class="chip ${has(x)?'on':''}" data-a="one" data-v="${esc(x)}">${has(x)?'✓ ':''}${esc(x)}</button>`).join('')}</div></details>`).join('');
    openDlg(`<div class="dh"><h2>Il tuo corredo</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <div class="seg" style="margin-bottom:12px"><button type="button" class="${tab==='bodies'?'on':''}" data-a="tab" data-t="bodies">Camere ${S.bodies.length}</button><button type="button" class="${tab==='lenses'?'on':''}" data-a="tab" data-t="lenses">Ottiche ${S.lenses.length}</button></div>
      <p class="note" style="margin:0 0 4px">Tocca ${tab==='lenses'?'un set per aggiungere tutte le sue ottiche':'una camera per aggiungerla'}; tocca di nuovo per toglierla. Vale per tutti i progetti.</p>
      ${cat}
      <div class="row" style="margin-top:14px;flex-wrap:nowrap"><label class="fld" style="flex:1"><span>${tab==='lenses'?'Ottica personalizzata':'Camera personalizzata'}</span><input name="custom" placeholder="${tab==='lenses'?'Es. Sigma 24-70 f/2.8':'Es. Z CAM E2-F6'}"></label><button type="button" class="btn pri" data-a="addl" style="align-self:flex-end">Aggiungi</button></div>
      <h3 style="margin:16px 0 4px">${tab==='lenses'?'Le tue ottiche':'Le tue camere'}</h3>
      <div class="plist">${list().length ? list().map((x,i) => `<div class="pi"><div class="t"><b>${esc(x)}</b></div>
        <button type="button" class="btn sm" data-a="up" data-i="${i}" aria-label="Sposta su" ${i?'':'disabled'}>↑</button><button type="button" class="btn sm danger" data-a="rml" data-i="${i}" aria-label="Rimuovi ${esc(x)}">✕</button></div>`).join('') : '<p class="note">Ancora vuoto.</p>'}</div>
      <div class="dact"><span></span><button type="button" class="btn pri" data-a="close">Fatto</button></div>`,
    e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, L = list();
      if (a === 'close') back();
      if (a === 'tab') { tab = b.dataset.t; draw(); }
      if (a === 'set') { const s = GEAR.lenses.find(g => g.brand === b.dataset.b).sets.find(x => x.name === b.dataset.s);
        if (s.items.every(has)) s.items.forEach(x => L.splice(L.indexOf(x), 1)); else L.push(...s.items.filter(x => !has(x))); save(); keep(); }
      if (a === 'one') { const v = b.dataset.v; has(v) ? L.splice(L.indexOf(v), 1) : L.push(v); save(); keep(); }
      if (a === 'addl') { const v = String(new FormData(dform).get('custom')||'').trim(); if (!v) { toast('Scrivi il nome'); return; } if (!has(v)) L.push(v); save(); keep(); }
      if (a === 'rml') { L.splice(+b.dataset.i, 1); save(); keep(); }
      if (a === 'up') { const i = +b.dataset.i; if (i > 0) { [L[i-1], L[i]] = [L[i], L[i-1]]; save(); keep(); } }
    });
    dform.querySelectorAll('details.brand').forEach(d => { d.open = openSet.has(d.dataset.b); d.addEventListener('toggle', () => d.open ? openSet.add(d.dataset.b) : openSet.delete(d.dataset.b)); });
  };
  const keep = () => { const y = dform.scrollTop; draw(); dform.scrollTop = y; };
  draw();
  dform.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 'custom') { e.preventDefault(); dform.querySelector('[data-a=addl]').click(); } });
}

/* ---------- LTC (SMPTE 12M linear timecode): biphase-mark audio, 80 bits per frame ---------- */
const LTC_SYNC = [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,1];
function ltcBits(h, m, s, f) {
  const b = new Array(80).fill(0), put = (v, at, n) => { for (let i = 0; i < n; i++) b[at + i] = (v >> i) & 1; };
  put(f % 10, 0, 4); put(Math.floor(f / 10), 8, 2); put(s % 10, 16, 4); put(Math.floor(s / 10), 24, 3);
  put(m % 10, 32, 4); put(Math.floor(m / 10), 40, 3); put(h % 10, 48, 4); put(Math.floor(h / 10), 56, 2);
  LTC_SYNC.forEach((v, i) => b[64 + i] = v);
  return b;
}
const ltcRead = b => { const g = (at, n) => { let v = 0; for (let i = 0; i < n; i++) v |= b[at + i] << i; return v; };
  return [g(48,4) + 10*g(56,2), g(32,4) + 10*g(40,3), g(16,4) + 10*g(24,3), g(0,4) + 10*g(8,2)]; };
// writes `frames` consecutive frames starting at frame number F0 (frames since midnight); lvl carries the waveform level across calls
function ltcEncode(F0, frames, fps, sr, lvl = 1, amp = .5) {
  const spb = sr / (fps * 80), n = Math.round(frames * 80 * spb), out = new Float32Array(n);
  let bits = null, cur = -1, half = -1;
  for (let i = 0; i < n; i++) {
    const pos = i / spb, bit = Math.floor(pos), fr = Math.floor(bit / 80);
    if (fr !== cur) { cur = fr; const F = (F0 + fr) % (24 * 3600 * fps); bits = ltcBits(Math.floor(F / fps / 3600), Math.floor(F / fps / 60) % 60, Math.floor(F / fps) % 60, F % fps); }
    const hh = pos - bit < .5 ? 0 : 1, key = bit * 2 + hh;
    if (key !== half) { if (hh === 0 || bits[bit % 80]) lvl = -lvl; half = key; }
    out[i] = lvl * amp;
  }
  return {out, lvl};
}
// streaming decoder: feed samples, get onFrame([h,m,s,f], sampleIndexOfFrameEnd)
function ltcDecoder(fps, sr, onFrame) {
  const T = sr / (fps * 80); let last = 0, run = 0, idx = 0, pendingHalf = false, reg = [], peak = .02;
  return samples => {
    for (let i = 0; i < samples.length; i++, idx++) {
      const v = samples[i]; peak = Math.max(peak * .999, Math.abs(v)); const th = peak * .25;
      const sgn = v > th ? 1 : v < -th ? -1 : last; run++;
      if (sgn !== last && last !== 0) {
        if (run > T * 1.5 || run < T * .3) { pendingHalf = false; reg = []; }
        else if (run < T * .75) { if (pendingHalf) { reg.push(1); pendingHalf = false; } else pendingHalf = true; }
        else { if (pendingHalf) reg = []; pendingHalf = false; reg.push(0); }
        if (reg.length > 80) reg.splice(0, reg.length - 80);
        if (reg.length === 80 && LTC_SYNC.every((x, k) => reg[64 + k] === x)) { const tc = ltcRead(reg);
          if (tc[0] < 24 && tc[1] < 60 && tc[2] < 60 && tc[3] < fps) onFrame(tc, idx); reg = []; }
        run = 0;
      }
      if (sgn) last = sgn;
    }
  };
}

/* ---------- timecode sync: per-camera offset from the phone clock (jam by eye) ---------- */
let tcLiveT = null;
const parseTC = (v, fps) => { const d = String(v||'').replace(/\D/g, ''); if (d.length !== 6 && d.length !== 8) return null;
  const [h, m, s, f = 0] = d.match(/\d\d/g).map(Number); if (h > 23 || m > 59 || s > 59 || f >= fps) return null; return ((h*60 + m)*60 + s)*1000 + f*1000/fps; };
const todMs = t => { const d = new Date(t); return ((d.getHours()*60 + d.getMinutes())*60 + d.getSeconds())*1000 + d.getMilliseconds(); };
const fmtOff = (ms, fps) => { if (!ms) return 'come l’ora del telefono'; const a = Math.abs(ms), f = Math.round(a*fps/1000), z = n => String(n).padStart(2, '0');
  return `${ms < 0 ? '−' : '+'}${z(Math.floor(f/fps/3600))}:${z(Math.floor(f/fps/60)%60)}:${z(Math.floor(f/fps)%60)}:${z(f%fps)} rispetto al telefono`; };
function tcDlg(cam) {
  const p = P(), s = p.slate, fps = Math.round(Number(s.fps || p.fps)) || 25; p.tcOff = p.tcOff || {}; p.tcAt = p.tcAt || {};
  cam = cam || s.cam || 'A';
  const ahead = () => tcNow(fps, camOff(p, cam) + 10000).slice(0, 8) + ':00';
  clearInterval(tcLiveT);
  openDlg(`<div class="dh"><h2>Sincronizza il timecode</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <div class="dtags" style="margin-bottom:12px">${(camsOf(s).length ? [...new Set([...camsOf(s), ...Object.keys(p.tcOff)])].sort(natCmp) : ['A']).map(c => `<button type="button" class="chip camc ${c === cam ? 'on' : ''}" data-a="tcc" data-v="${esc(c)}">Cam ${esc(c)}</button>`).join('')}</div>
    <div class="tclive"><span>TC dell’app per cam ${esc(cam)}</span><b id="tcLive">${tcNow(fps, camOff(p, cam))}</b><small>${esc(fmtOff(camOff(p, cam), fps))}${p.tcAt[cam] ? ' · sincronizzato alle ' + new Date(p.tcAt[cam]).toTimeString().slice(0, 5) : ''}</small></div>
    <h3 style="margin:16px 0 6px">Allinea alla camera</h3>
    <p class="note" style="margin:0 0 8px">1. Scrivi un TC <b>qualche secondo avanti</b> rispetto al display della camera. 2. Tocca il pulsante nell’istante in cui la camera ci arriva.</p>
    <div class="pickin"><input name="tcv" value="${ahead()}" inputmode="numeric" autocomplete="off" style="font-family:ui-monospace,Menlo,monospace;font-size:20px;text-align:center"></div>
    <button type="button" class="btn pri big tcgo" data-a="tcgo">Ora! La camera segna questo TC</button>
    <h3 style="margin:16px 0 6px">Altri modi</h3>
    <div class="tcways">
      <button type="button" class="btn" data-a="ltcin"><b>Leggi LTC</b><small>da Tentacle, Lockit o uscita TC, via cavo</small></button>
      <button type="button" class="btn" data-a="tcphoto"><b>Da foto</b><small>scatta al display TC</small></button>
      <button type="button" class="btn ${ltcOut ? 'on' : ''}" data-a="ltcout"><b>${ltcOut ? 'LTC in uscita · cam ' + esc(ltcOut.cam) : 'Uscita LTC'}</b><small>il telefono manda TC alla camera</small></button>
    </div>
    <h3 style="margin:16px 0 6px">Ritocca a occhio</h3>
    <p class="note" style="margin:0 0 8px">Confronta il TC qui sopra con il display della camera e correggi.</p>
    <div class="tcn">${[[-1000,'−1 s'],[-1000/fps,'−1 fr'],[1000/fps,'+1 fr'],[1000,'+1 s']].map(([d, l]) => `<button type="button" class="btn" data-a="tcn" data-d="${d}">${l}</button>`).join('')}</div>
    <div class="dact"><button type="button" class="btn" data-a="tc0">Usa l’ora del giorno</button>${camsOf(s).length > 1 ? `<button type="button" class="btn" data-a="tcall">Copia su tutte le camere</button>` : ''}<button type="button" class="btn pri" data-a="close">Fatto</button></div>
    <p class="note">Precisione: qualche fotogramma, quanto il tuo dito e l’orologio del telefono. Ricontrolla ogni qualche ora: le camere derivano.</p>`,
  e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, again = () => tcDlg(cam);
    const set = off => setTcOff(p, cam, off);
    if (a === 'close') { clearInterval(tcLiveT); closeDlg(); render(); }
    if (a === 'tcc') { cam = b.dataset.v; again(); }
    if (a === 'ltcin') ltcInDlg(cam);
    if (a === 'tcphoto') tcPhotoDlg(cam);
    if (a === 'ltcout') ltcOutDlg(ltcOut ? ltcOut.cam : cam);
    if (a === 'tcgo') { const now = Date.now(), T = parseTC(new FormData(dform).get('tcv'), fps); if (T == null) { toast('Scrivi il TC come HH:MM:SS o HH:MM:SS:FF'); return; }
      set(T - todMs(now)); buzz(30); toast(`Cam ${cam} sincronizzata`); again(); }
    if (a === 'tcn') { set(camOff(p, cam) + Number(b.dataset.d)); again(); }
    if (a === 'tc0') { delete p.tcOff[cam]; delete p.tcAt[cam]; save(); again(); }
    if (a === 'tcall') { camsOf(s).forEach(c => { p.tcOff[c] = camOff(p, cam); p.tcAt[c] = p.tcAt[cam] || Date.now(); }); save(); toast('Stesso TC su ' + camLabel(s)); again(); }
  });
  tcLiveT = setInterval(() => { const el = $('#tcLive'); if (el) el.textContent = tcNow(fps, camOff(p, cam)); else clearInterval(tcLiveT); }, 1000/fps);
  dlg.addEventListener('close', () => clearInterval(tcLiveT), {once:true});
}

const setTcOff = (p, cam, off) => { off = ((off % 864e5) + 864e5 + 432e5) % 864e5 - 432e5; (p.tcOff = p.tcOff || {})[cam] = Math.round(off); (p.tcAt = p.tcAt || {})[cam] = Date.now(); p.tcAuto = true; save(); };
const tcFps = p => Math.round(Number(p.slate.fps || p.fps)) || 25;
const tcMsOf = ([h, m, s, f], fps) => ((h*60 + m)*60 + s)*1000 + f*1000/fps;
const fmtTC = ([h, m, s, f]) => [h, m, s, f].map(n => String(n).padStart(2, '0')).join(':');
let ltcOut = null;
// LTC out: the phone becomes a TC source for a camera audio input (1 s of audio scheduled ahead)
async function ltcStart(cam) {
  ltcStop(); const p = P(), fps = tcFps(p), AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC(); await ctx.resume(); const sr = ctx.sampleRate; let lvl = 1, F = null, at = 0;
  const pump = () => {
    if (F === null) { at = ctx.currentTime + .2; const ms = todMs(Date.now() + (at - ctx.currentTime + (ctx.outputLatency || ctx.baseLatency || 0)) * 1000 + camOff(p, cam));
      F = Math.ceil(ms * fps / 1000); at += (F * 1000 / fps - ms) / 1000; }
    while (at < ctx.currentTime + 1.2) { const r = ltcEncode(F, fps, fps, sr, lvl); lvl = r.lvl;
      const buf = ctx.createBuffer(1, r.out.length, sr); buf.getChannelData(0).set(r.out); const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination); src.start(at);
      at += r.out.length / sr; F += fps; }
  };
  pump(); ltcOut = {ctx, cam, timer: setInterval(pump, 250)};
}
function ltcStop() { if (!ltcOut) return; clearInterval(ltcOut.timer); ltcOut.ctx.close().catch(() => {}); ltcOut = null; }
function ltcOutDlg(cam) {
  const p = P(), fps = tcFps(p), on = ltcOut && ltcOut.cam === cam;
  openDlg(`<div class="dh"><button type="button" class="x" data-a="tcback" aria-label="Indietro">‹</button><h2 style="flex:1">Uscita LTC · cam ${esc(cam)}</h2></div>
    <div class="tclive"><span>${on ? 'In uscita' : 'Pronto a uscire'}</span><b id="tcLive">${tcNow(fps, camOff(p, cam))}</b><small>${fps} fps · ${esc(fmtOff(camOff(p, cam), fps))}</small></div>
    <button type="button" class="btn ${on ? '' : 'pri'} big tcgo" data-a="${on ? 'ltcstop' : 'ltcgo'}">${on ? 'Ferma LTC' : 'Avvia LTC'}</button>
    <p class="note">Collega l’uscita cuffie del telefono all’ingresso audio della camera con un cavo attenuato a livello microfono (come quelli per Tentacle). La camera registra il TC su una traccia audio: in montaggio lo legge Resolve o Premiere.</p>
    <p class="note">Silenzioso disattivato e volume a metà. Lascia l’app aperta e lo schermo acceso mentre gira. Per sicurezza riavvialo ogni qualche ora.</p>
    <div class="dact"><span></span><button type="button" class="btn pri" data-a="tcback">Fatto</button></div>`,
  async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'tcback') tcDlg(cam);
    if (a === 'ltcgo') { try { await ltcStart(cam); toast('LTC in uscita'); } catch (x) { toast('Audio non disponibile'); } ltcOutDlg(cam); }
    if (a === 'ltcstop') { ltcStop(); ltcOutDlg(cam); } });
  const t = setInterval(() => { const el = $('#tcLive'); if (el) el.textContent = tcNow(fps, camOff(p, cam)); else clearInterval(t); }, 1000 / fps);
}
// LTC in: read TC from a cable/mic (Tentacle, Lockit, camera TC out) and align the camera to it
async function ltcInDlg(cam) {
  const p = P(), fps = tcFps(p); let stream, ctx, offs = [];
  const stop = () => { try { stream?.getTracks().forEach(t => t.stop()); ctx?.close(); } catch (x) {} };
  openDlg(`<div class="dh"><button type="button" class="x" data-a="tcback" aria-label="Indietro">‹</button><h2 style="flex:1">Leggi LTC · cam ${esc(cam)}</h2></div>
    <div class="tclive"><span id="ltcSt">In ascolto…</span><b id="ltcTc">--:--:--:--</b><small id="ltcN">Collega il segnale LTC all’ingresso audio del telefono (cavo o adattatore)</small></div>
    <button type="button" class="btn pri big tcgo" data-a="ltcuse" disabled>Allinea cam ${esc(cam)} a questo TC</button>
    <p class="note">Va bene l’uscita TC di un Tentacle, di un Lockit o della camera stessa. Imposta il progetto agli stessi fps del segnale (ora ${fps}).</p>
    <div class="dact"><span></span><button type="button" class="btn" data-a="tcback">Annulla</button></div>`,
  e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'tcback') { stop(); tcDlg(cam); }
    if (a === 'ltcuse' && offs.length) { const o = [...offs].sort((x, y) => x - y)[offs.length >> 1]; stop(); setTcOff(p, cam, o); buzz(30); toast(`Cam ${cam} agganciata all’LTC`); tcDlg(cam); } });
  dlg.addEventListener('close', stop, {once:true});
  try {
    stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}});
    const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); await ctx.resume();
    const sr = ctx.sampleRate, src = ctx.createMediaStreamSource(stream), proc = ctx.createScriptProcessor(2048, 1, 1);
    let total = 0, wallAt = () => Date.now();
    const dec = ltcDecoder(fps, sr, (tc, idx) => { const wall = wallAt(idx);
      // idx is the end of the frame's sync word = start of the next frame
      offs.push(tcMsOf(tc, fps) + 1000 / fps - todMs(wall)); if (offs.length > 25) offs.shift();
      const el = $('#ltcTc'); if (!el) return; el.textContent = fmtTC(tc); $('#ltcSt').textContent = 'LTC agganciato';
      $('#ltcN').textContent = `${offs.length} fotogrammi letti`; const btn = dform.querySelector('[data-a=ltcuse]'); if (btn && offs.length >= 5) btn.disabled = false; });
    proc.onaudioprocess = ev => { const d = ev.inputBuffer.getChannelData(0), now = Date.now(), end = total + d.length; wallAt = i => now - (end - i) / sr * 1000; dec(d); total = end; };
    src.connect(proc); proc.connect(ctx.destination);
  } catch (x) { const el = $('#ltcSt'); if (el) el.textContent = 'Microfono non disponibile: consenti l’accesso'; }
}
// photo of any TC display: the shutter instant is known to the millisecond, you read the TC on the frozen frame
// OCR: finds HH:MM:SS:FF in the photo. Tesseract.js 5.1.1 + English model ship with the app (vendor/tess), so it works offline
const TESS = 'vendor/tess/tesseract.min.js';
let ocrWorker = null;
const tcInText = (txt, fps) => { const t = String(txt).replace(/[Oo]/g, '0').replace(/[Il|]/g, '1');
  const m = t.match(/(\d{2})\s*[:;.,]\s*(\d{2})\s*[:;.,]\s*(\d{2})\s*[:;.,]\s*(\d{2})/) || t.replace(/\s/g, '').match(/(\d{2})(\d{2})(\d{2})(\d{2})/);
  if (!m) return null; const [h, mi, se, f] = m.slice(1).map(Number);
  return h < 24 && mi < 60 && se < 60 && f < fps ? [h, mi, se, f] : null; };
async function ocrTC(canvas, fps) {
  if ('TextDetector' in window) try { const r = await new TextDetector().detect(canvas); const tc = tcInText(r.map(x => x.rawValue).join(' '), fps); if (tc) return tc; } catch (x) {}
  await loadScript(TESS);
  if (!ocrWorker) { const base = new URL('vendor/tess/', location.href).href; ocrWorker = await Tesseract.createWorker('eng', 1, {workerPath: base + 'worker.min.js', corePath: base, langPath: base.slice(0, -1), workerBlobURL: false}); } // no char whitelist: with it Tesseract 5 returned nothing
  // upscaled grey copy, then its negative: LCD/LED displays are often light digits on dark
  const w = Math.min(2000, canvas.width * 2), h = Math.round(canvas.height * w / canvas.width), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.filter = 'grayscale(1) contrast(1.6)'; g.drawImage(canvas, 0, 0, w, h);
  for (const inv of [false, true]) {
    if (inv) { g.filter = 'invert(1)'; g.drawImage(c, 0, 0); }
    const tc = tcInText((await ocrWorker.recognize(c)).data.text, fps); if (tc) return tc;
  }
  return null;
}
async function tcPhotoDlg(cam) {
  const p = P(), fps = tcFps(p); let stream, shotAt = 0;
  const stop = () => { try { stream?.getTracks().forEach(t => t.stop()); } catch (x) {} };
  openDlg(`<div class="dh"><button type="button" class="x" data-a="tcback" aria-label="Indietro">‹</button><h2 style="flex:1">TC da foto · cam ${esc(cam)}</h2></div>
    <div class="tcph"><video id="tcVid" playsinline autoplay muted></video><canvas id="tcCan" hidden></canvas></div>
    <button type="button" class="btn pri big tcgo" data-a="tcshot">Scatta</button>
    <div id="tcRead" hidden>
      <p class="note" style="margin:10px 0 6px">Scatto delle <b id="tcAt"></b>. <span id="tcOcr">Leggo il TC nella foto…</span></p>
      <div class="pickin"><input name="tcv" inputmode="numeric" placeholder="HH:MM:SS:FF" autocomplete="off" style="font-family:ui-monospace,Menlo,monospace;font-size:20px;text-align:center"></div>
      <div class="row"><button type="button" class="btn" data-a="tcagain" style="flex:1">Rifai</button><button type="button" class="btn pri" data-a="tcphok" style="flex:2">Allinea cam ${esc(cam)}</button></div>
    </div>
    <p class="note">Inquadra il display TC della camera, di un Tentacle o di un ciak digitale. Precisione: qualche fotogramma; poi puoi ritoccare ±1 fr.</p>`,
  async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'tcback') { stop(); tcDlg(cam); }
    if (a === 'tcshot') { const v = $('#tcVid'); if (!v.videoWidth) return; shotAt = Date.now(); const c = $('#tcCan'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
      stop(); v.hidden = true; c.hidden = false; b.hidden = true; $('#tcRead').hidden = false; $('#tcAt').textContent = new Date(shotAt).toTimeString().slice(0, 8) + '.' + String(shotAt % 1000).padStart(3, '0');
      let tc = null; try { tc = await ocrTC(c, fps); } catch (x) {}
      const inp = dform.querySelector('[name=tcv]'), msg = $('#tcOcr'); if (!inp || !msg) return;
      if (tc && !inp.value) { inp.value = fmtTC(tc); msg.textContent = 'Ho letto questo TC: controllalo sulla foto (tocca per ingrandire) e correggilo se serve.'; buzz(15); }
      else if (!tc) { msg.textContent = 'Non riesco a leggerlo: scrivi il TC che vedi nella foto (tocca per ingrandire).'; inp.focus(); } }
    if (a === 'tcagain') tcPhotoDlg(cam);
    if (a === 'tcphok') { const T = parseTC(new FormData(dform).get('tcv'), fps); if (T == null) { toast('Scrivi il TC come HH:MM:SS:FF'); return; }
      setTcOff(p, cam, T - todMs(shotAt)); buzz(30); toast(`Cam ${cam} allineata dalla foto`); tcDlg(cam); } });
  dform.querySelector('.tcph').addEventListener('click', e => { if (e.target.id === 'tcCan') e.target.classList.toggle('zoom'); });
  dlg.addEventListener('close', stop, {once:true});
  try { stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:1920}}, audio:false}); const v = $('#tcVid'); if (v) v.srcObject = stream; else stop(); }
  catch (x) { toast('Fotocamera non disponibile: consenti l’accesso'); }
}

/* ---------- digital slate ---------- */
let wakeLock = null, slateT = null, actx = null;
async function setWake(on) {
  try { if (on && 'wakeLock' in navigator) { if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } }
        else if (wakeLock) { await wakeLock.release(); wakeLock = null; } } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (S.wake || $('#dsl'))) setWake(true); });
function beep() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = 1000; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(.9, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + .12); o.start(); o.stop(actx.currentTime + .13); } catch (e) {}
}
function openSlate() {
  const p = P(), s = p.slate, d = D(), fps = s.fps || p.fps || 25;
  const el = document.createElement('div'); el.id = 'dsl'; el.className = 'dsl';
  const cells = [['Produzione', p.title], ['Regia', p.director], ['DoP', p.dop], ['Data', fmtDate(d.date)], ['Cam', camLabel(s)], ['Card', s.card], ['FPS', fps]].filter(x => x[1]);
  el.innerHTML = `<div class="dclap" aria-hidden="true"></div>
    <div class="dbody" data-a="clap">
      <div class="drow3"><div><span>SCENA</span><b>${esc(s.scene)}</b></div><div><span>INQ.</span><b>${esc(s.shot)}</b></div><div><span>TAKE</span><b>${esc(s.take)}</b></div></div>
      <div class="dtc" id="dtc">${tcNow(fps, camOff(p, s.cam))}</div>
      <div class="dinfo">${cells.map(([k,v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}${s.recStart?'':''}</div>
      <div class="dhint">Tocca per battere il ciak · lampo + bip per la sincronizzazione</div>
    </div>
    <div class="dbar"><button type="button" data-a="tail">Coda (capovolto)</button><button type="button" data-a="mos">MOS</button><button type="button" data-a="dclose">Chiudi</button></div>`;
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(()=>{}); } catch (e) {}
  setWake(true);
  slateT = setInterval(() => { const t = $('#dtc'); if (t) t.textContent = tcNow(fps, camOff(p, s.cam)); }, 1000/Number(fps));
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'dclose') { clearInterval(slateT); el.remove(); document.body.style.overflow = ''; if (document.fullscreenElement) document.exitFullscreen().catch(()=>{}); if (!S.wake) setWake(false); vCiak(); return; }
    if (a === 'tail') { el.classList.toggle('tail'); return; }
    if (a === 'mos') { el.classList.toggle('mos'); return; }
    if (a === 'clap') {
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); if (!el.classList.contains('mos')) beep(); buzz(60);
      if (!s.recStart) { s.recStart = Date.now(); s.lastDur = 0; startTC(p, s, fps); save(); }
      $('#dtc').dataset.mark = s.tcStart;
    }
  });
}

/* ---------- DaVinci Resolve CSV ---------- */
const pdfMode = fn => async (...a) => { pdfOn = true; try { return await fn(...a); } finally { pdfOn = false; } };
exportPDF = pdfMode(exportPDF); exportEditor = pdfMode(exportEditor);
/* ---------- editor's report: scene → shot → takes, circled takes first-class ---------- */
const editorTakes = (p, all) => p.takes.filter(t => all || t.dayId === D().id);
async function exportEditor(all) {
  toast('Preparo il report per il montaggio…');
  try { await pdfLib(); } catch (e) { toast('Libreria PDF non disponibile'); return; }
  const p = P(), ts = editorTakes(p, all);
  if (!ts.length) { toast('Nessun ciak da esportare'); return; }
  const {jsPDF} = window.jspdf, doc = l10nDoc(new jsPDF({unit:'mm', format:'a4'})), W = 210, M = 12;
  const circled = t => t.rating === 'ok' || t.fav, real = ts.filter(t => !isVoid(t));
  const days = [...new Set(ts.map(t => t.dayId))].map(id => dayOf(p, id)).filter(Boolean).sort((a, b) => natCmp(a.date, b.date));
  pdfBand(doc, W, 'REPORT PER IL MONTAGGIO', p.title, days.map(d => `G${d.n} ${fmtDate(d.date)}`).join(' · ').slice(0, 60));
  doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(...PC.mute);
  doc.text([['Regia', p.director], ['DoP', p.dop], ['Edizione', p.supervisor], ['FPS', p.fps]].filter(x => x[1]).map(([k, v]) => `${k}: ${v}`).join('   ·   ') || ' ', M, 33);
  const nSel = real.filter(circled).length, nShots = new Set(real.map(t => t.scene + '/' + t.shot)).size, kw = (W - 2*M - 9) / 4;
  [['Scene', new Set(real.map(t => t.scene)).size, PC.blue], ['Inquadrature', nShots, PC.violet], ['Take', real.length, PC.slate], ['Da montare', nSel, PC.ok]]
    .forEach(([k, v, col], i) => pdfKpi(doc, M + i * (kw + 3), 37, kw, k, v, col));
  doc.setFontSize(7.5); doc.setTextColor(...PC.mute); doc.text(`* = ${trPdf('Scelta regia')}`, W - M, 56, {align:'right'}); doc.setTextColor(20);
  const body = [], scenes = [...new Set(ts.map(t => String(t.scene)))].sort(natCmp);
  for (const sc of scenes) {
    const info = p.scenes.find(x => String(x.num) === sc);
    body.push([{content: `SCENA ${sc}${info ? '   ' + [info.ie, info.set, info.dn].filter(Boolean).join(' · ') : ''}`, colSpan: 7, styles:{fillColor:PC.ink, textColor:PC.paper, fontStyle:'bold', fontSize:9.5}}]);
    const shots = [...new Set(ts.filter(t => String(t.scene) === sc).map(t => String(t.shot)))].sort(natCmp);
    for (const sh of shots) {
      const st = ts.filter(t => String(t.scene) === sc && String(t.shot) === sh).sort((a, b) => natCmp(a.take, b.take) || byTime(a, b));
      const ref = st.find(t => !isVoid(t)) || st[0], sel = st.filter(t => !isVoid(t) && circled(t));
      body.push([{content: `Inq. ${sh}   ${[ref.body && shortBody(ref.body), setupLine(ref)].filter(Boolean).join(' · ')}`, colSpan: 5, styles:{fillColor:tint(PC.blue, .88), textColor:deep(PC.blue), fontStyle:'bold'}},
        {content: sel.length ? 'Montare: ' + sel.map(t => 'T' + t.take).join(', ') : 'Nessuna buona', colSpan: 2, styles:{fillColor:tint(PC.blue, .88), fontStyle:'bold', textColor: sel.length ? deep(PC.ok) : deep(PC.hold), halign:'right'}}]);
      for (const t of st) {
        const multi = camsOf(t).length > 1, files = camClips(t).map(([c, v]) => (multi ? c + ': ' : '') + [cardFor(t, c), v].filter(Boolean).join(' / ')).join('\n') || t.card || '—', tcs = camClips(t).length ? camClips(t).map(([c]) => tcFor(t, c)).join('\n') : (t.tc || '');
        const row = [isVoid(t) ? '—' : (t.fav ? '* ' : '') + slateCode(t), isVoid(t) ? 'A vuoto' : t.rating ? R[t.rating].l : '—', camLabel(t), files, tcs, fmtDur(t.dur),
          [all && days.length > 1 && 'G' + (dayOf(p, t.dayId)?.n || ''), t.notes, (t.tags || []).join(', '), t.pts?.length && 'Marker: ' + ptsTxt(t)].filter(Boolean).join(' · ')];
        body.push({cells: row, sel: !isVoid(t) && circled(t), voidT: isVoid(t), r: t.rating});
      }
    }
  }
  doc.autoTable({...PDF_TBL, startY: 59, margin:{left:M, right:M}, alternateRowStyles:{},
    head:[['Take','Esito','Cam','File clip','TC inizio','Durata','Note per il montaggio']],
    body: body.map(b => Array.isArray(b) ? b : b.cells),
    styles:{...PDF_TBL.styles, cellPadding:1.6, valign:'top'},
    columnStyles:{0:{cellWidth:19, fontStyle:'bold', cellPadding:{top:1.6, bottom:1.6, left:3, right:1}}, 1:{cellWidth:15}, 2:{cellWidth:12}, 3:{cellWidth:34, font:'courier'}, 4:{cellWidth:22, font:'courier'}, 5:{cellWidth:13}, 6:{cellWidth:'auto'}},
    didParseCell: h => { if (h.section !== 'body') return; const b = body[h.row.index]; if (Array.isArray(b)) return;
      if (b.sel) { h.cell.styles.fillColor = tint(PC.ok, .87); if (h.column.index < 2) h.cell.styles.textColor = deep(PC.ok); }
      else if (b.voidT || b.r === 'ng') h.cell.styles.textColor = [150,150,150];
      else if (b.r === 'hold' && h.column.index === 1) h.cell.styles.textColor = deep(PC.hold); },
    didDrawCell: h => { if (h.section !== 'body' || h.column.index) return; const b = body[h.row.index]; if (!Array.isArray(b)) rateStrip(doc, h.cell, b.sel ? 'ok' : b.r); }
  });
  const dn = days.filter(d => d.notes);
  if (dn.length) { let y = doc.lastAutoTable.finalY + 8;
    for (const d of dn) { const lines = doc.splitTextToSize(d.notes, W - 2*M - 6); if (y + 10 + lines.length * 4 > 282) { doc.addPage(); y = 16; }
      pdfTitle(doc, M, y, `Note di giornata · G${d.n}`, PC.violet); doc.setFillColor(...tint(PC.violet, .92)); doc.roundedRect(M, y + 2.5, W - 2*M, lines.length * 4 + 5, 2, 2, 'F');
      doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(...PC.ink); doc.text(lines, M + 3, y + 7); y += 14 + lines.length * 4; } }
  pdfFoot(doc, W, 297, M, `${p.title} · Report per il montaggio · ${new Date().toLocaleString(loc())}`);
  deliver(doc.output('blob'), `${safeName(p.title)}_montaggio_${all ? 'completo' : 'G' + D().n + '_' + D().date}.pdf`);
}
// Avid Log Exchange: one line per camera file, Circled = Y for good takes / director's pick
function exportALE(all) {
  const p = P(), fps = Number(p.fps) || 25, rows = editorTakes(p, all).sort(byTime).flatMap(t => camClips(t).map(([c, clip]) => ({t, c, clip})));
  if (!rows.length) { toast('Nessun ciak con il nome clip: compila il campo Clip'); return; }
  const tcDur = s => { if (s == null || s === '' || isNaN(s)) return ''; const f = Math.round(s * fps), z = n => String(n).padStart(2, '0'); return `${z(Math.floor(f / fps / 3600))}:${z(Math.floor(f / fps / 60) % 60)}:${z(Math.floor(f / fps) % 60)}:${z(f % fps)}`; };
  const clean = v => String(v ?? '').replace(/[\t\r\n]+/g, ' ');
  const H = ['Name','Source File','Tape','Scene','Shot','Take','Slate','Camera','Start','Duration','Circled','Rating','Lens','Shot Size','Day','Comments'];
  const lines = ['Heading', 'FIELD_DELIM\tTABS', 'VIDEO_FORMAT\t1080', 'AUDIO_FORMAT\t48khz', `FPS\t${fps}`, '', 'Column', H.join('\t'), '', 'Data',
    ...rows.map(({t, c, clip}) => [clip, clip, cardFor(t, c), t.scene, t.shot, t.take, slateCode(t), c, tcFor(t, c) || t.tc, tcDur(t.dur), t.rating === 'ok' || t.fav ? 'Y' : '',
      isVoid(t) ? 'A vuoto' : t.rating ? R[t.rating].l : '', t.lens, t.size, 'G' + (dayOf(p, t.dayId)?.n || ''), [t.fav && 'Scelta regia', t.notes, ...(t.tags || []), t.pts?.length && 'Marker: ' + ptsTxt(t, c)].filter(Boolean).map(x => tr(x)).join(' · ')].map(v => clean(tr(String(v ?? '')))).join('\t'))];
  deliver(new Blob([lines.join('\r\n') + '\r\n'], {type:'text/plain'}), `${safeName(p.title)}_${all ? 'completo' : 'G' + D().n}.ale`);
}
function exportResolve() {
  const p = P(), rows = [...p.takes].sort(byTime);
  // one metadata row per camera file: A and B clips of the same take each get their own line
  const withClip = rows.flatMap(t => camClips(t).map(([c, clip]) => ({...t, clip, cam:c, cams:[c], card:cardFor(t, c)})));
  if (!withClip.length) { toast('Nessun ciak con il nome clip: compila il campo Clip'); return; }
  const H = ['File Name','Scene','Shot','Take','Camera #','Roll Card #','Good Take','Shot Type','Camera Motion','Lens Type','Camera FPS','ISO','Shutter','White Point (Kelvin)','Keywords','Description','Comments'];
  const q = v => { v = String(v ?? ''); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g,'""') + '"' : v; };
  const lines = [H.join(',')].concat(withClip.map(t => [t.clip, t.scene, t.shot, t.take, camLabel(t), t.card, t.rating === 'ok' || t.fav ? 'true' : '', t.size, t.move, t.lens, t.fps, t.iso, t.shutter, t.wb,
    [isVoid(t) && 'Clip a vuoto', t.rating && R[t.rating].l, t.fav && 'Scelta regia', ...(t.tags||[])].filter(Boolean).map(x => tr(x)).join(', '), setupLine(t), [t.notes, t.pts?.length && 'Marker: ' + ptsTxt(t, t.cam)].filter(Boolean).join(' · ')].map(v => q(tr(String(v ?? '')))).join(',')));
  deliver(new Blob(['﻿' + lines.join('\r\n')], {type:'text/csv'}), `${safeName(p.title)}_resolve_metadati.csv`);
  const missing = rows.filter(t => !camClips(t).length).length; if (missing) setTimeout(() => toast(`${missing} ciak senza nome clip non esportati`), 2600);
}

// Markdown sheet for Claude with the DaVinci Resolve MCP: instructions + one row per camera file, to sync audio and colour/flag takes
function exportClaude(all) {
  const p = P(), ts = editorTakes(p, all).sort((a, b) => natCmp(a.scene, b.scene) || natCmp(a.shot, b.shot) || natCmp(a.take, b.take) || byTime(a, b));
  if (!ts.length) { toast('Nessun ciak da esportare'); return; }
  const cell = v => String(v ?? '').replace(/\|/g, '/').replace(/[\r\n]+/g, ' ').trim() || '—';
  const st = t => isVoid(t) ? 'void' : ({ok:'good', hold:'hold', ng:'ng'})[t.rating] || 'unrated';
  const rows = ts.flatMap(t => (camsOf(t).length ? camsOf(t) : [t.cam]).map(c => [clipFor(t, c), c, cardFor(t, c), t.scene, t.shot, t.take, st(t), t.fav ? 'yes' : '', tcFor(t, c), fmtDur(t.dur), t.sound, t.lens, (t.tags || []).map(x => tr(x)).join(', '), t.notes, ptsTxt(t, c, true), 'G' + (dayOf(p, t.dayId)?.n || '')].map(cell).join(' | ')));
  const days = all ? p.days : [D()], lang = (LANGS.find(([k]) => k === LANG) || [, 'Italiano'])[1];
  const md = `# ${p.title} · Script supervisor notes for DaVinci Resolve

${[p.client && 'Client: ' + p.client, p.director && 'Director: ' + p.director, p.production && 'Production: ' + p.production].filter(Boolean).join(' · ')}
Shoot days: ${days.map(d => `G${d.n} ${d.date}${d.location ? ' (' + d.location + ')' : ''}`).join(', ')} · Project fps: ${p.fps || 25} · Exported ${new Date().toISOString().slice(0, 16).replace('T', ' ')} from Script Supervisor

## Instructions for Claude

You have access to DaVinci Resolve through its MCP server. Use the table below, written on set by the script supervisor, to prepare the footage in the Resolve project the user has open. Reply to the user in ${lang}.

1. **Look first.** Read the current project and its media pool (all bins). Do not delete, rename, move or relink anything unless the user asks.
2. **Match clips.** Each row is one camera file. Match it to a media pool clip by the \`Clip\` column against the clip name and file name, case-insensitive, ignoring the extension and any suffix the camera adds (e.g. \`A001C003\` matches \`A001C003_240512_R1AB.mov\`). If \`Clip\` is empty, match by camera reel/card (\`Card\`) and start timecode (\`TC in\`, within 2 seconds). List the rows you could not match and the media pool clips that match no row.
3. **Sync audio.** For each matched video clip, find its sound file: by the \`Audio\` column if it is filled (sound roll or file name), otherwise among the audio-only clips in the media pool. Sync with \`MediaPool.AutoSyncAudio([video, audio], {resolve.AUDIO_SYNC_MODE: resolve.AUDIO_SYNC_TIMECODE, resolve.AUDIO_SYNC_RETAIN_EMBEDDED_AUDIO: True, resolve.AUDIO_SYNC_RETAIN_VIDEO_METADATA: True})\`. If timecode does not line up, retry that pair with \`resolve.AUDIO_SYNC_WAVEFORM\`. Skip rows tagged MOS and void (\`Status\` = void) rows. Report which clips were synced and how.
4. **Tag the takes** on each matched video clip (media pool item):
   - \`SetClipColor\`: good → **Green**, hold → **Yellow**, ng → **Orange**, void → **Brown**, unrated → leave as is. (Resolve clip colours have no red: Orange stands for NG.)
   - \`AddFlag\`: good → **Green**, hold → **Yellow**, ng → **Red**. Director's pick (\`Pick\` = yes) also gets a **Blue** flag.
   - \`SetMetadata\`: \`Scene\`, \`Shot\`, \`Take\`, \`Camera #\` (Cam), \`Roll Card #\` (Card), \`Good Take\` = "true" for good or picked takes, \`Comments\` = Notes, \`Keywords\` = Tags plus the status word (Good, Hold, NG), \`Description\` = lens.
   - \`AddMarker\` for each entry in the \`Markers\` column (points the script supervisor tapped during the take): colour = the Resolve colour in brackets, name = the words after it, note = the text after " — ". A timecode entry goes at frame = that TC minus the clip's \`Start TC\`; a \`+m:ss\` entry is that far from the start of the clip. Skip a marker that is already there.
5. **Ask before extra steps**, then offer them: bins \`Good\`, \`Hold\`, \`NG\` with the matched clips; a timeline of the good takes in scene and shot order, synced audio included.
6. **Finish with a short summary**: clips matched, synced, coloured and flagged, and everything left unmatched.

Status meaning: good = buona (use it), hold = riserva (backup), ng = scarto (do not use), void = camera rolled without a take, unrated = not judged on set.

## Takes

| Clip | Cam | Card | Scene | Shot | Take | Status | Pick | TC in | Duration | Audio | Lens | Tags | Notes | Markers | Day |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rows.join('\n').replace(/^/gm, '| ').replace(/$/gm, ' |')}
${days.some(d => d.notes) ? `\n## Day notes\n\n${days.filter(d => d.notes).map(d => `- G${d.n}: ${cell(d.notes)}`).join('\n')}\n` : ''}`;
  deliver(new Blob([md], {type:'text/markdown'}), `${safeName(p.title)}_claude_davinci_${all ? 'completo' : 'G' + D().n}.md`);
}

/* ---------- continuity pages in PDF ---------- */
async function pdfContinuity(doc, p, scenes, W, M) {
  const sc = scenes.filter(s => (s.cont && Object.values(s.cont).some(Boolean)) || (s.photos||[]).length);
  if (!sc.length) return;
  doc.addPage(); pdfBand(doc, W, 'SCHEDE DI RACCORDO', p.title);
  doc.autoTable({...PDF_TBL, startY: 33, margin:{left:M, right:M},
    head:[['Sc.','Ambiente','Personaggi','Costumi','Trucco e capelli','Oggetti di scena','Scenografia','Note di raccordo']],
    body: sc.map(s => [s.num, [s.ie, s.set, s.dn].filter(Boolean).join(' · '), s.cont.cast, s.cont.costumi, s.cont.trucco, s.cont.oggetti, s.cont.scenografia, s.cont.note]),
    styles:{...PDF_TBL.styles, fontSize:7.8, valign:'top'}, headStyles:{...PDF_TBL.headStyles, fillColor:PC.violet},
    columnStyles:{0:{cellWidth:10, fontStyle:'bold', textColor:deep(PC.violet)}, 1:{cellWidth:30}}});
  const cw = 64, gap = 5.3; let col = 0, x = M, y = doc.lastAutoTable.finalY + 8, rowH = 0;
  for (const s of sc) for (const pid of s.photos||[]) {
    const src = await idb.get(pid).catch(() => null); if (!src) continue;
    const [iw, ih] = await imgSize(src); const h = Math.min(cw*ih/iw, 80), wI = h*iw/ih;
    if (y + h + 8 > 196) { doc.addPage(); y = 16; col = 0; x = M; rowH = 0; }
    doc.addImage(src, 'JPEG', x, y, wI, h); doc.setDrawColor(...PC.violet); doc.setLineWidth(.6); doc.roundedRect(x, y, wI, h, 1, 1, 'S'); doc.setTextColor(...PC.ink); doc.setFontSize(8); doc.setFont('helvetica','bold'); doc.text(`Scena ${s.num} · raccordo`, x, y + h + 4);
    rowH = Math.max(rowH, h + 8); col++; x += cw + gap; if (col === 4) { col = 0; x = M; y += rowH + 2; rowH = 0; }
  }
}

/* ---------- voice: dictation + audio memos ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let dictR = null;
function dictate(btn) {
  const ta = btn.closest('.dwrap')?.querySelector('textarea'); if (!ta) return;
  if (dictR) { dictR.stop(); return; }
  if (!SR) { toast('Dettatura non disponibile qui: usa il microfono della tastiera'); return; }
  const r = new SR(); r.lang = loc(); r.interimResults = true; r.continuous = true;
  const base = ta.value ? ta.value.replace(/\s*$/, ' ') : ''; let fin = '';
  r.onresult = e => { let mid = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) fin += t + ' '; else mid += t; }
    ta.value = (base + fin + mid).replace(/\s+$/, mid ? '' : ' '); ta.dispatchEvent(new Event('input', {bubbles:true})); };
  r.onerror = e => { if (e.error === 'not-allowed') toast('Consenti il microfono per dettare'); else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('Dettatura interrotta'); };
  r.onend = () => { dictR = null; document.querySelectorAll('.mic.on').forEach(x => x.classList.remove('on')); ta.value = ta.value.trimEnd(); ta.dispatchEvent(new Event('input', {bubbles:true})); };
  try { r.start(); dictR = r; btn.classList.add('on'); buzz(20); } catch (e) { toast('Dettatura non avviata'); }
}
const dwrap = (ta, cls = '') => `<div class="dwrap ${cls}">${ta}<button type="button" class="mic" data-a="dict" aria-label="Detta la nota"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></div>`;

const REC = {mr:null, stream:null, chunks:[], t0:0, iv:null, btn:null, done:null};
async function memoToggle(btn, done) {
  if (REC.mr) { REC.mr.stop(); return; }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('Registrazione audio non supportata da questo browser'); return; }
  try { REC.stream = await navigator.mediaDevices.getUserMedia({audio:true}); } catch (e) { toast('Consenti il microfono per registrare'); return; }
  const mime = ['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
  const mr = new MediaRecorder(REC.stream, mime ? {mimeType:mime} : {});
  Object.assign(REC, {mr, chunks:[], t0:Date.now(), btn, done});
  mr.ondataavailable = e => e.data.size && REC.chunks.push(e.data);
  mr.onstop = async () => {
    clearInterval(REC.iv); REC.stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(REC.chunks, {type: mr.mimeType || 'audio/webm'}), dur = (Date.now() - REC.t0)/1000, cb = REC.done;
    Object.assign(REC, {mr:null, stream:null, btn:null, done:null});
    if (dur < .6 || !blob.size) { toast('Nota troppo breve'); cb(null); return; }
    const id = uid(); await idb.set(id, blob); buzz(20); cb({id, dur:Math.round(dur*10)/10, at:hhmm()});
  };
  mr.start(250); buzz(40); btn.classList.add('live');
  REC.iv = setInterval(() => { if (REC.btn && REC.btn.isConnected) REC.btn.querySelector('span').textContent = 'Stop ' + fmtDur((Date.now() - REC.t0)/1000); }, 250);
}
let player = null;
async function memoPlay(btn, id) {
  if (player) { player.pause(); const was = player.dataset.id; player = null; document.querySelectorAll('.memo .pl.on').forEach(x => x.classList.remove('on')); if (was === id) return; }
  const blob = await idb.get(id).catch(() => null); if (!blob) { toast('Audio non trovato'); return; }
  const a = new Audio(URL.createObjectURL(blob)); a.dataset.id = id; player = a; btn.classList.add('on');
  a.onended = () => { btn.classList.remove('on'); URL.revokeObjectURL(a.src); player = null; };
  a.play().catch(() => { toast('Riproduzione non riuscita'); btn.classList.remove('on'); });
}
const memoUI = list => `<div class="memos">${(list||[]).map((m,i) => `<div class="memo"><button type="button" class="pl" data-a="mplay" data-mid="${esc(m.id)}" aria-label="Ascolta"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button><span>Nota ${i+1} · ${fmtDur(m.dur)}${m.at?' · '+esc(m.at):''}</span><button type="button" class="md" data-a="mdel" data-mid="${esc(m.id)}" aria-label="Elimina nota vocale">✕</button></div>`).join('')}
  <button type="button" class="mrec ${REC.mr?'live':''}" data-a="mrec"><i></i><span>${REC.mr?'Stop':'Registra nota vocale'}</span></button></div>`;

/* ---------- photo viewer, compare, guided continuity camera ---------- */
const vw = $('#vw');
let camStream = null;
function stopCam() { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; } }
vw.addEventListener('close', stopCam);
function allPhotos(p) {
  return [...p.scenes.flatMap(s => (s.photos||[]).map(id => ({id, scene:String(s.num), label:`Sc. ${s.num} · raccordo`}))),
          ...p.takes.flatMap(t => (t.photos||[]).map(id => ({id, scene:String(t.scene), label:`Sc. ${t.scene} / ${t.shot} / T${t.take}`})))];
}
let vctx = null;
const photoPool = () => { const seen = new Set(); return [...(vctx?.pending ? vctx.pending() : []), ...allPhotos(P())].filter(x => !seen.has(x.id) && seen.add(x.id)); };
const labelOf = id => photoPool().find(x => x.id === id)?.label || 'Foto';
function vwOpen(html, onClick) { vw.innerHTML = html; vw.onclick = onClick; if (!vw.open) vw.showModal(); }
async function fillImgs(root) { for (const im of root.querySelectorAll('img[data-src]')) { const s = await idb.get(im.dataset.src).catch(() => null); if (s) im.src = s; } }
function viewPhoto(pid, ctx) {
  stopCam(); vctx = ctx;
  vwOpen(`<div class="vbar"><b>${esc(ctx.label || labelOf(pid))}</b><button type="button" class="vx" data-a="vclose" aria-label="Chiudi">✕</button></div>
    <div class="vstage"><img data-src="${esc(pid)}" alt=""></div>
    <div class="vact"><button type="button" data-a="vcmp">Confronta</button><button type="button" class="pri" data-a="vghost">Raccordo guidato</button></div>`,
  e => { const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'vclose') vw.close(); if (a === 'vcmp') pickCompare(pid, ctx); if (a === 'vghost') ghostCam(pid, ctx); });
  fillImgs(vw);
}
function pickCompare(pid, ctx) {
  const ph = photoPool().filter(x => x.id !== pid);
  const same = ph.filter(x => x.scene === String(ctx.scene)), other = ph.filter(x => x.scene !== String(ctx.scene));
  const grid = arr => `<div class="vgrid">${arr.map(x => `<button type="button" data-a="vpick" data-pid="${esc(x.id)}"><img data-src="${esc(x.id)}" alt=""><span>${esc(x.label)}</span></button>`).join('')}</div>`;
  vwOpen(`<div class="vbar"><b>Confronta con…</b><button type="button" class="vx" data-a="vback" aria-label="Indietro">←</button></div>
    <div class="vscroll">${ph.length ? (same.length ? `<h4>Stessa scena</h4>${grid(same)}` : '') + (other.length ? `<h4>Altre foto</h4>${grid(other)}` : '') : '<p class="vnote">Non ci sono altre foto. Usa “Raccordo guidato” per scattarne una sopra questa.</p>'}</div>`,
  e => { const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'vback') viewPhoto(pid, ctx); if (b.dataset.a === 'vpick') compare(pid, b.dataset.pid, ctx); });
  fillImgs(vw);
}
function compare(a, b, ctx, mode = 'wipe') {
  stopCam();
  const modes = [['wipe','Tendina'],['side','Affiancate'],['over','Sovrapposte']];
  vwOpen(`<div class="vbar"><b>Confronto</b><button type="button" class="vx" data-a="vclose" aria-label="Chiudi">✕</button></div>
    <div class="vseg">${modes.map(([k,l]) => `<button type="button" class="${k===mode?'on':''}" data-a="vmode" data-m="${k}">${l}</button>`).join('')}</div>
    <div class="cmp ${mode}" id="cmp">
      <figure class="cb"><img data-src="${esc(b)}" alt=""><figcaption>${esc(labelOf(b))}</figcaption></figure>
      <figure class="ca"><img data-src="${esc(a)}" alt=""><figcaption>${esc(labelOf(a))}</figcaption></figure>
      ${mode==='wipe' ? '<i class="wl" id="wl"></i>' : ''}
    </div>
    ${mode==='side' ? '' : `<label class="vrange"><span>${mode==='wipe'?'Tendina':'Trasparenza'}</span><input type="range" id="cr" min="0" max="100" value="50"></label>`}
    <div class="vact"><button type="button" data-a="vswap">Scambia</button><button type="button" data-a="vghost">Raccordo guidato</button></div>`,
  e => { const t = e.target.closest('[data-a]'); if (!t) return; const x = t.dataset.a;
    if (x === 'vclose') vw.close(); if (x === 'vmode') compare(a, b, ctx, t.dataset.m); if (x === 'vswap') compare(b, a, ctx, mode); if (x === 'vghost') ghostCam(a, ctx); });
  fillImgs(vw);
  const cr = $('#cr'), set = () => { const v = cr.value, el = $('#cmp');
    if (mode === 'wipe') { el.querySelector('.ca').style.clipPath = `inset(0 ${100-v}% 0 0)`; $('#wl').style.left = v + '%'; }
    else el.querySelector('.ca').style.opacity = v/100; };
  if (cr) { cr.oninput = set; set(); }
}
async function ghostCam(ref, ctx) {
  if (!navigator.mediaDevices?.getUserMedia) { toast('Fotocamera non disponibile in questo browser'); return; }
  vwOpen(`<div class="vbar"><b>Raccordo guidato</b><button type="button" class="vx" data-a="vclose" aria-label="Chiudi">✕</button></div>
    <div class="ghost"><video id="gv" playsinline autoplay muted></video><img id="gi" data-src="${esc(ref)}" alt="" style="opacity:.45"></div>
    <label class="vrange"><span>Riferimento</span><input type="range" id="go" min="0" max="90" value="45"></label>
    <p class="vnote">Allinea l’inquadratura alla foto di riferimento in trasparenza, poi scatta.</p>
    <div class="vact"><button type="button" data-a="gflip">Bordi</button><button type="button" class="pri shoot" data-a="gshot" aria-label="Scatta"></button><button type="button" data-a="vclose">Annulla</button></div>`,
  async e => { const x = e.target.closest('[data-a]')?.dataset.a;
    if (x === 'vclose') vw.close();
    if (x === 'gflip') $('#gi').classList.toggle('edges');
    if (x === 'gshot') {
      const v = $('#gv'); if (!v.videoWidth) return;
      const k = Math.min(1, 1400/Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
      c.width = Math.round(v.videoWidth*k); c.height = Math.round(v.videoHeight*k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      const pid = uid(); await idb.set(pid, c.toDataURL('image/jpeg', .74)); buzz(40); stopCam();
      ctx.add(pid); compare(pid, ref, ctx, 'wipe'); toast('Foto di raccordo salvata');
    } });
  fillImgs(vw);
  $('#go').oninput = e => $('#gi').style.opacity = e.target.value/100;
  try { camStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1920}, height:{ideal:1080}}, audio:false}); const v = $('#gv'); if (v) { v.srcObject = camStream; v.play().catch(()=>{}); } else stopCam(); }
  catch (e) { toast('Consenti l’uso della fotocamera'); vw.close(); }
}

/* ---------- clip matching from card ---------- */
const VIDEO_RE = /\.(mp4|mov|mxf|mts|m2ts|avi|braw|r3d|crm|mkv|insv|lrv)$/i;
const takeEnd = t => t.startAt ? t.startAt + (Number(t.dur)||0)*1000 : t.created;
const takeStart = t => t.startAt || (t.created - (Number(t.dur)||0)*1000);
function parseTCms(tc, fps = 25) { const m = String(tc||'').trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[:;.](\d{1,3})$/) || String(tc||'').trim().match(/^(\d{1,2}):(\d{2}):(\d{2})$/); if (!m) return null; return ((+m[1])*3600 + (+m[2])*60 + (+m[3]))*1000 + (m[4] ? Math.round((+m[4])/(Number(fps)||25)*1000) : 0); }
function videoDur(file) { return new Promise(res => { const v = document.createElement('video'), u = URL.createObjectURL(file); let done = false; const fin = d => { if (done) return; done = true; URL.revokeObjectURL(u); res(isFinite(d) && d > 0 ? d : null); };
  v.preload = 'metadata'; v.onloadedmetadata = () => fin(v.duration); v.onerror = () => fin(null); setTimeout(() => fin(null), 4000); v.src = u; }); }
async function readCardFiles(files, status) {
  files = [...files]; const xml = new Map(), vids = files.filter(f => VIDEO_RE.test(f.name));
  for (const f of files.filter(f => /M01\.XML$/i.test(f.name))) {
    try { const t = await f.text(), cd = t.match(/CreationDate\s+value="([^"]+)"/i), du = t.match(/<Duration\s+value="(\d+)"/i), fr = t.match(/captureFps="([\d.]+)/i);
      if (cd) xml.set(f.name.replace(/M01\.XML$/i, '').toUpperCase(), {start: Date.parse(cd[1]), dur: du ? (+du[1]) / (fr ? parseFloat(fr[1]) : 25) : null}); } catch (e) {}
  }
  const out = []; let i = 0;
  for (const f of vids) {
    i++; if (status) status(`Leggo ${i} di ${vids.length}: ${f.name}`);
    const base = f.name.replace(/\.[^.]+$/, ''), x = xml.get(base.toUpperCase());
    if (x && x.start) { out.push({name: base, file: f.name, start: x.start, end: x.dur ? x.start + x.dur*1000 : null, src: 'xml'}); continue; }
    const dur = /\.(mp4|mov|m4v)$/i.test(f.name) ? await videoDur(f) : null;
    out.push({name: base, file: f.name, end: f.lastModified, start: dur ? f.lastModified - dur*1000 : null, src: 'date'});
  }
  return out;
}
function parseCSVText(txt) {
  const rows = []; let row = [], cell = '', q = false, sep = (txt.split('\n')[0].match(/;/g)||[]).length > (txt.split('\n')[0].match(/,/g)||[]).length ? ';' : ',';
  for (let i = 0; i < txt.length; i++) { const c = txt[i];
    if (q) { if (c === '"' && txt[i+1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
function readCardCSV(txt, dayDate, fps) {
  const rows = parseCSVText(txt.replace(/^﻿/, '')); if (rows.length < 2) return [];
  const H = rows[0].map(h => h.trim().toLowerCase()), col = (...ns) => H.findIndex(h => ns.some(n => h === n || h.includes(n)));
  const cName = col('file name','clip name','filename','name','nome'), cTC = col('start tc','start timecode','timecode in','tc in','start'), cDur = col('duration','durata'), cDate = col('date created','creation date','date modified','data');
  if (cName < 0) return [];
  const [y,m,d] = (dayDate || localDate()).split('-').map(Number), midnight = new Date(y, m-1, d).getTime();
  return rows.slice(1).map(r => { const name = String(r[cName]||'').trim().replace(/\.[^.]+$/, ''); if (!name) return null;
    let start = null, end = null, dur = null;
    if (cDur >= 0) { const v = String(r[cDur]||'').trim(); dur = v.includes(':') ? (parseTCms(v, fps) ?? null) / 1000 : parseFloat(v) || null; }
    if (cTC >= 0) { const ms = parseTCms(r[cTC], fps); if (ms != null) start = midnight + ms; }
    if (start == null && cDate >= 0) { const t = Date.parse(String(r[cDate]).replace(' ', 'T')); if (!isNaN(t)) start = t; }
    if (start != null && dur) end = start + dur*1000;
    return start == null ? null : {name, file: name, start, end, src: 'csv'}; }).filter(Boolean);
}
function matchClips(files, takes, tol = 20000) {
  const diff = (f, t) => f.end != null ? f.end - takeEnd(t) : f.start - takeStart(t);
  const cands = new Set([0]); files.forEach(f => takes.forEach(t => cands.add(Math.round(diff(f, t)/1000)*1000)));
  let best = 0, bestN = -1, bestE = Infinity;
  for (const o of cands) { let n = 0, err = 0;
    for (const f of files) { let m = Infinity; for (const t of takes) { const e = Math.abs(diff(f, t) - o); if (e < m) m = e; } if (m < tol) { n++; err += m; } }
    if (n > bestN || (n === bestN && err < bestE)) { best = o; bestN = n; bestE = err; } }
  const pairs = []; files.forEach(f => takes.forEach(t => { const e = Math.abs(diff(f, t) - best); if (e < tol) pairs.push({f, t, e}); }));
  pairs.sort((a, b) => a.e - b.e); const uf = new Set(), ut = new Set(), res = [];
  for (const x of pairs) if (!uf.has(x.f) && !ut.has(x.t)) { uf.add(x.f); ut.add(x.t); res.push(x); }
  for (const t of takes) { if (ut.has(t) || !t.clip) continue; const f = files.find(x => !uf.has(x) && x.name.toUpperCase() === String(t.clip).toUpperCase()); if (f) { uf.add(f); ut.add(t); res.push({f, t, e: 0, byName: true}); } }
  return {offset: best, pairs: res.sort((a, b) => takeStart(a.t) - takeStart(b.t)), freeFiles: files.filter(f => !uf.has(f)), freeTakes: takes.filter(t => !ut.has(t))};
}
function fmtOffset(ms) { const s = Math.round(Math.abs(ms)/1000); if (s < 5) return 'allineato al telefono'; const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return `${ms > 0 ? 'avanti' : 'indietro'} di ${h ? h+'h ' : ''}${m ? m+'m ' : ''}${x}s rispetto al telefono`; }
function clipMatchDlg(onDone) {
  const p = P(), d = D(), dayTakes = p.takes.filter(t => t.dayId === d.id);
  const cams = [...new Set(dayTakes.flatMap(camsOf))];
  // a view of each take carrying the chosen camera's clip; writes go back to the real take
  const views = () => dayTakes.filter(t => !st.cam || camsOf(t).includes(st.cam)).map(t => { const c = st.cam || t.cam; return {...t, cam:c, clip:clipFor(t, c), _t:t}; });
  const st = {cam: cams.length > 1 ? cams[0] : '', card: '', files: null, result: null, checked: new Set(), msg: ''};
  const back = () => { if (onDone) onDone(); };
  const draw = () => {
    const takes = views(), r = st.result;
    openDlg(`<div class="dh"><h2>Abbina clip · G${esc(d.n)}</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p class="note" style="margin:-4px 0 12px">Carica i file della card: l'app confronta l'orario di ogni clip con quello dei ciak e propone i nomi. Con le Sony legge anche i file XML della card, che hanno l'ora esatta. Funziona meglio dal computer, con la card o la cartella copiata.</p>
      <div class="grid2">${cams.length > 1 ? `<label class="fld"><span>Camera di questa card</span><select name="cam">${cams.map(c => `<option ${c===st.cam?'selected':''}>${esc(c)}</option>`).join('')}<option value="" ${!st.cam?'selected':''}>Tutte</option></select></label>` : ''}
        <label class="fld"><span>Nome card (facoltativo)</span><input name="card" value="${esc(st.card)}" placeholder="A002"></label></div>
      <div class="exp" style="margin-top:10px">
        <label class="btn">Cartella della card<small>dal computer</small><input type="file" webkitdirectory multiple hidden id="cmDir"></label>
        <label class="btn">File video<small>selezione multipla</small><input type="file" multiple accept="video/*,.mxf,.mts,.braw,.r3d,.crm,.xml,.XML" hidden id="cmFiles"></label>
        <label class="btn">CSV da Resolve<small>File Name + Start TC</small><input type="file" accept=".csv,text/csv" hidden id="cmCsv"></label>
      </div>
      <p class="note" id="cmMsg">${esc(st.msg || `${takes.length} ciak da abbinare${st.cam ? ' per la camera ' + st.cam : ''}.`)}</p>
      ${r ? `<div class="card" style="margin-top:8px"><b>${r.pairs.length} abbinamenti · ${r.pairs.filter(x => x.t.clip && x.t.clip.toUpperCase() === x.f.name.toUpperCase()).length} previste giuste · ${r.pairs.filter(x => x.t.clip && x.t.clip.toUpperCase() !== x.f.name.toUpperCase()).length} da correggere</b><p class="note" style="margin:2px 0 8px">Orologio camera ${esc(fmtOffset(r.offset))}${r.freeFiles.length ? ` · ${r.freeFiles.length} clip senza ciak` : ''}${r.freeTakes.length ? ` · ${r.freeTakes.length} ciak senza clip` : ''}</p>
        <div class="mlist">${r.pairs.map((x, i) => `<label class="mrow"><input type="checkbox" data-i="${i}" ${st.checked.has(i)?'checked':''}><span class="mt">Sc.${esc(x.t.scene)}/${esc(x.t.shot)}/T${esc(x.t.take)}<small>${esc(x.t.time||'')}${x.t.cam?' · Cam '+esc(x.t.cam):''}</small></span><span class="mf ${x.t.clip && x.t.clip.toUpperCase() !== x.f.name.toUpperCase() ? 'fix' : 'same'}">${esc(x.f.name)}<small>${!x.t.clip ? 'nuova' : x.t.clip.toUpperCase() === x.f.name.toUpperCase() ? '✓ come prevista' : 'prevista ' + esc(x.t.clip)}${x.byName ? ' · per nome' : ' · ' + Math.round(x.e/1000) + 's'}</small></span></label>`).join('')}</div></div>` : ''}
      <div class="dact"><button type="button" class="btn" data-a="close">${onDone ? 'Indietro' : 'Annulla'}</button><button type="button" class="btn pri" data-a="apply" ${r && r.pairs.length ? '' : 'disabled'}>Applica ${r ? st.checked.size : ''}</button></div>`,
    e => { const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'close') { closeDlg(); back(); }
      if (b.dataset.a === 'apply' && st.result) {
        let n = 0, fixed = 0; st.result.pairs.forEach((x, i) => { if (!st.checked.has(i)) return; if (x.t.clip && x.t.clip.toUpperCase() !== x.f.name.toUpperCase()) fixed++; const o = x.t._t, c = x.t.cam; setClip(o, c, x.f.name); if (c === o.cam) { o.clipOk = true; if (st.card) o.card = st.card; } else (o.xok = o.xok || {})[c] = true; n++; });
        save(); closeDlg(); render(); toast(`${n} clip verificate${fixed ? ` · ${fixed} corrette` : ''}`); back(); }
    });
    dform.onchange = async e => {
      const t = e.target;
      if (t.name === 'cam') { st.cam = t.value; st.result = null; st.checked.clear(); draw(); return; }
      if (t.name === 'card') { st.card = t.value.trim(); return; }
      if (t.dataset.i != null) { const i = +t.dataset.i; t.checked ? st.checked.add(i) : st.checked.delete(i); dform.querySelector('[data-a=apply]').textContent = `Applica ${st.checked.size}`; return; }
      if (t.id === 'cmDir' || t.id === 'cmFiles' || t.id === 'cmCsv') {
        st.card = String(new FormData(dform).get('card')||'').trim();
        const msg = x => { const m = $('#cmMsg'); if (m) m.textContent = x; };
        let files = [];
        if (t.id === 'cmCsv') { const f = t.files[0]; if (f) files = readCardCSV(await f.text(), d.date, p.fps); }
        else files = await readCardFiles(t.files, msg);
        if (!files.length) { st.msg = t.id === 'cmCsv' ? 'Nel CSV non trovo colonne “File Name” e “Start TC” o una data.' : 'Nessun file video trovato.'; st.result = null; draw(); return; }
        const takesNow = views();
        st.result = matchClips(files, takesNow); st.checked = new Set(st.result.pairs.map((_, i) => i));
        st.msg = `${files.length} clip lette.`; draw();
      }
    };
  };
  draw();
}

/* ---------- close the day ---------- */
async function deliverMany(items) {
  const files = items.map(x => new File([x.blob], x.name, {type: x.blob.type}));
  if (isTouch && navigator.canShare && navigator.canShare({files})) { try { await navigator.share({files, title: items[0].name}); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  for (const x of items) { await deliver(x.blob, x.name); await new Promise(r => setTimeout(r, 400)); }
  return true;
}
function closeDay() {
  const p = P(), d = D();
  const st = {backup: true};
  const draw = () => {
    const ts = p.takes.filter(t => t.dayId === d.id).sort(byTime), unr = ts.filter(t => !t.rating && !isVoid(t)), noclip = ts.filter(t => !t.clip), unver = ts.filter(t => t.clip && !t.clipOk);
    const shotScenes = [...new Set(ts.map(t => String(t.scene)))].sort(natCmp), planned = shotScenes.map(n => p.scenes.find(s => String(s.num) === n)).filter(Boolean);
    const ok = v => `<i class="ck ${v ? 'ok' : 'todo'}">${v ? '✓' : '!'}</i>`;
    const tf = (k, l) => `<div class="tfld"><label class="fld"><span>${l}</span><input type="time" data-df="${k}" data-day="${esc(d.id)}" value="${esc(d[k])}"></label><button type="button" class="now" data-a="wnow" data-k="${k}">Ora</button></div>`;
    openDlg(`<div class="dh"><h2>Chiudi giornata ${esc(d.n)}</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p class="note" style="margin:-4px 0 12px">${esc(fmtDate(d.date))} · ${ts.length} ciak · ${fmtLong(sumDur(ts))} girati${d.closed ? ' · già chiusa alle ' + new Date(d.closed).toLocaleTimeString(loc(),{hour:'2-digit',minute:'2-digit'}) : ''}</p>
      <section class="wstep"><h3>${ok(d.call && d.first && d.wrap)} Orari</h3><div class="times">${tf('call','Convocazione')}${tf('first','Primo ciak')}${tf('wrap','Fine riprese')}</div></section>
      <section class="wstep"><h3>${ok(!unr.length)} Valutazioni</h3>${unr.length ? `<p class="note" style="margin:0 0 6px">${unr.length} ciak senza valutazione:</p>${unr.map(t => `<div class="wrow"><span>Sc.${esc(t.scene)}/${esc(t.shot)}/T${esc(t.take)} <small>${esc(t.time||'')}</small></span><span class="rpick h">${Object.keys(R).map(k => `<button type="button" class="${k}" data-a="wrate" data-id="${esc(t.id)}" data-r="${k}">${R[k].s}</button>`).join('')}</span></div>`).join('')}` : '<p class="note" style="margin:0">Tutti i ciak sono valutati.</p>'}</section>
      <section class="wstep"><h3>${ok(!noclip.length && !unver.length)} Nomi clip</h3><p class="note" style="margin:0 0 8px">${[noclip.length && `${noclip.length} ciak senza nome clip`, unver.length && `${unver.length} clip previste da verificare con la card`].filter(Boolean).join(' · ') || 'Tutte le clip sono verificate con la card.'}</p>${noclip.length || unver.length ? '<button type="button" class="btn sm" data-a="wclips">Verifica con i file della card</button>' : ''}</section>
      <section class="wstep"><h3>${ok(planned.length ? !planned.some(s => !s.done) : !shotScenes.length)} Scene di oggi</h3>${planned.length ? planned.map(s => `<div class="wrow"><span>Scena ${esc(s.num)} <small>${esc(s.desc||s.set||'')}</small></span><button type="button" class="chk ${s.done?'on':''}" data-a="wdone" data-id="${esc(s.id)}" aria-label="Completata">✓</button></div>`).join('') : `<p class="note" style="margin:0">${shotScenes.length ? 'Le scene girate oggi non sono nel piano scene.' : 'Nessuna scena girata.'}</p>`}</section>
      <section class="wstep"><h3>Note di giornata</h3>${dwrap(`<textarea data-df="notes" data-day="${esc(d.id)}" rows="3" placeholder="Ritardi, problemi, cambi di piano, raccordi da ricordare">${esc(d.notes)}</textarea>`)}</section>
      <label class="tog" style="border:0"><div><b>Allega il backup del progetto</b><span>Un file .json da conservare: contiene anche foto e note vocali.</span></div><button type="button" class="sw ${st.backup?'on':''}" data-a="wbk" aria-pressed="${st.backup}"></button></label>
      <div class="dact"><button type="button" class="btn" data-a="close">Più tardi</button><button type="button" class="btn pri" data-a="wgo">Crea PDF e condividi</button></div>`,
    async e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'close') closeDlg();
      if (a === 'wnow') { d[b.dataset.k] = hhmm(); save(); draw(); }
      if (a === 'wrate') { const t = p.takes.find(x => x.id === b.dataset.id); if (t) { t.rating = b.dataset.r; save(); buzz(15); draw(); } }
      if (a === 'wdone') { const s = p.scenes.find(x => x.id === b.dataset.id); if (s) { s.done = !s.done; save(); draw(); } }
      if (a === 'wbk') { st.backup = !st.backup; b.classList.toggle('on', st.backup); }
      if (a === 'wclips') { closeDlg(); clipMatchDlg(() => closeDay()); }
      if (a === 'wgo') {
        b.disabled = true; b.textContent = 'Preparo…';
        const items = [], pdf = await exportPDF(false, true); if (pdf) items.push(pdf);
        if (st.backup) { const bk = await backup(true); if (bk) items.push(bk); }
        if (!items.length) { b.disabled = false; b.textContent = 'Crea PDF e condividi'; return; }
        closeDlg(); const sent = await deliverMany(items);
        if (sent !== false) { if (st.backup) p.backupAt = Date.now(); d.closed = Date.now(); if (!d.wrap) d.wrap = hhmm(); save(); render(); toast(`Giornata ${d.n} chiusa`); }
      }
    });
  };
  draw();
}

function newCardDlg() {
  const s = P().slate, nextCard = s.card ? incClip(s.card) : 'A001';
  openDlg(`<div class="dh"><h2>Nuova card</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="note" style="margin:-4px 0 12px">Quando cambi card, scrivi il nome della nuova card e la prima clip che la camera registrerà. Molte camere (Sony comprese) continuano la numerazione: controlla sul display.</p>
    <div class="grid2"><label class="fld"><span>Card</span><input name="card" value="${esc(nextCard)}" autocapitalize="characters"></label>
      <label class="fld"><span>Prima clip sulla card</span><input name="clip" value="${esc(s.clip)}" placeholder="C0001" autocapitalize="characters"></label></div>
    <div class="dact"><button type="button" class="btn" data-a="close">Annulla</button><button type="button" class="btn pri" data-a="ok">Usa questa card</button></div>`,
  e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'close') closeDlg();
    if (a === 'ok') { const fd = new FormData(dform); s.card = String(fd.get('card')||'').trim(); s.clip = String(fd.get('clip')||'').trim(); save(); closeDlg(); vCiak(); toast(`Card ${s.card}${s.clip ? ' · prossima clip ' + s.clip : ''}`); } });
}
/* ---------- batch edit: many takes at once (lens swap, wrong slate, skipped clip) ---------- */
function batchEdit() {
  const p = P(), ts = p.takes.filter(t => selIds.has(t.id)).sort(byTime); if (!ts.length) return;
  const cam = {}, f = {scene:'', shot:'', take:''}, fc = {}; let conv = ''; // conv: convert shot names to another slate format, keeping the sequence // fc: new first clip name per camera
  const selCams = [...new Set(ts.flatMap(camsOf))], tsOf = c => ts.filter(t => camsOf(t).includes(c));
  const clipOf = (i, start) => { let v = start; for (let n = 0; n < i; n++) v = incClip(v); return v; };
  const preview = () => {
    const out = [];
    selCams.filter(c => fc[c]).forEach(c => { const l = tsOf(c); out.push((selCams.length > 1 ? `Cam ${c}: ` : '') + l.slice(0, 3).map((t, i) => `${isVoid(t) ? '∅' : 'T' + t.take}: ${clipFor(t, c) || '—'} → ${clipOf(i, fc[c])}`).join(' · ') + (l.length > 3 ? ` … fino a ${clipOf(l.length - 1, fc[c])}` : '')); });
    if (conv && !f.shot) { const sh = [...new Map(ts.map(t => [t.scene + '|' + t.shot, t])).values()]; out.push(`Inq. ${sh.map(t => t.shot).join(', ')} → ${sh.map(t => seqShot(ts, t, conv, f.scene)).join(', ')}`); }
    if (f.take) { const real = ts.filter(t => !isVoid(t)); out.push(`Take ${real.map(t => t.take).join(', ')} → ${real.map((_, i) => (parseInt(f.take) || 1) + i).join(', ')}`); }
    return out.join('<br>');
  };
  const draw = () => {
    const cs = camSummary(cam);
    openDlg(`<div class="dh"><h2>Modifica ${ts.length} take</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
      <p class="note" style="margin:-6px 0 4px">Cambia solo quello che compili: il resto dei take resta com’è.</p>
      <button type="button" class="camsum2" data-a="cam"><span>Camera e setup ›</span><b>${esc(cs ? 'Da cambiare: ' + cs : 'Es. ottica diversa, diaframma, ISO, FPS…')}</b></button>
      <h3 class="cgh">Ciak</h3>
      <div class="grid2"><label class="fld"><span>Scena</span><input name="scene" value="${esc(f.scene)}" placeholder="non cambiare"></label><label class="fld"><span>Inquadratura</span><input name="shot" value="${esc(f.shot)}" placeholder="non cambiare" autocapitalize="characters"></label></div>
      <p class="fld" style="margin:10px 0 6px"><span>Oppure converti il formato (A → 1, B → 2…)</span></p>
      <div class="seg">${SHOT_STYLES.map(([k, code]) => `<button type="button" class="${conv === k ? 'on' : ''}" data-a="conv" data-v="${k}">${code}</button>`).join('')}</div>
      <h3 class="cgh">Rinumera in sequenza</h3>
      <div class="grid2">${selCams.map(c => `<label class="fld"><span>Clip${selCams.length > 1 ? ' cam ' + esc(c) : ''}, a partire da</span><input name="clip_${esc(c)}" value="${esc(fc[c]||'')}" placeholder="${esc(clipFor(tsOf(c)[0], c) || 'C0001')}" autocapitalize="characters" autocomplete="off"></label>`).join('')}<label class="fld"><span>Numero take, a partire da</span><input name="take" value="${esc(f.take)}" placeholder="non cambiare" inputmode="numeric"></label></div>
      <p class="note" id="bprev">${preview()}</p>
      <p class="note">Clip saltata? Seleziona i take dal primo sbagliato in poi (“Da qui in poi”) e scrivi il nome clip giusto: gli altri seguono in ordine di ripresa.</p>
      <div class="dact"><button type="button" class="btn" data-a="close">Annulla</button><button type="button" class="btn pri" data-a="ok">Applica a ${ts.length} take</button></div>`,
    e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'close') closeDlg();
      if (a === 'cam') camSheet(cam, {back: draw, title: `Camera · ${ts.length} take`, hint: 'Compila solo i valori da cambiare: quelli vuoti restano come sono in ogni take.'});
      if (a === 'ok') apply();
      if (a === 'conv') { conv = conv === b.dataset.v ? '' : b.dataset.v; f.shot = ''; draw(); }
    });
    dform.oninput = e => { const n = e.target.name, v = e.target.value.trim(); if (n in f) f[n] = v; else if (n?.startsWith('clip_')) fc[n.slice(5)] = v; else return; $('#bprev').innerHTML = preview(); };
  };
  const apply = () => {
    const keys = CAM_GROUPS.flatMap(g => g[1]).map(([k]) => k).filter(k => cam[k]);
    const clipCams = selCams.filter(c => fc[c]);
    if (!keys.length && !cam.cams?.length && !f.scene && !f.shot && !conv && !clipCams.length && !f.take) { toast('Non hai cambiato niente'); return; }
    const before = ts.map(t => JSON.parse(JSON.stringify(t)));
    let n = 0;
    ts.forEach((t, i) => {
      keys.forEach(k => t[k] = cam[k]);
      if (cam.cams?.length) { t.cams = [...cam.cams]; t.cam = cam.cam; }
      if (f.scene) t.scene = f.scene;
      if (f.shot) t.shot = f.shot; else if (conv) t.shot = seqShot(ts, t, conv);
      if (f.take && !isVoid(t)) t.take = String((parseInt(f.take) || 1) + n++);
      t.updated = Date.now();
    });
    clipCams.forEach(c => tsOf(c).forEach((t, i) => { setClip(t, c, clipOf(i, fc[c])); if (c === t.cam) t.clipOk = false; else if (t.xok) delete t.xok[c]; }));
    // renumbered up to the latest take: the slate's next clip follows on
    const sl = p.slate, prevClips = [sl.clip, {...(sl.xclips||{})}], latest = [...p.takes].sort(byTime).pop();
    if (ts[ts.length - 1] === latest) clipCams.forEach(c => { if (camsOf(latest).includes(c)) setClip(sl, c, incClip(clipFor(latest, c))); });
    const moved = clipCams.filter(c => ts[ts.length - 1] === latest).map(c => clipFor(sl, c)).filter(Boolean);
    p.undo = {at: Date.now(), takes: before, slate: prevClips}; // stays until the next batch edit: the toast alone is too quick
    save(); closeDlg(); selMode = false; selIds.clear(); render();
    toast(`${ts.length} take modificati${moved.length ? ' · prossima clip ' + moved.join(', ') : ''}`, 'Annulla', () => undoBatch(p));
  };
  draw();
}
function undoBatch(p) {
  const u = p.undo; if (!u) return;
  u.takes.forEach(o => { const t = p.takes.find(x => x.id === o.id); if (!t) return; for (const k in t) if (!(k in o)) delete t[k]; Object.assign(t, o); });
  [p.slate.clip, p.slate.xclips] = u.slate; delete p.undo; save(); render(); toast(`Modifica annullata su ${u.takes.length} take`);
}
/* ---------- slate format, switchable mid-shoot ---------- */
function setShotStyle(p, style) {
  p.shotStyle = style; p.slate.shot = convShot(p.slate.shot, style, p.slate.scene); save();
  toast(`Formato ${SHOT_STYLES.find(x => x[0] === style)[1]} · ora Sc. ${p.slate.scene} / Inq. ${p.slate.shot}`);
}
function fmtDlg() {
  const p = P();
  openDlg(`<div class="dh"><h2>Formato ciak</h2><button type="button" class="x" data-a="close" aria-label="Chiudi">✕</button></div>
    <p class="note" style="margin:-6px 0 12px">Scena · inquadratura · take. Puoi cambiarlo quando vuoi: la lavagna si converte subito (A = 1 = ${esc(p.slate.scene)}A).</p>
    <p class="note" style="margin:-6px 0 12px">Con 1-1A-1 l’inquadratura ha due tasti: <b>N°</b> cambia il numero (1A → 2A), <b>Lett.</b> la lettera (1A → 1B). Puoi anche toccare il riquadro e scrivere quello che vuoi, es. 12C o 4bis.</p>
    <div class="fmtopts">${SHOT_STYLES.map(([k, code, l, ex]) => `<button type="button" class="fmtopt ${p.shotStyle === k ? 'on' : ''}" data-a="pickfmt" data-v="${k}"><b>${code}</b><span>${l}<small>${ex}</small></span></button>`).join('')}</div>
    <p class="note">I ciak già salvati restano come sono. Per convertirli: Seleziona nella lista, poi Modifica → Converti il formato.</p>`,
  e => { const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'close') closeDlg();
    if (b.dataset.a === 'pickfmt') { setShotStyle(p, b.dataset.v); closeDlg(); vCiak(); } });
}
// takes changed since the last backup file, once there are many or the oldest is a few hours old: the data lives only in this browser
const backupDue = p => { const ts = p.takes.map(t => Math.max(t.created || 0, t.updated || 0)).filter(x => x > (p.backupAt || 0));
  return ts.length >= 20 || (ts.length && Date.now() - Math.min(...ts) > 4 * 36e5) ? ts.length : 0; };
/* ---------- trash ---------- */
function trashTake(p, t, reason) {
  const i = p.takes.indexOf(t); if (i < 0) return;
  p.takes.splice(i, 1); p.trash.push({...t, deletedAt:Date.now(), reason:reason||''}); save(); render();
  toast(`Sc.${t.scene}/${t.shot}/T${t.take} nel Cestino`, 'Annulla', () => restoreTake(p, t.id));
}
function restoreTake(p, id) {
  const i = p.trash.findIndex(x => x.id === id); if (i < 0) return;
  const t = p.trash.splice(i, 1)[0]; delete t.deletedAt; delete t.reason;
  if (!p.days.some(d => d.id === t.dayId)) t.dayId = D().id;
  p.takes.push(t); save(); render(); toast(`Ripristinato Sc.${t.scene}/${t.shot}/T${t.take}`);
}
/* ---------- global actions ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.dataset.a === 'dict') { dictate(b); return; }
  if (dform.contains(b)) return;
  const a = b.dataset.a, p = P(), s = p?.slate;
  switch (a) {
    case 'sc+': case 'sc-': s.scene = stepNum(s.scene, a === 'sc+' ? 1 : -1); s.shot = firstShot(p, s.scene); s.take = nextTake(p, s.scene, s.shot); save(); vCiak(); break;
    case 'sh+': s.shot = nextShot(s.shot); s.take = nextTake(p, s.scene, s.shot); save(); vCiak(); break;
    case 'sh-': s.shot = prevShot(s.shot); s.take = nextTake(p, s.scene, s.shot); save(); vCiak(); break;
    case 'sn+': case 'sn-': s.shot = stepShotNum(s.shot, a === 'sn+' ? 1 : -1); s.take = nextTake(p, s.scene, s.shot); save(); vCiak(); break;
    case 'tk+': setSlate('take', (parseInt(s.take)||0) + 1); break;
    case 'tk-': setSlate('take', Math.max(1, (parseInt(s.take)||2) - 1)); break;
    case 'newshot': s.shot = nextShot(s.shot); s.take = nextTake(p, s.scene, s.shot); save(); vCiak(); toast(`Nuova inquadratura ${s.shot}`); break;
    case 'qset': { const k = b.dataset.k, v = b.dataset.v; s[k] = s[k] === v ? '' : v; if (s[k]) pushRecent(k, v); buzz(8); save(); vCiak(); break; }
    case 'card+': { const c = b.dataset.c || s.cam, old = cardFor(s, c), nw = incClip(old || (c || 'A') + '000'), v = clipFor(s, c);
      if (c === s.cam) s.card = nw; else (s.xcards = s.xcards || {})[c] = nw;
      // ARRI/RED style names carry the roll (A001C014): new roll, clips restart at 001; Sony-style names just keep counting
      const re = new RegExp('^' + old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([A-Z])(\\d+)');
      if (old && re.test(v)) setClip(s, c, v.replace(re, (m, l, d) => nw + l + '1'.padStart(d.length, '0')));
      save(); vCiak(); toast(`Cam ${c || 'A'}: nuova card ${nw}`); break; }
    case 'pt': { if (!s.recStart) { toast('Il Marker segna un punto durante il take: prima premi Motore'); break; } const k = mkTypes(p).find(y => y.id === b.dataset.k) || mkTypes(p)[0], x = {o: Math.round((Date.now() - s.recStart) / 100) / 10, n: '', k: k.id}; (s.pts = s.pts || []).push(x); save(); buzz(25);
      const c = b.querySelector('small'); if (c) c.textContent = b.dataset.k ? s.pts.filter(y => mkOf(p, y) === k).length : s.pts.length;
      toast(`${k.name} ${fmtClock(x.o * 1000)}`, 'Annulla', () => { s.pts = s.pts.filter(y => y !== x); save(); vCiak(); }); break; }
    case 'rec':
      if (s.recStart) { s.lastDur = (Date.now() - s.recStart)/1000; s.recStart = null; buzz(15); }
      else { if (s.lastDur > 0) saveTake(null); s.recStart = Date.now(); s.lastDur = 0; s.pts = []; if (p.tcAuto) startTC(p, s, s.fps || p.fps); else { s.tcStart = ''; s.xtcStart = {}; } buzz(40); }
      save(); vCiak(); break;
    case 'stag': { const t = b.dataset.t; s.tags = s.tags.includes(t) ? s.tags.filter(x => x !== t) : [...s.tags, t]; save(); b.classList.toggle('on'); break; }
    case 'save': saveTake(b.dataset.r); break;
    case 'filter': S.filter = b.dataset.f; save(); renderList(); break;
    case 'rate': { const t = p.takes.find(x => x.id === b.dataset.id); if (!t) break; const old = t.rating; t.rating = t.rating === b.dataset.r ? null : b.dataset.r; t.updated = Date.now(); save(); buzz(15); render();
      toast(`Sc.${t.scene}/${t.shot}/T${t.take} → ${t.rating ? R[t.rating].l : 'senza valutazione'}`, 'Annulla', () => { t.rating = old; save(); render(); }); break; }
    case 'edit': editTake(b.dataset.id); break;
    case 'selmode': selMode = !selMode; selIds.clear(); renderList(); break;
    case 'tsel': { const id = b.dataset.id; selIds.has(id) ? selIds.delete(id) : selIds.add(id); buzz(8); renderList(); break; }
    case 'selgrp': { const ids = b.dataset.ids.split(' '), all = ids.every(i => selIds.has(i)); ids.forEach(i => all ? selIds.delete(i) : selIds.add(i)); buzz(8); renderList(); break; }
    case 'selscene': { const ids = p.takes.filter(t => t.dayId === D().id && String(t.scene) === b.dataset.scene).map(t => t.id), all = ids.every(i => selIds.has(i)); ids.forEach(i => all ? selIds.delete(i) : selIds.add(i)); buzz(8); renderList(); toast(all ? `Scena ${b.dataset.scene}: ${ids.length} take tolti` : `Scena ${b.dataset.scene}: ${ids.length} take selezionati`); break; }
    case 'selall': { const ids = p.takes.filter(t => t.dayId === D().id).map(t => t.id); selIds = ids.every(i => selIds.has(i)) ? new Set() : new Set(ids); renderList(); break; }
    case 'selfrom': { const day = p.takes.filter(t => t.dayId === D().id).sort(byTime), i = day.findIndex(t => selIds.has(t.id)); day.slice(i).forEach(t => selIds.add(t.id)); renderList(); toast(`${selIds.size} take, dal primo selezionato in poi`); break; }
    case 'batch': batchEdit(); break;
    case 'undobatch': undoBatch(P()); break;
    case 'fav': { const t = p.takes.find(x => x.id === b.dataset.id); if (!t) break; t.fav = !t.fav; if (t.fav && !t.rating) t.rating = 'ok'; save(); buzz(15); render(); toast(t.fav ? `★ Scelta regia: Sc.${t.scene}/${t.shot}/T${t.take}` : 'Scelta regia rimossa'); break; }
    case 'setup': camSheet(); break;
    case 'noclip': p.noClip = true; rollsOpenV = false; save(); vCiak(); toast('Roll e file resta chiuso: aprilo quando ti serve'); break;
    case 'tagsall': tagsAll = !tagsAll; vCiak(); break;
    case 'rolls': rollsOpenV = !b.classList.contains('open'); vCiak(); break;
    case 'rolltype': rollType = !rollType; vCiak(); break;
    case 'cl+': case 'cl-': { const c = b.dataset.c || s.cam, v = clipFor(s, c); if (!v) { toast('Scrivi prima il nome della clip'); break; } setClip(s, c, a === 'cl+' ? incClip(v) : decClip(v)); save(); vCiak(); break; }
    case 'newcard': newCardDlg(); break;
    case 'void': {
      const d = D(), now = Date.now(), start = s.recStart || now, dur = s.recStart ? Math.round((now - s.recStart)/100)/10 : null;
      const t = {id:uid(), kind:'void', dayId:d.id, scene:String(s.scene).trim(), shot:String(s.shot).trim(), take:'', cam:s.cam, cams:camsOf(s), card:s.card, body:s.body||'', clip:s.clip||'', xclips:xclipsNow(s), xcards:xcardsNow(s), clipOk:false, tc:s.tcStart || '', xtc:{...(s.xtcStart||{})}, lens:s.lens,
        startAt:start, dur, rating:null, fav:false, tags:[], notes:'', photos:[], audio:[], time:hhmm(new Date(start)), created:now};
      const prevClips = [s.clip, {...(s.xclips||{})}]; p.takes.push(t); advanceClips(s); s.recStart = null; s.lastDur = 0; s.pts = []; s.tcStart = ''; s.xtcStart = {}; save(); buzz([15,30,15]); vCiak();
      toast(`Clip a vuoto${t.clip ? ' ' + t.clip : ''} registrata`, 'Annulla', () => { p.takes = p.takes.filter(x => x !== t); [s.clip, s.xclips] = prevClips; save(); vCiak(); });
      break; }
    case 'mrec': memoToggle(b, m => { if (m) { s.audio = [...(s.audio||[]), m]; save(); toast('Nota vocale allegata al prossimo ciak'); } vCiak(); }); break;
    case 'mplay': memoPlay(b, b.dataset.mid); break;
    case 'mdel': idb.del(b.dataset.mid).catch(()=>{}); s.audio = (s.audio||[]).filter(x => x.id !== b.dataset.mid); save(); vCiak(); break;
    case 'dslate': openSlate(); break;
    case 'importscript': importScript(); break;
    case 'resolve': exportResolve(); break;
    case 'editor': exportEditor(b.dataset.all === '1'); break;
    case 'claudemd': exportClaude(b.dataset.all === '1'); break;
    case 'ale': exportALE(b.dataset.all === '1'); break;
    case 'shotstyle': setShotStyle(p, b.dataset.v); if (dlg.open) closeDlg(); render(); break;
    case 'fmt': fmtDlg(); break;
    case 'camt': if (toggleCam(s, b.dataset.v)) { fillCams(s); save(); buzz(8); vCiak(); } else toast('Almeno una camera deve girare'); break;
    case 'tcauto': p.tcAuto = !p.tcAuto; save(); vProgetto(); break;
    case 'tcsync': tcDlg(); break;
    case 'lockmk': await setLockMk(!lockMk); render(); break;
    case 'wake': S.wake = !S.wake; save(); setWake(S.wake); render(); break;
    case 'addscene': editScene(null); break;
    case 'editscene': editScene(b.dataset.id); break;
    case 'done': { const sc = p.scenes.find(x => x.id === b.dataset.id); if (!sc) break; // tap cycles: da girare → parziale → completata
      if (sc.done) { sc.done = false; sc.partial = false; sc.doneDay = ''; } else if (sc.partial) { sc.partial = false; sc.done = true; sc.doneDay = D().id; } else sc.partial = true;
      save(); vScene(); buzz(8); toast(`Sc. ${sc.num}: ${sc.done ? 'completata oggi' : sc.partial ? 'parziale' : 'da girare'}`); break; }
    case 'fromshotlist': { let sl; try { sl = Object.values(JSON.parse(localStorage.getItem('shotlist.v1')).projects).find(x => tnorm(x?.title) === tnorm(p.title)); } catch (x) {}
      if (!sl) { toast(`Nessuna shot list con il titolo «${p.title}»`); break; }
      const was = JSON.stringify(p.scenes), n = fromShotList(p, sl); save(); render();
      toast(`${n} inquadrature previste da Shot List`, 'Annulla', () => { p.scenes = JSON.parse(was); save(); render(); }); break; }
    // inquadratura prevista → lavagna: scena, inquadratura, take, taglio, ottica e movimento già scritti
    case 'plshoot': { const sc = p.scenes.find(x => x.id === b.dataset.s), x = sc?.plan?.find(y => y.id === b.dataset.id); if (!x) break;
      s.scene = String(sc.num); s.shot = plShot(p, sc, x); s.take = nextTake(p, s.scene, s.shot);
      if (x.size) s.size = x.size; if (x.lens) s.lens = x.lens; if (x.move) s.move = x.move;
      S.tab = 'ciak'; save(); render(); scrollTo({top:0}); break; }
    case 'shoot': { const n = b.dataset.n; if (String(s.scene) !== n) { s.scene = n; const last = p.takes.filter(t => String(t.scene) === n && !isVoid(t)).sort(byTime).pop(); s.shot = last ? last.shot : firstShot(p, n); s.take = last ? (parseInt(last.take)||0) + 1 : 1; } S.tab = 'ciak'; save(); render(); scrollTo({top:0}); break; }
    case 'now': { const d = D(); d[b.dataset.k] = hhmm(); save(); vReport(); break; }
    case 'pdfday': exportPDF(false); break;
    case 'pdfall': exportPDF(true); break;
    case 'xlsx': exportXLSX(); break;
    case 'docx': exportDoc('docx'); break;
    case 'mdx': exportDoc('md'); break;
    case 'csvx': exportDoc('csv'); break;
    case 'backup': backup(); break;
    case 'addday': { const last = [...p.days].sort((a,b)=>natCmp(a.date,b.date)).pop(); let dt = localDate(); if (last && last.date >= dt) { const [y,m,dd] = last.date.split('-').map(Number); dt = localDate(new Date(y, m-1, dd+1)); }
      const nd = newDay(Math.max(...p.days.map(x=>Number(x.n)||0)) + 1, dt); nd.location = last?.location || ''; p.days.push(nd); p.dayId = nd.id; save(); render(); toast(`Giornata ${nd.n} aggiunta`); break; }
    case 'pickday': p.dayId = b.dataset.id; save(); render(); break;
    case 'delday': { const d = p.days.find(x => x.id === b.dataset.id); const n = p.takes.filter(t => t.dayId === d.id).length;
      if (!(await holdConfirm({title:`Eliminare la giornata ${d.n}?`, msg: n ? `I suoi ${n} ciak vanno nel Cestino e potrai ripristinarli in un'altra giornata.` : 'La giornata non ha ciak.'}))) break;
      const now = Date.now(); p.takes.filter(t => t.dayId === d.id).forEach(t => p.trash.push({...t, deletedAt:now, reason:`Giornata ${d.n} eliminata`}));
      p.takes = p.takes.filter(t => t.dayId !== d.id); p.days = p.days.filter(x => x !== d); if (p.dayId === d.id) p.dayId = p.days[0].id; save(); render(); toast('Giornata eliminata'); break; }
    case 'restore': restoreTake(p, b.dataset.id); break;
    case 'closeday': closeDay(); break;
    case 'clipmatch': clipMatchDlg(); break;
    case 'purge': { const t = p.trash.find(x => x.id === b.dataset.id); if (!t) break;
      if (!(await holdConfirm({title:`Cancellare per sempre Sc.${t.scene}/${t.shot}/T${t.take}?`, msg:'Il ciak, le sue foto e le note vocali spariscono definitivamente. Non si può annullare.', label:'Tieni premuto per cancellare per sempre'}))) break;
      [...(t.photos||[]), ...(t.audio||[]).map(m => m.id)].forEach(k => idb.del(k).catch(()=>{})); p.trash = p.trash.filter(x => x !== t); save(); render(); toast('Cancellato definitivamente'); break; }
    case 'newproj': newProjectDlg(); break;
    case 'openproj': openProject(b.dataset.id); break;
    case 'undo': undoLast(); break;
    case 'mkadd': { p.mk = [...mkTypes(p)]; const used = new Set(p.mk.map(k => k.color)); p.mk.push({id: uid(), name: 'Marker', color: Object.keys(MKCOL).find(c => !used.has(c)) || 'Blue'}); save(); vProgetto(); break; }
    case 'mkdel': { const k = mkTypes(p).find(x => x.id === b.dataset.id), was = [...mkTypes(p)];
      p.mk = mkTypes(p).filter(x => x !== k); save(); vProgetto(); toast(`Pulsante ${k.name} eliminato`, 'Annulla', () => { p.mk = was; save(); vProgetto(); }); break; }
    case 'home': if (S.view === 'home') location.href = '../app/'; else goHome(); break;
    case 'delproj': { const x = S.projects.find(y => y.id === b.dataset.id); if (!(await holdConfirm({title:`Eliminare “${x.title}”?`, msg:`Si cancellano definitivamente ${x.takes.length} ciak, scene, foto e note vocali. Questa operazione non si può annullare: fai prima un backup dalla scheda Progetto.`, label:'Tieni premuto per eliminare il progetto'}))) break;
      [...x.takes.flatMap(t => [...(t.photos||[]), ...(t.audio||[]).map(m=>m.id)]), ...x.scenes.flatMap(s => [...(s.photos||[]), ...(s.audio||[]).map(m=>m.id)])].forEach(pid => idb.del(pid).catch(()=>{}));
      S.projects = S.projects.filter(y => y !== x); if (S.cur === x.id) S.cur = null; save(); toast('Progetto eliminato'); if (S.view === 'project' && !S.cur) goHome(); else render(); break; }
    case 'psort': S.psort = b.dataset.k; save(); vHome(); break;
    case 'lang': switchLang(b.dataset.k); break;
    case 'langmenu': langMenu(); break;
    case 'pmenu': projMenu(); break;
    case 'theme': S.theme = b.dataset.k; save(); if (S.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme; render(); break;
    case 'install': if (installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(()=>{}); installEvt = null; render(); } break;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-a="editscene"]')) e.target.click(); });

/* ---------- boot ---------- */
load();
setLang((() => { try { return localStorage.getItem('cinema-lang'); } catch { return null; } })() || S.lang || autoLang());
navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear the data when space runs low
// on set the phone kills the app in background: reopen straight into the project used in the last 12 h
const lastP = S.projects.find(x => x.id === S.cur), lastAt = lastP ? Math.max(lastP.opened || 0, ...lastP.takes.map(t => t.created || 0)) : 0;
if (lastP && (lastP.slate.recStart || Date.now() - lastAt < 12 * 36e5)) openProject(lastP.id, false); else { S.view = 'home'; render(); }
if (S.wake) setWake(true);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
// progetto scelto nella home di Cinema (?progetto=Titolo): apre quello con lo stesso titolo; se manca, propone di crearlo col titolo già scritto.
// Il progetto d'esempio di Cinema invece si costruisce da solo, prendendo i dati dalle altre app come farebbe chi lo usa
function fromHub(openIt, create, demo) {
  const t = new URLSearchParams(location.search).get('progetto'), n = x => String(x ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t?.trim()) return; history.replaceState(history.state, '', location.pathname);
  const same = x => n(x) === n(t);
  if (!openIt(same)) (demo && same('Esempio · I pomodori della nonna') ? demo : create)(t.trim(), same);
}
fromHub(same => { const p = S.projects.find(x => same(x.title)); if (p) openProject(p.id, false); return p; }, t => { S.view = 'home'; render(); newProjectDlg(); document.querySelector('[name=title]').value = t; }, (t, same) => { let sp; try { sp = Object.values(JSON.parse(localStorage.getItem('spoglio.v1')).projects).find(x => same(x.title)); } catch (e) {}
  const days = sp?.days?.length ? sp.days : [{date:localDate(), ids:[]}], np = newProject({title:t, production:'Produzioni Immaginarie', dates:days.map(d => d.date)});
  const pages = e => [Math.floor(e / 8) || '', e % 8 ? e % 8 + '/8' : ''].join(' ').trim();
  np.scenes = (sp?.scenes || []).map(s => ({id:uid(), num:String(s.num), ie:s.ie, dn:s.dn, set:s.set, pages:pages(s.pg || 0), desc:s.desc || '', est:s.est || null, done:false, cont:{cast:(s.el?.cast || []).join(', '), costumi:'', trucco:'', oggetti:'', scenografia:'', note:''}, photos:[]}));
  // giornata 1 girata: tre scene, due inquadrature ciascuna, la seconda take buona
  const d1 = np.days[0], ids = days[0].ids || [], nums = (sp?.scenes || []).filter(s => ids.includes(s.id)).map(s => String(s.num));
  let clip = 0, min = 8 * 60 + 30;
  nums.forEach(num => { ['A', 'B'].forEach((shot, j) => [1, 2].forEach(take => { clip++; min += 9;
    np.takes.push({id:uid(), dayId:d1.id, scene:num, shot, take:String(take), cam:'A', cams:['A'], card:'A001', body:'', clip:'A001C' + String(clip).padStart(3, '0'), xclips:{}, xcards:{}, clipOk:false, tc:'', xtc:{},
      lens:j ? '85mm' : '28mm', stop:'T2.8', iso:'800', shutter:'180°', wb:'5600K', fps:'25', startAt:Date.now(), dur:35 + take * 6, rating:take === 2 ? 'ok' : 'ng', fav:false, tags:[], notes:'', pts:[], photos:[], audio:[],
      time:String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'), created:Date.now()}); }));
    const sc = np.scenes.find(s => s.num === num); if (sc) { sc.done = true; sc.doneDay = d1.id; } });
  migrate(np); S.projects.push(np); save(); openProject(np.id, false); });
// un'altra scheda ha scritto questi progetti, o qui è cambiato il titolo: vedi ../assets/progetti.js
Progetti.sync('supervisor', () => { clearTimeout(saveT); const {cur, view, tab, filter, q} = S; load(); Object.assign(S, {view, tab, filter, q}); if (S.projects.some(p => p.id === cur)) S.cur = cur; else S.view = 'home'; UNDO.length = 0; if (dlg.open) closeDlg(); render(); }, () => P() && [P().id, P().title]);
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
