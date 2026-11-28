const dispositions=[
 {name:'Sohbet ehli',speed:1.02,greeting:1.28,line:'İnsan uğrayıp iki söz edince mahallede ne eksik, öğreniyor.'},
 {name:'Ağırbaşlı',speed:.93,greeting:1.45,line:'İşi aceleye getirmem hünkârım. Emanet edilenin hesabı tutulur.'},
 {name:'Atılgan',speed:1.10,greeting:.77,line:'Yol açıksa beklemem hünkârım. İşi gün batmadan yetiştirmek isterim.'},
 {name:'İçe dönük',speed:.98,greeting:.88,line:'Kalabalık dağılınca kıyıda biraz oturmak bana iyi gelir.'}
];
const dye=['#295d67','#a7553e','#695a80','#4b7060','#a27635','#7c4154','#507085','#816043'];
export function identity(id){
 let hash=2166136261;for(const ch of id)hash=Math.imul(hash^ch.codePointAt(0),16777619)>>>0;
 return {...dispositions[(hash>>>7)%4],coat:dye[(hash>>>14)%8],skin:['#ba835c','#cd946e','#aa7758','#d5a77e'][(hash>>>20)%4],height:.93+(hash%13)/100,hat:(hash>>>4)%3,beard:(hash>>>12)%4,phase:(hash%97)/13};
}
export function leisure(d,plan){
 if(d.character.name==='Sohbet ehli')return plan.social;
 if(d.character.name==='İçe dönük')return plan.shore;
 return plan.visit;
}
