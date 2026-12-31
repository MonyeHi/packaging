// Matcha-icefall-zh-baker (single female speaker) frontend.
// Longest-match over the baker lexicon keeps polyphones right
// (银行行长 -> yin2 hang2 hang2 zhang3); digits/units reuse g2p normalize.
import {normalize,numWords,DIGITS,LETTERS} from "./g2p.js";
let lex=null,tok=null;
const DOMAIN={"鸡蛋":"ji1 dan4","牛奶":"niu2 nai3","冰袋":"bing1 dai4","商品":"shang1 pin3","顾客":"gu4 ke4","备注":"bei4 zhu4","豆腐":"dou4 fu5","馄饨":"hun2 tun5","螺蛳粉":"luo2 si1 fen3","抹茶":"mo3 cha2","扎啤":"zha1 pi2","漯河":"luo4 he2","乐陵":"lao4 ling2","句容":"ju1 rong2","莆田":"pu2 tian2","沃尔玛":"wo4 er3 ma3","沃集鲜":"wo4 ji2 xian1","一行":"yi4 hang2","两行":"liang3 hang2","三行":"san1 hang2","四行":"si4 hang2","五行":"wu3 hang2","六行":"liu4 hang2","七行":"qi1 hang2","八行":"ba1 hang2","九行":"jiu3 hang2","十行":"shi2 hang2","几行":"ji3 hang2","这一行":"zhe4 yi4 hang2","每一行":"mei3 yi4 hang2","商品行":"shang1 pin3 hang2","当前行":"dang1 qian2 hang2","整行":"zheng3 hang2","逐行":"zhu2 hang2","未勾行":"wei4 gou1 hang2","多行":"duo1 hang2","单行":"dan1 hang2","上行":"shang4 hang2","下行":"xia4 hang2","行长":"hang2 zhang3","行不行":"xing2 bu5 xing2","还有":"hai2 you3","都是":"dou1 shi4","得到":"de2 dao4","看着":"kan4 zhe5","好的":"hao3 de5","空袋":"kong1 dai4","空着":"kong1 zhe5","剥开":"bao1 kai1","切开":"qie1 kai1","切菜":"qie1 cai4","扎紧":"zha1 jin3","泡面":"pao4 mian4","熟悉":"shu2 xi1","打折":"da3 zhe2","盛大":"sheng4 da4","盛开":"sheng4 kai1","盛满":"cheng2 man3","藏起来":"cang2 qi3 lai5","柏树":"bai3 shu4","埋下":"mai2 xia4","弄好":"nong4 hao3","下载":"xia4 zai4","占位":"zhan4 wei4","混合":"hun4 he2","拌面":"ban4 mian4","煎蛋":"jian1 dan4","烫手":"tang4 shou3","凉皮":"liang2 pi2","冷冻":"leng3 dong4","化开":"hua4 kai1","成熟":"cheng2 shu2","熟人":"shu2 ren2","挑水":"tiao1 shui3","卷起":"juan3 qi3","量一下":"liang2 yi2 xia4","数一数":"shu3 yi5 shu3","塞进去":"sai1 jin4 qu4","称一称":"cheng1 yi5 cheng1","枸杞":"gou3 qi3","石榴":"shi2 liu5","马尾辫":"ma3 yi3 bian4","马尾巴":"ma3 wei3 ba5","枇杷":"pi2 pa5","薏米":"yi4 mi3","芡实":"qian4 shi2","蘑菇":"mo2 gu5","猪蹄":"zhu1 ti2","里脊":"li3 ji3","牛腱":"niu2 jian4","牛腩":"niu2 nan3","墨鱼":"mo4 yu2","鱿鱼":"you2 yu2","螃蟹":"pang2 xie4","生蚝":"sheng1 hao2","鲍鱼":"bao4 yu2","味噌":"wei4 ceng1","孜然":"zi1 ran2","芝士":"zhi1 shi4","普洱茶":"pu3 er3 cha2","茉莉":"mo4 li5","桂花":"gui4 hua1","玫瑰":"mei2 gui1","香蕉":"xiang1 jiao1","芒果":"mang2 guo3","菠萝":"bo1 luo2","猕猴桃":"mi2 hou2 tao2","樱桃":"ying1 tao2","葡萄柚":"pu2 tao2 you4","柑橘":"gan1 ju2","柠檬":"ning2 meng2","金桔":"jin1 ju2","榴莲":"liu2 lian2","板栗":"ban3 li4","榛子":"zhen1 zi3","蔓越莓":"man4 yue4 mei2","薯片":"shu3 pian4","曲奇":"qu3 qi2","吐司":"tu3 si1","可颂":"ke3 song4","贝果":"bei4 guo3","奶酪":"nai3 lao4","重新":"chong2 xin1","重复":"chong2 fu4","重来":"chong2 lai2","重做":"chong2 zuo4","长大":"zhang3 da4","店长":"dian4 zhang3","组长":"zu3 zhang3","班长":"ban1 zhang3","音乐":"yin1 yue4","乐器":"yue4 qi4","还给":"huan2 gei3","归还":"gui1 huan2","还回":"huan2 hui2","觉得":"jue2 de5","记得":"ji4 de5","值得":"zhi2 de5","得去":"dei3 qu4","得要":"dei3 yao4","着急":"zhao2 ji2","着火":"zhao2 huo3","睡着":"shui4 zhao2","找着":"zhao3 zhao2","土地":"tu3 di4","地上":"di4 shang4","地址":"di4 zhi3","了解":"liao3 jie3","为了":"wei4 le5","因为":"yin1 wei4","为难":"wei2 nan2","头发":"tou2 fa4","干部":"gan4 bu4","干活":"gan4 huo2","称心":"chen4 xin1","称职":"chen4 zhi2","称重":"cheng1 zhong4","数量":"shu4 liang4","重量":"zhong4 liang4","调动":"diao4 dong4","调货":"diao4 huo4","调味":"tiao2 wei4","空调":"kong1 tiao2","空缺":"kong4 que1","少年":"shao4 nian2","少女":"shao4 nv3","爱好":"ai4 hao4","好学":"hao4 xue2","难民":"nan4 min2","灾难":"zai1 nan4","散装":"san3 zhuang1","散文":"san3 wen2","堵塞":"du3 se4","西藏":"xi1 zang4","藏族":"zang4 zu2","薄荷":"bo4 he2","薄片":"bao2 pian4","剥削":"bo1 xue1","剥夺":"bo1 duo2","剥皮":"bao1 pi2","切记":"qie4 ji4","倒水":"dao4 shui3","倒下":"dao3 xia4","倒车":"dao4 che1","挑衅":"tiao3 xin4","担子":"dan4 zi3","卷心菜":"juan4 xin1 cai4","春卷":"chun1 juan3","猪圈":"zhu1 juan4","曾孙":"zeng1 sun1","曾经":"ceng2 jing1","人参":"ren2 shen1","海参":"hai3 shen1","参差":"cen1 ci1","柏林":"bo2 lin2","湖泊":"hu2 po1","停泊":"ting2 bo2","钥匙":"yao4 shi5","呕吐":"ou3 tu4","吞咽":"tun1 yan4","咽喉":"yan1 hou2","起哄":"qi3 hong4","埋怨":"man2 yuan4","模样":"mu2 yang4","模型":"mo2 xing2","弄堂":"long4 tang2","漂亮":"piao4 liang4","漂白":"piao3 bai2","似的":"shi4 de5","相似":"xiang1 si4","拓片":"ta4 pian4","拓宽":"tuo4 kuan1","削皮":"xiao1 pi2","流血":"liu2 xie3","鲜血":"xian1 xue4","内脏":"nei4 zang4","占卜":"zhan1 bu3","朝阳":"zhao1 yang2","朝向":"chao2 xiang4","挣扎":"zheng1 zha2","挣钱":"zheng4 qian2","种地":"zhong4 di4","种子":"zhong3 zi3","转动":"zhuan4 dong4","转弯":"zhuan3 wan1","钻石":"zuan4 shi2","钻孔":"zuan1 kong3","子弹":"zi3 dan4","弹琴":"tan2 qin2","劲敌":"jing4 di2","使劲":"shi3 jin4","抹布":"ma1 bu4","和面":"huo2 mian4","和稀泥":"huo4 xi1 ni2","重庆":"chong2 qing4","长沙":"chang2 sha1","长春":"chang2 chun1","厦门":"xia4 men2","乐山":"le4 shan1","可乐":"ke3 le4","快乐":"kuai4 le4","银行":"yin2 hang2","行业":"hang2 ye4","同行":"tong2 hang2","慢慢地":"man4 man4 de5","好好地":"hao3 hao3 de5","轻轻地":"qing1 qing1 de5","悄悄地":"qiao1 qiao1 de5","渐渐地":"jian4 jian4 de5","稳稳地":"wen3 wen3 de5","仔细地":"zi3 xi4 de5"};
async function load(){
 if(lex)return;
 const [lx,tk]=await Promise.all([fetch(new URL("./lexicon.txt",import.meta.url)).then(r=>r.text()),
  fetch(new URL("./tokens.txt",import.meta.url)).then(r=>r.text())]);
 lex=new Map(); for(const line of lx.split("\n")){const i=line.indexOf(" ");if(i>0)lex.set(line.slice(0,i),line.slice(i+1).trim().split(/\s+/));}
 for(const [k,v] of Object.entries(DOMAIN))lex.set(k,v.split(" "));
 tok=new Map(); for(const line of tk.split("\n")){const p=line.trim().split(/\s+/);if(p.length===2)tok.set(p[0],+p[1]);}
}
export async function matchaSyls(text){
 await load();
 const t=normalize(text),syls=[];
 for(let i=0;i<t.length;){
  const ch=t[i];
  if(/[0-9]/.test(ch)){let j=i;while(j<t.length&&/[0-9.]/.test(t[j]))j++;
   const num=t.slice(i,j).replace(/\.+$/,"");
   if(num.replace(".","").length>=7)syls.push(...[...num].filter(c=>c!==".").map(d=>DIGITS[+d]));
   else syls.push(...numWords(num));
   i=j;continue;}
  if(/[A-Za-z]/.test(ch)){syls.push(LETTERS[ch.toLowerCase()]);i++;continue;}
  if(ch==="行"){const prev=t[i-1]||"",next=t[i+1]||"";
   // 行 = hang2 when it means a row/line/trade, xing2 when it means go/ok.
   // Baker lexicon defaults single 行 to xing2 and even 一行/三行 wrong,
   // so row contexts (第12行, 这一行, 商品行) must win here.
   if(/[0-9第每这那整逐各某本该此品单多两]/.test(prev)||"商数件".includes(next)){syls.push("hang2");i++;continue;}}
  let hit=null;
  for(let len=Math.min(6,t.length-i);len>=1;len--){const w=t.slice(i,i+len);if(lex.has(w)){hit=[w,lex.get(w)];break;}}
  if(hit){syls.push(...hit[1]);i+=hit[0].length;continue;}
  if("，。！？；：、,.!?;:".includes(ch))syls.push(ch==="，"||ch==="、"||ch==="；"||ch==="："?",":ch==="。"?".":ch);
  i++;
 }
 for(let i=0;i<syls.length-1;i++){const next=syls[i+1];
  if(syls[i]==="bu4"&&next.endsWith("4"))syls[i]="bu2";
  if(syls[i]==="yi1"&&/[12345]$/.test(next))syls[i]=next.endsWith("4")?"yi2":"yi4";}
 return syls;
}
export async function matchaIds(text){
 const syls=await matchaSyls(text),ids=[];
 for(const s of syls){const id=tok.get(s);if(id!==undefined)ids.push(1,id);}
 ids.push(1);
 return ids;
}
