import {zipStore,xmlText} from './docx.js';
import {validateShanhuaForm,rocDate,SHANHUA_ID,recordSheetOf} from './shanhua-form.js';
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const REL='http://schemas.openxmlformats.org/package/2006/relationships';
const namespaces=`xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"`;
const font='<w:rPr><w:rFonts w:ascii="DFKai-SB" w:hAnsi="DFKai-SB" w:eastAsia="DFKai-SB"/><w:sz w:val="24"/><w:lang w:val="zh-TW" w:eastAsia="zh-TW"/></w:rPr>';
function paragraph(value){return `<w:p><w:r>${font}${value.replace(/\r\n?/g,'\n').split('\n').map(s=>s.split('\u0000').map(part=>`<w:t xml:space="preserve">${xmlText(part)}</w:t>`).join('</w:r><w:r><w:sym w:font="Wingdings 2" w:char="F0A3"/></w:r><w:r>'+font)).join('<w:br/>')}</w:r></w:p>`;}
function cell(span,value,merge='',image=''){return `<w:tc><w:tcPr><w:gridSpan w:val="${span}"/>${merge}</w:tcPr>${paragraph(value)}${image}</w:tc>`;}
const row=cells=>`<w:tr>${cells.join('')}</w:tr>`;
function table(columns,rows){const borders=['top','left','bottom','right','insideH','insideV'].map(e=>`<w:${e} w:val="single" w:sz="4"/>`).join('');return `<w:tbl><w:tblPr><w:tblW w:w="9067" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblCellMar><w:top w:w="72" w:type="dxa"/><w:bottom w:w="72" w:type="dxa"/><w:left w:w="72" w:type="dxa"/><w:right w:w="72" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${columns.map(width=>`<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;}
const mark=value=>value?'▓':'\u0000';
const blank=value=>value||'＿＿';
// 關廟: one table, 8 columns as in 關廟監看紀錄表.docx; photos and their notes sit inside it (two photos a row, note below).
const GUANMIAO_GRID=Object.freeze([1699,423,1231,1461,287,1553,56,3361]);
const GUANMIAO_PHOTO=Object.freeze([3023794,2268000]);
const gFont='<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="標楷體"/><w:sz w:val="24"/><w:lang w:val="zh-TW" w:eastAsia="zh-TW"/></w:rPr>';
function gParagraph(value,jc='both'){return `<w:p><w:pPr><w:jc w:val="${jc}"/></w:pPr><w:r>${gFont}${value.replace(/\r\n?/g,'\n').split('\n').map(s=>s.split('\u0000').map(part=>`<w:t xml:space="preserve">${xmlText(part)}</w:t>`).join('</w:r><w:r><w:sym w:font="Wingdings 2" w:char="F0A3"/></w:r><w:r>'+gFont)).join('<w:br/>')}</w:r></w:p>`;}
function gCell(start,span,content,{merge='',center=false}={}){const width=GUANMIAO_GRID.slice(start,start+span).reduce((a,b)=>a+b,0);return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${span>1?`<w:gridSpan w:val="${span}"/>`:''}${merge}${center?'<w:vAlign w:val="center"/>':''}</w:tcPr>${content}</w:tc>`;}
export async function shanhuaDocx(form,{map=null,monitorSignature=null,leaderSignature=null,groups=[],project=SHANHUA_ID}={}){
 const f=validateShanhuaForm(form),sheet=recordSheetOf(project),media=[],relations=sheet.layout==='shanhua'?[`<Relationship Id="header" Type="${R}/header" Target="header1.xml"/>`]:[];
 function picture(image,kind){
  if(image===null)return '';
  if(!(image?.blob instanceof Blob)||!['image/jpeg','image/png'].includes(image.blob.type)||!Number.isFinite(image.width)||image.width<=0||!Number.isFinite(image.height)||image.height<=0)throw Error('圖片格式無效');
  const id=media.length+1,ext=image.blob.type==='image/png'?'png':'jpg';
  // Allow for both 72-twip cell margins. A monitor signature has one of
  // four grid columns; the leader has two. Wide images must not widen the table.
  const guanmiao=sheet.layout==='guanmiao';
  const cellWidth=guanmiao?{map:10071,monitor:2122+1231,leader:1461+287+1553+56,photo:4970}[kind]:kind==='map'?9067:kind==='leader'?1624+1566:2907;
  const availableWidth=(cellWidth-144)*635;
  const scale=kind==='photo'?Math.min(GUANMIAO_PHOTO[0]/image.width,GUANMIAO_PHOTO[1]/image.height):kind==='map'?Math.min(availableWidth/image.width,guanmiao?5490597/image.height:Infinity):Math.min(540000/image.height,availableWidth/image.width);
  const cx=Math.round(image.width*scale),cy=Math.round(image.height*scale);
  media.push([`word/media/image${id}.${ext}`,image.blob]);relations.push(`<Relationship Id="image${id}" Type="${R}/image" Target="media/image${id}.${ext}"/>`);
  return `<w:p>${guanmiao?'<w:pPr><w:jc w:val="center"/></w:pPr>':''}<w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${kind}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="image${id}.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="image${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
 }
 const c=f.culturalLayer,a=f.artifacts;
 const strata=`地層堆積狀況（土質、土色、堆積型態）\n${f.stratigraphy}\n${mark(f.landform.checked)}地貌${blank(f.landform.text)}\n${mark(f.noExcavation)}無下挖　${mark(f.disturbedFill)}擾亂填覆地層　${mark(f.naturalLayer)}原堆積自然地層\n${mark(c.checked)}原堆積文化層（測繪地層圖）共 ${blank(c.layers)} 層 ${blank(c.thickness)} 公分厚，約地表下 ${blank(c.from)} 公分至 ${blank(c.to)} 公分`;
 const artifacts=`遺物出土狀況\n${mark(a.status==='none')}無遺物出土\n${mark(a.status==='sparse')}零星遺物出土（位置：${a.status==='sparse'?blank(a.position):'＿＿'} 深度：${a.status==='sparse'?blank(a.depth):'＿＿'}）\n${mark(a.status==='dense')}遺物密集出土（位置：${a.status==='dense'?blank(a.position):'＿＿'} 深度：${a.status==='dense'?blank(a.depth):'＿＿'}）`;
 if(sheet.layout==='guanmiao')return guanmiaoPackage();
 const rows=[
  row([cell(2,'工程計畫'),cell(3,sheet.projectName)]),
  row([cell(2,'開發業主'),cell(1,f.owner),cell(1,'施工單位'),cell(1,f.contractor)]),
  row([cell(1,'地點'),cell(2,f.location),cell(1,'監看日期'),cell(1,rocDate(f.day))]),
  row([cell(1,'小地名'),cell(2,f.placeName),cell(1,'相關遺址'),cell(1,f.site)]),
  row([cell(2,'工程內容（作業項目、範圍與深度）'),cell(3,f.workContent)]),
  row([cell(2,'地層堆積','<w:vMerge w:val="restart"/>'),cell(3,strata)]),
  row([cell(2,'','<w:vMerge/>'),cell(3,artifacts)]),
  row([cell(2,'遺跡、遺物'),cell(3,f.features)]),
  row([cell(2,'相關建議'),cell(3,f.suggestion)]),
  row([cell(2,'陳報資訊'),cell(3,f.report)]),
  row([cell(5,'施工與監看位置圖')]),
  row([cell(5,f.mapCaption,'',picture(map,'map'))])
 ];
 const signatures=[row([cell(4,'監看照片及過程說明')]),row([cell(1,'監看人簽署','',picture(monitorSignature,'monitor')),cell(2,'計畫負責人簽署','',picture(leaderSignature,'leader')),cell(1,`文件製作日期\n${rocDate(f.docDate)}`)])];
 const document=XML+`<w:document ${namespaces}><w:body>${paragraph('監看紀錄表_'+rocDate(f.day))}${table([1549,6,3118,1559,2835],rows)}${paragraph('')}${table([2907,1624,1566,2970],signatures)}${paragraph('')}<w:sectPr><w:headerReference w:type="default" r:id="header"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567"/></w:sectPr></w:body></w:document>`;
 function guanmiaoPackage(){
  if(!Array.isArray(groups))throw Error('紀錄集格式無效');
  const label=(start,span,value,merge='')=>gCell(start,span,gParagraph(value,'center'),{merge,center:true});
  const value=(start,span,v)=>gCell(start,span,gParagraph(v),{center:true});
  const pair=images=>row([gCell(0,5,images[0]?picture(images[0],'photo'):gParagraph('')),gCell(5,3,images[1]?picture(images[1],'photo'):gParagraph(''))]);
  const photoRows=[];
  for(const g of groups){
   if(!g||typeof g.engineering!=='string'||!Array.isArray(g.photos))throw Error('紀錄集格式無效');
   for(let i=0;i<g.photos.length;i+=2)photoRows.push(pair(g.photos.slice(i,i+2)));
   if(g.engineering.trim())photoRows.push(row([gCell(0,8,gParagraph(g.engineering))]));
  }
  if(!photoRows.length)photoRows.push(pair([]));
  const join=(...parts)=>parts.filter(s=>s.trim()).join('／');
  const rows=[
   row([label(0,1,'工程計畫'),value(1,7,sheet.projectName)]),
   row([label(0,2,'開發業主／施工單位'),value(2,2,join(f.owner,f.contractor)),label(4,2,'監看日期'),value(6,2,rocDate(f.day))]),
   row([label(0,2,'基地地點／小地名'),value(2,2,join(f.location,f.placeName)),label(4,2,'相關遺址'),value(6,2,f.site)]),
   row([label(0,1,'工程內容（作業項目、範圍與深度）'),value(1,7,f.workContent)]),
   row([label(0,1,'地層堆積','<w:vMerge w:val="restart"/>'),value(1,7,strata)]),
   row([gCell(0,1,gParagraph(''),{merge:'<w:vMerge/>'}),value(1,7,artifacts)]),
   row([label(0,1,'遺跡、遺物'),value(1,7,f.features)]),
   row([label(0,1,'相關建議'),value(1,7,f.suggestion)]),
   row([label(0,1,'陳報資訊'),value(1,7,f.report)]),
   row([label(0,8,'施工與監看位置圖')]),
   row([gCell(0,8,(map?picture(map,'map'):'')+gParagraph(f.mapCaption,'center'))]),
   row([label(0,8,'監看照片及過程說明')]),
   ...photoRows,
   row([gCell(0,3,gParagraph('監看人簽署','center')+picture(monitorSignature,'monitor')),gCell(3,4,gParagraph('計畫負責人簽署','center')+picture(leaderSignature,'leader')),gCell(7,1,gParagraph(`文件製作日期\n${rocDate(f.docDate)}`,'center'))])
  ];
  const borders=['top','left','bottom','right','insideH','insideV'].map(e=>`<w:${e} w:val="single" w:sz="4" w:color="000000"/>`).join('');
  const body=`<w:tbl><w:tblPr><w:tblW w:w="${GUANMIAO_GRID.reduce((a,b)=>a+b,0)}" w:type="dxa"/><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="72" w:type="dxa"/><w:right w:w="72" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${GUANMIAO_GRID.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl><w:p/>`;
  const document=XML+`<w:document ${namespaces}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="851" w:right="849" w:bottom="709" w:left="993" w:header="851" w:footer="992"/></w:sectPr></w:body></w:document>`;
  const types=XML+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  return zipStore([['[Content_Types].xml',new Blob([types])],['_rels/.rels',new Blob([XML+`<Relationships xmlns="${REL}"><Relationship Id="document" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`])],['word/document.xml',new Blob([document])],['word/_rels/document.xml.rels',new Blob([XML+`<Relationships xmlns="${REL}">${relations.join('')}</Relationships>`])],...media]);
 }
 const types=XML+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>`;
 return zipStore([
  ['[Content_Types].xml',new Blob([types])],
  ['_rels/.rels',new Blob([XML+`<Relationships xmlns="${REL}"><Relationship Id="document" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`])],
  ['word/document.xml',new Blob([document])],
  ['word/header1.xml',new Blob([XML+`<w:hdr xmlns:w="${W}">${paragraph(rocDate(f.day)+'　_P')}</w:hdr>`])],
  ['word/_rels/document.xml.rels',new Blob([XML+`<Relationships xmlns="${REL}">${relations.join('')}</Relationships>`])],...media
 ]);
}
