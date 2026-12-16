// Munsell Soil Color Charts: chips per hue page with their standard English names.
// Names: USDA-NRCS NASIS traditional soil color names (ncss-tech/aqp traditional-names-from-NASIS.csv).
// 2.5Y and 5Y follow the chip layout of the Japanese 標準土色帖 the crew carries (checked against photos of the book,
// 2026-12-16); the other pages still follow the US book until their pages are checked. 2.5Y 4/6 is not in NASIS: named after 4/3, 4/4.
// Swatch colors are an sRGB approximation computed from hue/value/chroma, for orientation only.
const pages={
 '10R':{8:'1 white|2 pinkish white|3 pink|4 pink',7:'1 light gray|2 pale red|3 pale red|4 pale red|6 light red|8 light red',6:'1 reddish gray|2 pale red|3 pale red|4 pale red|6 light red|8 light red',5:'1 reddish gray|2 weak red|3 weak red|4 weak red|6 red|8 red',4:'1 dark reddish gray|2 weak red|3 weak red|4 weak red|6 red|8 red',3:'1 dark reddish gray|2 dusky red|3 dusky red|4 dusky red|6 dark red','2.5':'1 reddish black|2 very dusky red'},
 '2.5YR':{8:'1 white|2 pinkish white|3 pink|4 pink',7:'1 light reddish gray|2 pale red|3 light reddish brown|4 light reddish brown|6 light red|8 light red',6:'1 reddish gray|2 pale red|3 light reddish brown|4 light reddish brown|6 light red|8 light red',5:'1 reddish gray|2 weak red|3 reddish brown|4 reddish brown|6 red|8 red',4:'1 dark reddish gray|2 weak red|3 reddish brown|4 reddish brown|6 red|8 red',3:'1 dark reddish gray|2 dusky red|3 dark reddish brown|4 dark reddish brown|6 dark red','2.5':'1 reddish black|2 very dusky red|3 dark reddish brown|4 dark reddish brown'},
 '5YR':{8:'1 white|2 pinkish white|3 pink|4 pink',7:'1 light gray|2 pinkish gray|3 pink|4 pink|6 reddish yellow|8 reddish yellow',6:'1 gray|2 pinkish gray|3 light reddish brown|4 light reddish brown|6 reddish yellow|8 reddish yellow',5:'1 gray|2 reddish gray|3 reddish brown|4 reddish brown|6 yellowish red|8 yellowish red',4:'1 dark gray|2 dark reddish gray|3 reddish brown|4 reddish brown|6 yellowish red',3:'1 very dark gray|2 dark reddish brown|3 dark reddish brown|4 dark reddish brown','2.5':'1 black|2 dark reddish brown'},
 '7.5YR':{8:'1 white|2 pinkish white|3 pink|4 pink|6 reddish yellow',7:'1 light gray|2 pinkish gray|3 pink|4 pink|6 reddish yellow|8 reddish yellow',6:'1 gray|2 pinkish gray|3 light brown|4 light brown|6 reddish yellow|8 reddish yellow',5:'1 gray|2 brown|3 brown|4 brown|6 strong brown|8 strong brown',4:'1 dark gray|2 brown|3 brown|4 brown|6 strong brown',3:'1 very dark gray|2 dark brown|3 dark brown|4 dark brown','2.5':'1 black|2 very dark brown|3 very dark brown'},
 '10YR':{8:'1 white|2 very pale brown|3 very pale brown|4 very pale brown|6 yellow|8 yellow',7:'1 light gray|2 light gray|3 very pale brown|4 very pale brown|6 yellow|8 yellow',6:'1 gray|2 light brownish gray|3 pale brown|4 light yellowish brown|6 brownish yellow|8 brownish yellow',5:'1 gray|2 grayish brown|3 brown|4 yellowish brown|6 yellowish brown|8 yellowish brown',4:'1 dark gray|2 dark grayish brown|3 brown|4 dark yellowish brown|6 dark yellowish brown',3:'1 very dark gray|2 very dark grayish brown|3 dark brown|4 dark yellowish brown|6 dark yellowish brown',2:'1 black|2 very dark brown'},
 '2.5Y':{8:'1 white|2 pale yellow|3 pale yellow|4 pale yellow|6 yellow|8 yellow',7:'1 light gray|2 light gray|3 pale yellow|4 pale yellow|6 yellow|8 yellow',6:'1 gray|2 light brownish gray|3 light yellowish brown|4 light yellowish brown|6 olive yellow|8 olive yellow',5:'1 gray|2 grayish brown|3 light olive brown|4 light olive brown|6 light olive brown',4:'1 dark gray|2 dark grayish brown|3 olive brown|4 olive brown|6 olive brown',3:'1 very dark gray|2 very dark grayish brown|3 dark olive brown',2:'1 black'},
 '5Y':{8:'1 white|2 pale yellow|3 pale yellow|4 pale yellow|6 yellow|8 yellow',7:'1 light gray|2 light gray|3 pale yellow|4 pale yellow|6 yellow|8 yellow',6:'1 gray|2 light olive gray|3 pale olive|4 pale olive|6 olive yellow|8 olive yellow',5:'1 gray|2 olive gray|3 olive|4 olive|6 olive',4:'1 dark gray|2 olive gray|3 olive|4 olive',3:'1 very dark gray|2 dark olive gray',2:'1 black|2 black'}
};
// Gley pages: one column per hue/chroma; names per value.
const GLEY_VALUES=['8','7','6','5','4','3','2.5'];
const gleyNames={
 neutral:['white','light gray','gray','gray','dark gray','very dark gray','black'],
 greenish:['light greenish gray','light greenish gray','greenish gray','greenish gray','dark greenish gray','dark greenish gray','greenish black'],
 green2:['pale green','pale green','pale green','grayish green','grayish green','dark grayish green','dark grayish green'],
 bluish:['light bluish gray','light bluish gray','bluish gray','bluish gray','dark bluish gray','dark bluish gray','bluish black']
};
const gleyPages={
 'GLEY 1':[['N',0,'neutral'],['10Y',1,'greenish'],['5GY',1,'greenish'],['10GY',1,'greenish'],['5G',1,'greenish'],['5G',2,'green2']],
 'GLEY 2':[['10G',1,'greenish'],['5BG',1,'greenish'],['10BG',1,'greenish'],['5B',1,'bluish'],['10B',1,'bluish'],['5PB',1,'bluish']]
};

