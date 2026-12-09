// House A guide variants; specific component examples retain their own provenance.
export const imageBatchId = "house-a-guide-images-2026-12-02-v3";
export const detailImages = {
  wall:["wall"], foundation:["foundation"], house:["ground","gutter"],
  vent:["vent-room","nilan-unit"], masonry:["masonry"], roof:["roof"],
  chimney:["chimney"], solar:["solar"], gutter:["gutter","downpipe"],
  electric:["electric"], tap:["tap"], window:["window"], ground:["ground","downpipe"],
  drain:["drain","downpipe"], boiler:["weishaupt-gas"], electric_heater:["electric-heater"],
  heatpump:["vaillant-heatpump"], radiator:["danfoss-radiator"], fire:["hwam-stove","chimney"],
  alarm:["fireangel-co"], lights:["lights"], wetroom:[]
};
export const imageLabels = {
  "house-spring":"Matriva-huset om foråret", "house-autumn":"Matriva-huset om efteråret",
  "house-winter":"Matriva-huset om vinteren", "house-weather":"Matriva-huset efter regn og blæst",
  wall:"Pudset facade og vindue på Matriva-huset", foundation:"Sokkel under Matriva-husets vindue",
  roof:"Tagsten, belægninger og tagfod", gutter:"Tagrende, samling og nedløb ved tagfoden",
  downpipe:"Nedløb, beslag og tilslutning ved soklen", window:"Vinduesramme, fuge og sålbænk",
  ground:"Belægning og afvanding ved Matriva-huset", drain:"Afløbsrist foran Matriva-huset",
  tap:"Udendørs vandhane og frakoblet slange", basement:"Matriva-huset med kældervariant og ventilationsrist",
  "vent-room":"Ventilation og filter i Matriva-husets bryggersvariant", electric:"Lukket udendørs stikkontakt og lampe",
  lights:"Matriva-husets belyste indgang i vintermørket", "electric-heater":"Elpanel i Matriva-husets interiør",
  chimney:"Matriva-huset med skorsten", solar:"Matriva-huset med solceller", masonry:"Mursten og mørtelfuge ved Matriva-huset",
  "nilan-unit":"Nilan Comfort 300 LR – producentens produktbillede",
  "duka-grille":"DUKA jalousirist type 152 i aluminium – producentens produktbillede",
  "redan-unit":"Redan Akva Lux II VXe – producentens produktbillede",
  "vaillant-heatpump":"Vaillant aroTHERM plus /8.1 – producentens produktbillede",
  "weishaupt-gas":"Weishaupt WTC-GW/GB – producentens produktbillede",
  "weishaupt-oil":"Weishaupt WTC-OB – producentens produktbillede",
  "danfoss-radiator":"Danfoss living design termostat på radiator – producentens foto",
  "fireangel-co":"FireAngel FA3820 kuliltealarm – producentens produktbillede",
  "hwam-stove":"HWAM 3110c – producentens produktbillede"
};
const point=(x,y,title,body)=>({x,y,title,body});
// Positions reviewed on the final images, never copied from the rejected diagrams.
export const imagePoints = {
  wall:[point(.57,.48,"Pudsoverflade","Se efter nye revner eller ændringer i overfladen. Sammenlign med tidligere noter.")],
  foundation:[point(.70,.82,"Sokkel","Notér placering og udvikling af synlige revner.")],
  roof:[point(.72,.60,"Tagsten og belægninger","Se efter ændringer, forskubbede tagsten og belægninger fra jorden.")],
  gutter:[point(.38,.33,"Blade i tagrenden","Se efter blade og snavs."),point(.60,.54,"Samling og udløb","Se efter utætheder og løse forbindelser.")],
  downpipe:[point(.29,.64,"Beslag","Se efter løse eller beskadigede beslag."),point(.28,.83,"Tilslutning ved terræn","Observer for synlig utæthed eller hindret afløb.")],
  window:[point(.36,.52,"Ramme og tætning","Sammenlign synlige fuger og tætninger med tidligere kontrol."),point(.52,.72,"Sålbænk","Se efter synlige revner, løse dele eller fugtspor.")],
  ground:[point(.55,.74,"Belægning","Se, hvor regnvand samler sig og løber hen.")],
  drain:[point(.27,.86,"Afløbsrist","Fjern blade og løst snavs fra ristens overflade.")],
  tap:[point(.44,.30,"Vandhane","Kontrollér hanens tilstand og samlinger."),point(.80,.83,"Frakoblet slange","Følg modellens anvisning for vinterklargøring.")],
  basement:[point(.59,.73,"Ventilationsrist","Se efter blade eller tildækkede åbninger."),point(.75,.78,"Lyskasse","Se efter vandansamling og tilstoppet afløb.")],
  electric:[point(.75,.60,"Kapsling","Se efter revner, løse dele og andre synlige skader.")],
  masonry:[point(.26,.46,"Mørtelfuge","Se efter porøse eller manglende fuger.")],
  solar:[point(.51,.36,"Paneler","Se efter synlige ændringer fra jorden.")],
  chimney:[point(.59,.31,"Skorsten og inddækning","Se efter revner og løse dele fra jorden.")]
};
export function planGuideImages(guide) {
  if(guide.key==="tjek_fuger_vaadrum") return {key:guide.key,retainExistingAssets:true};
  const winter=guide.key.startsWith("vinter_"), spring=guide.key.startsWith("foraar_");
  let details=[...detailImages[guide.visualGroup]];
  if(guide.visualGroup==="chimney") return {key:guide.key,cover:"chimney",details:[]};
  if(guide.visualGroup==="solar") return {key:guide.key,cover:"solar",details:[]};
  if(guide.key==="foraar_kaelderventilation") return {key:guide.key,cover:"basement",details:["duka-grille"]};
  if(guide.key==="foraar_ventilationsriste") details=["duka-grille","vent-room"];
  if(guide.key==="foraar_ventilationsfiltre") details=["vent-room","nilan-unit"];
  if(/fjernvarme/.test(guide.key))details=["redan-unit"];
  if(/oliefyr/.test(guide.key))details=["weishaupt-oil"];
  if(guide.key==="vinter_centralvarme")details=["danfoss-radiator","redan-unit"];
  if(guide.key==="varmeinstallation_eftersyn")details=["redan-unit","weishaupt-gas"];
  if(guide.key==="vinter_ventilation_kondens")details=["window","nilan-unit"];
  if(guide.visualGroup==="house") return {key:guide.key,cover:guide.key==="vinter_vejrligsskade"?"house-weather":winter?"house-winter":spring?"house-spring":"house-autumn",details};
  const [cover,...remaining]=details;
  return {key:guide.key,cover,details:remaining};
}
