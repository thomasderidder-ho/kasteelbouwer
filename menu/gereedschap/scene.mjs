export const WIE=[
 {n:'carlu',i:2,r:.95,d:1.65,h:0,naar:[-.6,-2]},
 {n:'anto',i:0,r:-1.2,d:1.15,h:0},
 {n:'bianca',i:1,r:-1.95,d:.1,h:8},
 {n:'kind',k:0,r:-1.75,d:-.4,h:1,tegen:'bianca'},
 {n:'vannina',i:9,r:1.85,d:.8,h:2,b:'kleren'},
 {n:'ilaria',i:11,r:2.05,d:-.45,h:3,b:'snijden'},
];
export const LICHT={zon:[11,28],zonK:'#ffd9a0',zonS:4.6,hemel:'#8fa3ad',hemelS:1.5,onder:'#5d5a48',top:'#5d7684',kim:'#ecd9b4',nevel:'#b9b9ac',dek:[.35,.6],mist:[.0016,.03,6,34],straal:1.5,bank:[.05,2.2,.42],vrij:[1.25,3.4],toon:[.5,.22,.3],verz:.8,licht:1.05,vuur:2.4};
export const HOND=[1.25,-1.3,-1.35];
export const K={...LICHT,zon:[8,36],zonK:'#ffe9cf',zonS:2.7,schijf:['#ffeccb',.8],hemel:'#7899b2',hemelS:1.3,onder:'#4c544f',top:'#456679',kim:'#d3d3c8',nevel:'#97b0ba',mist:[.0024,.05,6,34],straal:2,bank:[.12,2.3,.34],vrij:[1.12,2.6],toon:[.72,.26,.44],verz:.86,licht:.9,vuur:2.1};
export const VUUR=[-18.5,-18.15];
const LAND={...K,mist:[.0012,.03,10,80]};
/* de kudde graast verderop in de mist */
const KUDDE={geiten:[[-3.3,5,1],[-4.6,6.8,2.5],[-2.2,8,-1]],ezel:[-5.2,4.4,1.9]};
export const LIG={cam:[2.2,8.8,.05,-1.5,0,.6],raam:[1040,560,2040,1180],licht:LAND,vuur:VUUR,...KUDDE,maat:[1600,900]}, STA={cam:[2.2,13,.07,.35,0,.6],licht:LAND,vuur:VUUR,geiten:[[-3.1,5.2,1],[-.4,9.5,2.5],[1.6,7.5,-1]],ezel:[-2,6.6,1.9],raam:[60,1040,980,1560],maat:[720,1560]};
/* gesprek: wie praat van..tot tegen wie; lach van..tot */
export const PRAAT=[['carlu',1.4,5.4,'anto'],['anto',5.9,7.6,'carlu'],['carlu',8.1,11.2,'bianca'],['ilaria',14.0,15.7,'vannina'],['vannina',16.2,18.0,'ilaria']], LACH=[['anto',11.3,13.2],['bianca',11.6,13.0],['kind',11.4,12.9],['vannina',11.9,13.0]];
export const DUUR=20, OVER=1;
