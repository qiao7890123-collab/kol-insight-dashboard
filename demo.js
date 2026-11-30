/* Fictional data only. Used for a one-click product tour and local verification. */
(function (root) {
  "use strict";
  const annualHeader = ["Year","Month","Time","Phrase","Country","Category","Product Series","Product","Platform","Objective","Creative","KOL","Ad Name","Material ID","Cost","Impr.","Clicks","ATC","Pur","Revenue","Currency"];
  const promoHeader = ["Year","Time","Country","Category","产品系列","Product","Platform","Objective","Creative Sub","KOL","Ad Name","Material ID","Cost","Impr.","Clicks","ATC","Pur","Revenue","Currency"];
  const materialHeader = ["Year","Country","Category","Product","Platform","Creative","KOL Name","Ad name(BV)","Material ID","Link","开始投放日期"];
  const calendarHeader = ["Year","Phase","Start Date","End Date"];
  const creators = ["林溪","周宁","陈棠","罗一","许禾","唐舟","孟秋","叶蔚"];
  const product = "HomeBot A1";
  const cost = [210,260,300,340,390,460,520,610];
  const atc = [22,23,22,21,20,19,18,17];
  const annual2026 = [annualHeader];
  const annual2025 = [annualHeader];
  const materials = [materialHeader];
  const promo = [promoHeader];
  creators.forEach((creator, i) => {
    const id = `DEMO-A-${i + 1}`, ad = `${creator} A1 日常体验`;
    materials.push([2026,"DE","Floor Care",product,"Meta","KOL V",creator,ad,id,"","2026-03-03"]);
    const clicks = 150 + i * 20, impressions = clicks * 38;
    annual2026.push([2026,3,"3.1-3.7","AO","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,ad,id,cost[i] * .45,Math.round(impressions*.45),Math.round(clicks*.45),Math.round(atc[i]*.42),i+1,Math.round(cost[i]*(.9+i*.07)),"USD"]);
    annual2026.push([2026,4,"4.1-4.7","AO","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,ad,id,cost[i] * .55,Math.round(impressions*.55),Math.round(clicks*.55),atc[i]-Math.round(atc[i]*.42),i+2,Math.round(cost[i]*(1.1+i*.07)),"USD"]);
  });
  const second = ["林溪","陈棠","许禾","孟秋"];
  second.forEach((creator, i) => {
    const id = `DEMO-B-${i + 1}`, ad = `${creator} AirCare B2 开箱`;
    materials.push([2026,"FR","Air Care","AirCare B2","TikTok","KOL V",creator,ad,id,"","2026-05-10"]);
    annual2026.push([2026,5,"5.10-5.16","Launch","FR","Air Care","AirCare B","AirCare B2","TikTok","Traffic","KOL V",creator,ad,id,160+i*65,6000+i*500,220+i*30,16-i*2,2+i,200+i*70,"USD"]);
  });
  const promoCreators = creators.slice(0,6);
  promoCreators.forEach((creator, i) => {
    const baseId = `DEMO-A-${i + 1}`, baseAd = `${creator} A1 日常体验`;
    const promoId = `DEMO-P-${i + 1}`, promoAd = `${creator} A1 促销演示`;
    materials.push([2026,"DE","Floor Care",product,"Meta","KOL V",creator,promoAd,promoId,"","2026-07-10"]);
    const pdCost = 240+i*48, pdAtc = 25-i*2;
    promo.push(["26'PD","7.10-7.17","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,baseAd,baseId,pdCost*.55,3900+i*250,130+i*13,Math.round(pdAtc*.55),2+i,330+i*55,"USD"]);
    promo.push(["26'PD","7.10-7.17","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,promoAd,promoId,pdCost*.45,3100+i*220,95+i*11,pdAtc-Math.round(pdAtc*.55),2+i,290+i*45,"USD"]);
    annual2026.push([2026,7,"7.10-7.17","PD","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,promoAd,promoId,pdCost*.45,3100+i*220,95+i*11,pdAtc-Math.round(pdAtc*.55),2+i,290+i*45,"USD"]);
    promo.push(["26'PF","10.3-10.10","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,baseAd,baseId,210+i*55,4100+i*280,145+i*18,21-i*2,2+i,310+i*42,"USD"]);
  });
  promoCreators.slice(0,4).forEach((creator,i) => {
    const id = `DEMO-25-${i+1}`, ad = `${creator} A1 初次合作`;
    materials.push([2025,"DE","Floor Care",product,"Meta","KOL V",creator,ad,id,"","2025-06-01"]);
    annual2025.push([2025,7,"7.8-7.15","PD","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,ad,id,260+i*55,6800+i*300,185+i*18,17-i,2+i,350+i*40,"USD"]);
    promo.push(["25'PD","7.8-7.15","DE","Floor Care","HomeBot A",product,"Meta","Sales","KOL V",creator,ad,id,260+i*55,6800+i*300,185+i*18,17-i,2+i,350+i*40,"USD"]);
  });
  return root.KolDemo = [
    {fileName:"虚构示例-投放.xlsx",sheets:[{name:"25到站汇总",grid:annual2025},{name:"26到站汇总",grid:annual2026},{name:"促销表现",grid:promo}]},
    {fileName:"虚构示例-素材.xlsx",sheets:[{name:"PGC素材台账",grid:materials},{name:"促销日历",grid:[calendarHeader,[2025,"PD","2025-07-08","2025-07-15"],[2026,"PD","2026-07-10","2026-07-17"],[2026,"PF","2026-10-03","2026-10-10"]]}]},
  ];
})(typeof window !== "undefined" ? window : globalThis);
