// 遺址鑽探記錄表: one table per hole, one hole per page, laid out like the 北港 / 南科 blank template
// (same rows, labels, 9817-wide table and 1.27 cm margins). Columns are rebalanced from the template's
// [2706,1691,370,1120,3930] so 備註 gets the width, keeping the left/right split of the top rows at 4767.
import {zipStore,xmlText} from './docx.js';
import {gnssPoint} from './drill-plan.js';
import {validateHole,sortHoles,holeDepth,drillingDate,outputNotes} from './drilling-form.js';
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const REL='http://schemas.openxmlformats.org/package/2006/relationships';
const namespaces=`xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"`;
export const DRILLING_GRID=Object.freeze([2000,1850,917,600,4450]);
const TABLE_WIDTH=9817,CELL_MARGIN=85,CELL_MARGIN_Y=28,EMU_PER_TWIP=635;
// The core photo fills the cell width; very tall photos are capped at 13 cm so the table stays near one page.
const PHOTO_MAX_CX=(TABLE_WIDTH-2*CELL_MARGIN)*EMU_PER_TWIP,PHOTO_MAX_CY=4680000;
const rPr=bold=>`<w:rPr><w:rFonts w:ascii="標楷體" w:eastAsia="標楷體" w:hAnsi="標楷體" w:hint="eastAsia"/>${bold?'<w:b/>':'<w:bCs/>'}<w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>`;
const run=(value,bold)=>value?`<w:r>${rPr(bold)}${value.replace(/\r\n?/g,'\n').split('\n').map(s=>`<w:t xml:space="preserve">${xmlText(s)}</w:t>`).join('<w:br/>')}</w:r>`:'';
const paragraph=(content,{jc='',bold=false,pageBreak=false,space=0}={})=>`<w:p><w:pPr>${pageBreak?'<w:pageBreakBefore/>':''}${space?`<w:spacing w:before="${space}" w:after="${space}"/>`:''}${jc?`<w:jc w:val="${jc}"/>`:''}${rPr(bold)}</w:pPr>${content}</w:p>`;
function cell(start,span,content,{center=true}={}){
 const width=DRILLING_GRID.slice(start,start+span).reduce((a,b)=>a+b,0);
 return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${span>1?`<w:gridSpan w:val="${span}"/>`:''}${center?'<w:vAlign w:val="center"/>':''}</w:tcPr>${content}</w:tc>`;
}
const row=(height,cells,{cantSplit=false}={})=>`<w:tr><w:trPr>${cantSplit?'<w:cantSplit/>':''}<w:trHeight w:val="${height}"/></w:trPr>${cells.join('')}</w:tr>`;
const label=(value,options)=>paragraph(run(value,true),{bold:true,...options});
const body=(value,jc='')=>paragraph(run(value,false),{jc});

export async function drillingDocx(holes,{photos=new Map()}={}){
 if(!Array.isArray(holes)||!holes.length)throw Error('請至少選一孔');
 const media=[],relations=[];
 function picture(image){
  if(!(image?.blob instanceof Blob)||image.blob.type!=='image/jpeg'||!(image.width>0)||!(image.height>0))throw Error('土芯照格式無效');
  const id=media.length+1,scale=Math.min(PHOTO_MAX_CX/image.width,PHOTO_MAX_CY/image.height),cx=Math.round(image.width*scale),cy=Math.round(image.height*scale);
  media.push([`word/media/image${id}.jpg`,image.blob]);relations.push(`<Relationship Id="image${id}" Type="${R}/image" Target="media/image${id}.jpg"/>`);
  return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="土芯照${id}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="image${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
 }
 function table(hole,index){
  const at=gnssPoint(hole),layers=hole.layers.length?hole.layers:[null],notes=outputNotes(hole),photo=photos.get(hole.id);
  const rows=[
   row(278,[cell(0,5,label('遺址鑽探記錄表',{jc:'center',pageBreak:index>0}),{center:true})]),
   row(408,[cell(0,3,label('遺址名稱：'+hole.siteName)),cell(3,2,label('鑽探日期：'+drillingDate(hole.workDay)))]),
   row(348,[cell(0,3,label('孔    號：'+hole.holeNo)),cell(3,2,label(at?`座標：E${at.x}×N${at.y}m`:'座標：E　　　　×N　　　　m'))]),
   row(360,[cell(0,3,label(`地表下鑽探深度：${holeDepth(hole)}cm`)),cell(3,2,label('地下水位：'+(hole.groundwater||'　　')))]),
   row(336,[cell(0,3,label('標準高：　　m')),cell(3,2,label(`海拔高度：${hole.elevation||'　　'}m`))]),
   // 天氣、鑽具（老闆 12-07）：模板沒有這列，加在高程下方。
   row(336,[cell(0,3,label('鑽具：'+hole.tool)),cell(3,2,label('天氣：'+hole.weather))]),
   row(20,[cell(0,1,label('地表下深度（cm）',{jc:'center'})),cell(1,1,label('土色',{jc:'center'})),cell(2,2,label('土質',{jc:'center'})),cell(4,1,label('備註',{jc:'center'}),{center:true})]),
   ...layers.map((l,i)=>row(1134,[cell(0,1,body(l?`${l.from}~${l.to}`:'','center')),cell(1,1,body(l?.color?[l.color.notation,l.color.name].filter(Boolean).join('\n'):'','center')),cell(2,2,body(l?.soil??'','center')),cell(4,1,body(notes[i],'both'))])),
   row(491,[cell(0,5,label('土芯照',{jc:'center'}))]),
   row(1134,[cell(0,5,paragraph(photo?picture(photo):'',{jc:'center',space:57}))],{cantSplit:true})
  ];
  const borders=['top','left','bottom','right','insideH','insideV'].map(e=>`<w:${e} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${TABLE_WIDTH}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="${CELL_MARGIN_Y}" w:type="dxa"/><w:left w:w="${CELL_MARGIN}" w:type="dxa"/><w:bottom w:w="${CELL_MARGIN_Y}" w:type="dxa"/><w:right w:w="${CELL_MARGIN}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${DRILLING_GRID.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
 }
 const tables=sortHoles(holes.map(validateHole)).map(table).join('<w:p/>');
 const document=XML+`<w:document ${namespaces}><w:body>${tables}<w:p/><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="510" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 const types=XML+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
 return zipStore([['[Content_Types].xml',new Blob([types])],['_rels/.rels',new Blob([XML+`<Relationships xmlns="${REL}"><Relationship Id="document" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`])],['word/document.xml',new Blob([document])],['word/_rels/document.xml.rels',new Blob([XML+`<Relationships xmlns="${REL}">${relations.join('')}</Relationships>`])],...media]);
}
