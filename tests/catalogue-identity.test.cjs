const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const source=fs.readFileSync('assets/js/store.js','utf8');
const blue='armstrong-100-twill-pant-shirt-blue-color';
const navy='armstrong-100-twill-pant-shirt-navy-blue-color';
const canonical=[
 {sku:'APC',slug:blue,title:'Blue',category:'uniforms',price:31,stock_total:17,sizes:['M'],images:[]},
 {sku:'GLE',slug:navy,title:'Navy',category:'uniforms',price:33,stock_total:21,sizes:['L'],images:[]},
 {sku:'EMX',slug:'exact-emx',title:'Missing from admin',category:'uniforms',price:40,sizes:[],images:[]},
 {sku:'ORB',slug:'exact-orb',title:'Vest',category:'safety-vests',price:12,sizes:[],images:[]}
];
const admin=[
 {sku:'APC',slug:blue,uid:'safety-vests-apc',category:'safety-vests',title:'incorrect',price:99,images:['https://example.test/incorrect.webp'],sizes:[]},
 {sku:'GLE',slug:navy,uid:'safety-vests-gle',category:'safety-vests',title:'Navy',price:99,images:[],sizes:[]},
 {sku:'ORB',slug:'exact-orb',uid:'safety-vests-orb',category:'safety-vests',title:'Vest',price:99,images:['https://example.test/curated.webp'],sizes:[]}
];
function fixture(canonicalAvailable=true){
 const window={XO_CONFIG:{DATA_SOURCE:'local',SUPABASE:{url:'https://example.test',key:'public'},CATEGORIES:[{slug:'uniforms'},{slug:'safety-vests'}],SIZE_ORDER:['M','L']},XO_STATIC_PRODUCT_UID:'uniforms-apc',location:{pathname:'/products/'+blue+'/',search:''}};
 const document={querySelectorAll:()=>[],addEventListener(){},documentElement:{}};
 vm.runInNewContext(source,{window,document,MutationObserver:class { observe(){} },console:{warn(){}},fetch:async url=>({ok:!url.includes('products_public')||canonicalAvailable,json:async()=>url.includes('products_public')?canonical:admin})});
 return window.Catalog;
}
test('canonical source supplies all exact SKUs; curated images cannot override identity, price or stock',async()=>{
 const c=fixture();const products=await c.load();assert.equal(products.length,4);
 const a=await c.byUid('uniforms-apc');assert.equal(a.sku,'APC');assert.equal(a.slug,blue);assert.equal(a.category,'uniforms');assert.equal(a.price,31);assert.equal(a.stock_total,17);assert.match(a.images[0],/APC\.webp/);
 assert.equal((await c.byUid('safety-vests-apc')).sku,'APC');
 assert.equal((await c.byUid('safety-vests-gle')).sku,'GLE');
 assert.equal((await c.byUid('uniforms-emx')).sku,'EMX');
 assert.equal((await c.byUid('safety-vests-orb')).images[0],'https://example.test/curated.webp');
 assert.equal(await c.byUid('unknown'),null);
 assert.equal((await c.byCategory('safety-vests')).length,1);
});
test('canonical outage retains existing presentation fallback without inventing products',async()=>{
 const c=fixture(false);assert.equal((await c.load()).length,3);
 assert.equal((await c.byUid('uniforms-apc')).sku,'APC');
 assert.equal(await c.byUid('uniforms-emx'),null);
});

