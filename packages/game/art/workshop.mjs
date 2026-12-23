// Original 512 x 192 pixel background for the association's desk.
// Regenerate with Node 24, from any directory. The middle 84 rows also fit the briefing.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const w = 512, h = 192;
const palette = [
  '191c29','292838','3d3440','5e4140','81523f','aa6443','ce8050','edaa62',
  'ffcf79','ffe4a0','fff2cd','dbb480','ac8970','816060','544147','392b34',
  '192d37','213e46','36545a','527274','809889','b4b38e','d4cda0','fff0c1',
  '0f2635','133546','164459','286079','468ca2','6cc6d5','9ce9e0','d9fff4',
  '733730','ad4231','df542e','ff853d','ffa947','ffda62','6d7950','a29c53',
  '355955','427365','6a8b61','9ca75b','d7b85c','ffd379','ffe7ae','fff9dc',
];
const pixels = new Uint8Array(w*h);
const dot = (x,y,c) => { if (x>=0 && x<w && y>=0 && y<h) pixels[y*w+x]=c; };
function box(x,y,width,height,c) {
  for (let j=y;j<y+height;j++) for(let i=x;i<x+width;i++) dot(i,j,c);
}
function line(x,y,endX,endY,c) {
  const n=Math.max(Math.abs(endX-x),Math.abs(endY-y),1);
  for(let i=0;i<=n;i++) dot(Math.round(x+(endX-x)*i/n),Math.round(y+(endY-y)*i/n),c);
}
function panel(x,y,width,height,c,cut=2) {
  for(let j=0;j<height;j++) {
    const inset=Math.max(0,cut-Math.min(j,height-j-1));
    box(x+inset,y+j,width-2*inset,1,c);
  }
}
function sprite(x,y,rows,colors,scale=1) {
  rows.forEach((row,j)=>[...row].forEach((key,i)=>{
    if (key!=='.') box(x+i*scale,y+j*scale,scale,scale,colors[key]);
  }));
}
// A fixed stipple for foliage and the grain of the desk.
let state=252;
function pick(n) { state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state*n/4294967296); }

