// 零星標本取號（老闆 12-04）：大家共用一份 Google 試算表「監看標本清冊」當號碼本，號碼＝民國日期-當日序號（1151204-03）。
// 先寫進清冊、寫成功才給號碼：先附加「取號中:token」的列，再依這些列在清冊裡的先後算序號，所以兩個人前後腳取號也不會拿到同一號。
// Pure: no DOM, no network. 讀寫清冊由呼叫端傳入 sheet（read/append/update）。
export const SPECIMEN_HEADER=Object.freeze(['標本編號','日期','時間','區域','緯度','經度','種類','件數','描述','照片','紀錄人','備註']);
export const SPECIMEN_KINDS=Object.freeze(['陶片','瓷片','磚瓦','石器','貝類','獸骨','金屬','其他']);
const CLAIM='取號中:';
export const claimMark=token=>CLAIM+token;
export const rocDate=day=>{const [y,m,d]=String(day).split('-');return `${Number(y)-1911}${m}${d}`;};
export const specimenNumber=(day,seq)=>`${rocDate(day)}-${String(seq).padStart(2,'0')}`;
function seqOf(cell,day){const m=String(cell??'').trim().match(/^(\d{7})-(\d+)$/);return m&&m[1]===rocDate(day)?Number(m[2]):null;}

// 今天已經編到幾號（只算已定案的號碼）。
export function currentSeq(values,day){let max=0;for(const row of values??[]){const s=seqOf(row?.[0],day);if(s!==null)max=Math.max(max,s);}return max;}

// 依清冊由上到下的順序給號：已定案的號碼把計數拉到該號，還在「取號中」的列（任何人的）各佔一號。
// 每個取號的人看到的是同一份清冊順序，所以算出來的號碼一致、不重複。row 從 1 起算（試算表列號）。
export function assignNumbers(values,day,token){
 let running=0;const out=[];
 (values??[]).forEach((row,i)=>{
  const a=String(row?.[0]??'').trim(),s=seqOf(a,day);
  if(s!==null){running=Math.max(running,s);return;}
  if(a.startsWith(CLAIM)&&String(row?.[1]??'').trim()===day){running++;if(a===claimMark(token))out.push({row:i+1,number:specimenNumber(day,running)});}
 });
 return out;
}

// 一包一列。座標、區域、時間由照片帶入；照片連結之後補上。
export function specimenRows({day,time='',area='',latitude='',longitude='',kind='',count='',note='',recorder='',bags=1,token}){
 const n=Math.max(1,Math.min(20,Math.trunc(Number(bags))||1));
 return Array.from({length:n},()=>[claimMark(token),day,time,area,latitude,longitude,kind,String(count??''),note,'',recorder,'']);
}

export class SpecimenError extends Error{constructor(message){super(message);this.name='SpecimenError';}}

// 取號：附加 → 讀回算號 → 寫入號碼 → 讀回確認沒有重號。回傳 [{row,number}]。
export async function claimSpecimens(sheet,{day,rows,token}){
 if(!rows.length)throw new SpecimenError('沒有要取號的標本。');
 await sheet.append(rows);
 const mine=assignNumbers(await sheet.read('A:B'),day,token);
 if(mine.length!==rows.length)throw new SpecimenError('已寫入清冊，但讀回時找不到剛寫的列。請打開清冊檢查「取號中」的列，不要先寫袋子。');
 await sheet.update(mine.map(m=>({range:`A${m.row}`,values:[[m.number]]})));
 const after=(await sheet.read('A:A')).map(r=>String(r?.[0]??'').trim());
 for(const m of mine){
  if(after[m.row-1]!==m.number||after.filter(a=>a===m.number).length!==1)throw new SpecimenError(`清冊裡 ${m.number} 重複或沒寫進去，請打開清冊檢查，不要先寫袋子。`);
 }
 return mine;
}

// 補照片連結時，依號碼重新找列（清冊可能被排序或插列過），不沿用取號當下的列號。
export function rowsOfNumbers(values,numbers){
 const want=new Set(numbers),out=[];
 (values??[]).forEach((row,i)=>{const a=String(row?.[0]??'').trim();if(want.has(a))out.push({row:i+1,number:a});});
 return out;
}
// 照片檔名：一包＝號碼；多包＝第一號~最後兩碼（1151204-02~04）。
export const specimenPhotoStem=numbers=>numbers.length>1?`${numbers[0]}~${numbers.at(-1).slice(-2)}`:numbers[0];