// Approximate CIELAB hue angle per Munsell hue (hue number: 10R=10 … 5PB=75), linearly interpolated.
const HUE_ANGLES=[[5,25],[10,38],[15,58],[20,75],[25,92],[30,102],[35,115],[40,135],[45,160],[50,175],[55,190],[60,210],[65,230],[70,250],[75,275]];
const HUE_BASE={R:0,YR:10,Y:20,GY:30,G:40,BG:50,B:60,PB:70};
function hueAngle(hue){
 const m=/^([\d.]+)([A-Z]+)$/.exec(hue),n=Number(m[1])+HUE_BASE[m[2]];
 const i=HUE_ANGLES.findIndex(([h])=>h>=n),[h1,a1]=HUE_ANGLES[Math.max(0,i-1)],[h2,a2]=HUE_ANGLES[i];
 return h2===h1?a2:a1+(a2-a1)*(n-h1)/(h2-h1);
}
export function approximateRgb(hue,value,chroma){
 const V=Number(value),Y=1.1914*V-0.22533*V**2+0.23352*V**3-0.020484*V**4+0.00081939*V**5;
 const L=116*Math.cbrt(Y/100)-16,C=chroma*5.5,h=chroma?hueAngle(hue)*Math.PI/180:0;
 const a=C*Math.cos(h),b=C*Math.sin(h),fy=(L+16)/116,fx=fy+a/500,fz=fy-b/200;
 const inv=t=>t**3>0.008856?t**3:(t-16/116)/7.787,X=0.95047*inv(fx),Yr=inv(fy),Z=1.08883*inv(fz);
 const lin=[3.2406*X-1.5372*Yr-0.4986*Z,-0.9689*X+1.8758*Yr+0.0415*Z,0.0557*X-0.2040*Yr+1.0570*Z];
 return '#'+lin.map(v=>{const g=v<=0.0031308?12.92*v:1.055*Math.max(v,0)**(1/2.4)-0.055;return Math.round(Math.min(1,Math.max(0,g))*255).toString(16).padStart(2,'0');}).join('');
}
const chip=(hue,value,chroma,name,column)=>Object.freeze({notation:hue==='N'?`N ${value}/`:`${hue} ${value}/${chroma}`,name,value,column,rgb:approximateRgb(hue,value,chroma)});
export const MUNSELL_PAGES=Object.freeze([
 ...Object.entries(pages).map(([hue,rows])=>{
  const chips=Object.entries(rows).sort((a,b)=>Number(b[0])-Number(a[0])).flatMap(([value,list])=>list.split('|').map(item=>{const [, c,name]=/^(\d+) (.+)$/.exec(item);return chip(hue,value,Number(c),name,c);}));
  return Object.freeze({id:hue,columns:Object.freeze(['1','2','3','4','6','8']),values:Object.freeze([...new Set(chips.map(c=>c.value))]),chips:Object.freeze(chips)});
 }),
 ...Object.entries(gleyPages).map(([id,columns])=>Object.freeze({id,columns:Object.freeze(columns.map(([hue,c])=>hue==='N'?'N':`${hue}/${c}`)),values:Object.freeze(GLEY_VALUES),chips:Object.freeze(columns.flatMap(([hue,c,family])=>GLEY_VALUES.map((value,i)=>chip(hue,value,c,gleyNames[family][i],hue==='N'?'N':`${hue}/${c}`))))}))
]);
// Chips no longer offered, kept so layers recorded with them still show their swatch and open the right page.
const retired=[['2.5Y','1'],['5Y','1'],['5Y','2']].map(([page,c])=>({page,chip:chip(page,'2.5',Number(c),'black',c)}));
const byNotation=new Map([...MUNSELL_PAGES.flatMap(p=>p.chips),...retired.map(r=>r.chip)].map(c=>[c.notation,c]));
export const munsellChip=notation=>byNotation.get(notation);
export const munsellPageOf=notation=>{
 const old=retired.find(r=>r.chip.notation===notation)?.page;
 return MUNSELL_PAGES.find(p=>p.id===old||p.chips.some(c=>c.notation===notation));
};