// Across the water, the first light catches the orchard and the brick works.
box(0,0,w,h,46);
for(const [y,c,offset] of [[3,21,0],[12,20,7],[20,19,4],[32,40,9]]) {
  for(let x=0;x<w;x++){
    const top=y+Math.round(7*Math.sin((x+offset)/22)+4*Math.cos(x/10))+pick(3);
    box(x,top,1,65-top,c);
  }
}
for (let x=0;x<w;x+=3+pick(4)) {
  const y=45+pick(12);
  for(let i=0;i<16;i++){
    const d=Math.floor(i/4)+pick(2);
    box(x-d,y+i-14,d*2+1,1,40);
    box(x-d,y+i-14,d,1,41+pick(3));
  }
}
for(const [x,y,width] of [[402,30,46],[446,34,60],[379,41,38]]) {
  box(x,y,width,64-y,4);
  box(x,y,5,64-y,7);
  for(let i=0;i<7;i++)box(x+i-2,y-i,width+4-i*2,1,i<2?2:5);
  box(x+2,y-7,width-6,1,8);
  for(let i=7;i<width-3;i+=8){
    box(x+i,y+4,5,10,2);box(x+i,y+5,1,8,7);box(x+i,y+8,5,1,6);
  }
}
for(const x of [421,430]) {
  box(x,4,6,25,4);box(x,4,2,25,6);box(x-1,3,8,3,3);box(x-1,3,7,1,7);
}
box(0,62,w,49,41);
for(let i=0;i<900;i++) {
  const x=pick(w), y=62+pick(46);
  box(x,y,2+pick(15),1,[19,20,21,41,41,45,46][pick(7)]);
}
for(const x of [0,70,133,358,480,505]){
  box(x,0,13,113,2);box(x,0,9,112,4);box(x,0,3,110,7);box(x+8,0,1,107,6);
}
box(0,102,w,17,3);box(0,104,w,2,7);box(0,106,w,4,5);box(0,111,w,3,2);
for(const x of [12,25,473,496]){
  for(let j=0;j<13;j++){
    const y=104-pick(105);
    line(x,109,x+5,y,38);
    for(let i=0;i<24;i++){
      const dx=pick(22)-9;
      box(x+dx,y+pick(13),2+pick(5),1+pick(3),[40,38,43,44,44,45][pick(6)]);
    }
  }
}
// Planks, window shadows, cable.
for(let y=117;y<h;y++) {
  for(let x=0;x<w;x++) {
    const u=x+Math.floor((y-117)*1.7);
    const sun=(u>55&&u<129)||(u>143&&u<327)||(u>428&&u<556);
    dot(x,y,y%20===1?3:(sun?6:4));
  }
}
for(let i=0;i<430;i++){
  const x=pick(w),y=118+pick(74);
  const c=pixels[y*w+x];
  if(c===4||c===6) box(x,y,2+pick(20),1,c-1+pick(3));
}
for (let i=0;i<3;i++) {
  line(334,146+i,392,141+i,0);
  line(392,141+i,419,158+i,0);
  line(419,158+i,475,158+i,0);
  line(475,158+i,512,147+i,0);
}
// Beige monitor with a recessed phosphor screen.
panel(152,143,239,14,2,6);panel(195,148,125,14,0);
panel(198,149,119,10,13);box(209,152,93,4,3);
panel(132,17,249,136,0,6);panel(134,18,244,132,13,5);
panel(135,18,237,128,11,4);panel(136,19,231,124,22,3);
box(139,18,227,2,10);box(135,23,2,115,9);
for(let j=0;j<24;j++) box(373,40+j*4,4,2,3);
panel(145,26,214,106,12,5);panel(146,27,212,103,3,5);
panel(149,29,206,100,0,5);panel(153,32,198,94,24,7);
panel(155,35,194,88,25,6);
for(let j=0;j<82;j+=6)for(let i=0;i<182;i+=6)dot(161+i,38+j,26);
for(let i=0;i<5;i++) box(283+i*8,136,6,4,12);
box(326,135,13,5,18);box(328,136,8,2,30);
box(151,135,23,5,13);box(152,136,21,2,3);
for (let i=0;i<4;i++) box(180+i*4,135,2,5,12);
// The source sheet, two unfinished lines and the stalled route to the skimmer.
const id=['.##..###..##.','#..#.#.#...#.','####.#.#...#.','#..#.#.#...#.','#..#.###..###'];
sprite(170,51,id,{'#':30});
box(164,62,47,2,19);box(164,65,41,1,19);
panel(169,74,23,29,30);
box(171,76,19,25,25);box(184,75,7,7,30);
for(const y of [84,88,92,96]) box(174,y,y===96?8:13,2,29);
box(192,87,36,3,29);box(197,86,8,5,31);
for(let i=0;i<5;i++)box(217+i,84+i,1,9-i*2,30);
panel(228,71,36,35,29,7);panel(230,73,32,31,24,6);
sprite(235,81,['...#......#','..#........#','.#..........#','#............#','.#..........#','..#........#','...#......#'],{'#':30},2);
box(264,87,8,3,29);
for(let i=0;i<3;i++)box(290+i*6,87,3,3,28);
for(let i=0;i<3;i++){
  line(275+i,83,285+i,93,35);line(275+i,93,285+i,83,35);
}
box(280,87,3,3,37);
box(229,52,16,2,29);box(248,52,13,2,31);box(234,57,9,2,30);box(246,57,6,2,29);
box(255,57,2,3,37);
// A small twin-hull surface drone with a forward litter basket.
sprite(304,72,[
  '...........#......','..........###.....','...........#......','......######......',
  '.....#..#..#......','....#########.....','...#.........#....','..#############...',
  '..###.......###...','.####.#.#.#.####..','.####.#.#.#.####..','..###.#####.###...',
  '..................','##..###..###..###.','..##...##...##...#',
],{'#':28},2);
for(let i=0;i<4;i++)box(167+i*6,111,3,2,i===0?30:19);
// Warm light caught in the glass.
for(let i=0;i<63;i++) {
  const x=157+Math.floor((62-i)*.51);
  for (const j of [0,1,2,6]) if(pixels[(40+i)*w+x+j]===25) dot(x+j,i+40,26);
}
// Stacked field journals and a loose survey slip.
for (const [x,y,width,binding] of [[12,141,108,32],[17,128,105,17],[9,115,105,4]]) {
  panel(x,y,width,15,0);box(x+2,y+2,width-5,10,binding);box(x+12,y+3,width-15,8,11);
  box(x+15,y+4,width-21,2,9);box(x+32,y+8,width-37,1,12);
  box(x+6,y+1,3,11,6);box(x+1,y,width-3,1,7);
}
for (let i=0;i<50;i++) {
  const x=54+Math.floor(i*.29);
  box(x+5,98+i,65,2,3);box(x,97+i,64,1,i<2?10:9);
  if(i>=19&&i%6===1) box(x+7,97+i,45-pick(18),1,12);
}
sprite(66,102,id,{'#':3},2);box(95,102,19,3,6);box(96,107,17,1,4);
for(let i=0;i<5;i++) line(105+i,154,124+i,103,[3,35,37,35,4][i]);
line(105,154,104,161,0);line(107,154,104,160,11);
// A cork boat on the field journals, beside the survey slip.
box(14,108,38,2,3);box(16,110,34,2,6);box(19,112,28,2,4);box(22,114,22,1,2);
box(31,83,2,25,3);box(33,84,7,3,34);
for(let j=0;j<18;j++){
  box(33,89+j,j+1,1,10);
  box(30-Math.floor(j*.72),89+j,Math.floor(j*.72),1,34);
}
// Radio, speaker grille, aerial, amber LCD.
box(399,29,6,66,0);box(400,29,2,56,19);panel(396,75,12,12,1);
panel(423,77,12,11,1);box(424,77,10,2,11);
panel(389,84,54,73,0,5);panel(391,85,50,69,2,4);
panel(392,86,44,66,18,3);box(394,86,38,2,20);
panel(395,91,36,16,0);box(397,93,32,12,6);box(398,94,30,9,8);
for(let i=0;i<7;i++)box(400+3*i,101-i,2,i+1,4);
for(let i=0;i<7;i++)box(397,113+i*4,32,2,0);
box(387,99,4,19,32);box(387,99,3,14,35);box(398,144,6,3,34);
// Enamel mug and its chipped rim.
panel(479,129,24,28,2,5);panel(481,131,20,23,11,4);panel(485,134,13,17,4,2);
panel(447,125,42,40,2,5);panel(449,126,37,36,12,4);box(450,128,30,31,22);
box(451,128,8,30,10);panel(445,121,45,10,1,3);panel(448,122,39,7,10,3);panel(450,124,35,5,3);
box(464,152,4,2,13);box(463,150,2,3,4);
// Keyboard and the red pocketknife.
for(let j=0;j<28;j++){
  const x=154-Math.floor(j*.65);
  box(x,163+j,205+j,1,1);box(x+2,163+j,200+j,1,j<2?10:j<24?11:13);
  if(j>2&&j<23)box(x+6,163+j,188+j,1,3);
}
for(let j=0;j<4;j++)for(let i=0;i<19;i++){
  if(j===3&&i>=5&&i<=12)continue;
  const x=159+i*10-j*3+Math.floor(i*j*.3), y=166+j*5;
  box(x,y,8,4,12);box(x,y,8,3,i===18?6:22);box(x+1,y,2,1,10);
}
box(202,181,83,3,22);
panel(57,169,63,12,1,5);panel(57,168,61,10,32,4);panel(59,168,57,7,34,3);
box(64,169,42,1,35);box(63,171,3,3,9);box(109,171,3,3,9);
for(let i=0;i<3;i++)line(57,171+i,49,170+i,18);

