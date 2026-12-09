import { runtime, mapCSS, world } from "./mapRuntime.generated";
import { Trip } from "./model";
const safe = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
export function mapDocument(trip: Trip, dark: boolean, placing: boolean) {
  const points = trip.steps
    .filter((p) => p.lat !== undefined && p.lon !== undefined)
    .map((p) => ({
      id: p.id,
      name: p.name,
      lat: p.lat!,
      lon: p.lon!,
      index: trip.steps.findIndex((s) => s.id === p.id) + 1,
    }));
  const extras = trip.items
    .filter((p) => p.lat !== undefined && p.lon !== undefined)
    .map((p) => ({ id: p.id, name: p.title, lat: p.lat!, lon: p.lon! }));
  return `<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"><style>${mapCSS}html,body,#map{margin:0;width:100%;height:100%;background:${dark ? "#122C35" : "#E3F0F1"};overflow:hidden}button.pin{border:3px solid white;border-radius:22px;background:#128B78;color:white;min-width:30px;height:30px;padding:0 6px;font:700 12px system-ui;box-shadow:0 2px 8px #153a3a44;cursor:pointer}.maplibregl-ctrl-attrib{font:9px system-ui}#status{position:absolute;top:12px;left:12px;right:50px;pointer-events:none;color:${dark ? "#dcebe8" : "#31575a"};font:11px system-ui;background:${dark ? "#16363edd" : "#ffffffdd"};padding:7px 10px;border-radius:12px}#status:empty{display:none}</style></head><body><div id="map"></div><div id="status"></div><script>${runtime.replace(/<\/script/gi, "<\\/script")}</script><script>
 const points=${safe(points)},extras=${safe(extras)},dark=${safe(dark)},placing=${safe(placing)};
 const tell=data=>{const message=JSON.stringify(data);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(message);else parent.postMessage({hugotrip:message},'*');};
 try{
 const map=new maplibregl.Map({container:'map',attributionControl:true,center:[12,22],zoom:.85,minZoom:-.5,maxZoom:16,style:{version:8,projection:{type:'globe'},sources:{world:{type:'geojson',data:${safe(world)},attribution:'Natural Earth'},details:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'}},layers:[{id:'ocean',type:'background',paint:{'background-color':dark?'#163A46':'#BADDE7'}},{id:'land',type:'fill',source:'world',paint:{'fill-color':dark?'#35534E':'#F2F1E9'}},{id:'coasts',type:'line',source:'world',paint:{'line-color':dark?'#66867D':'#C4D7D1','line-width':.5}},{id:'parks',type:'fill',source:'details','source-layer':'landcover',minzoom:2,paint:{'fill-color':dark?'#294A3D':'#E3EDDC','fill-opacity':.45}},{id:'water',type:'fill',source:'details','source-layer':'water',minzoom:2,paint:{'fill-color':dark?'#163A46':'#BADDE7'}},{id:'roads',type:'line',source:'details','source-layer':'transportation',minzoom:8,filter:['in','class','motorway','trunk','primary','secondary','tertiary'],paint:{'line-color':dark?'#617573':'#FFFFFF','line-width':['interpolate',['linear'],['zoom'],8,.4,14,2]}}]}});
 map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
 map.on('error',e=>{if(e.sourceId==='world')return;document.getElementById('status').textContent='Fond mondial embarqué · détails indisponibles';map.setLayerZoomRange('land',0,24);map.setLayerZoomRange('coasts',0,24);map.setPaintProperty('ocean','background-color',dark?'#163A46':'#BADDE7');});
 map.on('sourcedata',e=>{if(e.sourceId==='details'&&e.sourceDataType==='content'&&e.tile?.state==='loaded'){document.getElementById('status').textContent='';map.setLayerZoomRange('land',0,2);map.setLayerZoomRange('coasts',0,2);map.setPaintProperty('ocean','background-color',['step',['zoom'],dark?'#163A46':'#BADDE7',2,dark?'#233B3A':'#F2F1E9']);}});
 map.on('load',()=>{
 if(points.length){map.fitBounds(points.reduce((b,p)=>b.extend([p.lon,p.lat]),new maplibregl.LngLatBounds()),{padding:55,maxZoom:9,duration:0});
 map.addSource('route',{type:'geojson',data:{type:'Feature',geometry:{type:'LineString',coordinates:points.map(p=>[p.lon,p.lat])}}});map.addLayer({id:'route',type:'line',source:'route',paint:{'line-color':'#128B78','line-width':2,'line-dasharray':[2,3]}});}
 const groups=new Map();for(const p of points){const key=p.lat+','+p.lon;if(groups.has(key))groups.get(key).push(p);else groups.set(key,[p]);}
 for(const group of groups.values()){const p=group[0],button=document.createElement('button');button.className='pin';button.textContent=group.map(x=>x.index).join('·');button.title=group.map(x=>x.name).join(' / ');button.setAttribute('aria-label',p.name);button.onclick=e=>{e.stopPropagation();if(!placing)tell({type:'step',id:p.id});};new maplibregl.Marker({element:button}).setLngLat([p.lon,p.lat]).addTo(map);}
 for(const p of extras)new maplibregl.Marker({color:'#BE654D',scale:.65}).setLngLat([p.lon,p.lat]).setPopup(new maplibregl.Popup().setText(p.name)).addTo(map);
 tell({type:'ready',globe:!points.length});
 });
 if(placing)map.on('click',e=>tell({type:'point',lat:e.lngLat.lat,lon:e.lngLat.wrap().lng}));
 }catch(e){document.getElementById('status').textContent='Votre navigateur ne peut pas afficher la carte 3D.';tell({type:'error'});}
 </script></body></html>`;
}