function uint(n) {const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;}
function chunk(type,data) {
  const bytes=Buffer.concat([Buffer.from(type),data]);
  return Buffer.concat([uint(data.length),bytes,uint(crc32(bytes))]);
}
function save(name) {
  const rows=Buffer.alloc((w+1)*h);
  for(let i=0;i<h;i++)rows.set(pixels.subarray(i*w,(i+1)*w),i*(w+1)+1);
  writeFileSync(new URL('../src/art/'+name+'.png', import.meta.url),Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([uint(w),uint(h),Buffer.from([8,3,0,0,0])])),
    chunk('PLTE',Buffer.from(palette.join(''),'hex')),chunk('IDAT',deflateSync(rows,{level:9})),
    chunk('IEND',Buffer.alloc(0)),
  ]));
}
save('workshop');

// In the later briefing, the technician has a destination for the pilot.
// The paper slip remains the original A01, the terminal now shows A02.
box(168,50,17,7,25);
sprite(170,51,['.##..###..###','#..#.#.#....#','####.#.#..###','#..#.#.#..#..','#..#.###..###'],{'#':30});
box(274,82,30,13,25);
box(264,87,42,3,29);
box(278,86,8,5,31);
for(let i=0;i<5;i++)box(297+i,84+i,1,9-i*2,30);
for(let y=72;y<102;y++)for(let x=304;x<340;x++){
  if(pixels[y*w+x]===28)dot(x,y,y>=98?29:30);
}
box(399,94,29,9,30);
for(let i=0;i<8;i++)box(401+3*i,101-i,2,i+1,17);
save('dispatched');
