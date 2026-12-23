// The workshop bridge seen from the loading dock. The two outer banks extend
// beyond the briefing crop so wider desktops can see more of the river.
import { canvas } from './canvas.mjs';

const palette = [
  '000000','151f32','203242','2d4753','446469','698484','98a99a','c8c49b', // slate
  '292637','41313b','5c4142','80544a','aa704e','d3965b','edb976','ffde93', // brick
  '142f3e','1a4652','225866','276f75','358b88','55aaa0','80cdb5','bcebc6', // water
  '183639','214a42','336248','517d48','82a042','b5ba4c','e2cb5c','ffdf74', // orchard
  '612731','a0352c','d6461c','fc6921','ff9934','ffcb58','fff2bc','fffbe0', // enamel
  '16233b','28466a','417795','6ba3ac','9bd7d1','cbf8df','e1ffff','fffad9', // metal
];
const width = 640, height = 164;
const { pixels, dot, box, line, pick, save } = canvas(width,height,palette,142);
box(0,0,width,66,38);
for (let ridge=0;ridge<3;ridge++) {
  for (let x=0;x<width;x++) {
    const y=12+ridge*13+Math.floor(Math.sin(x/22+ridge)*6+Math.sin(x/11)*3)+pick(3);
    box(x,y,1,65-y,[6,5,4][ridge]);
  }
}
function crown(x,y,r,base) {
  for (let j=-r;j<=r;j++) {
    const half=Math.floor(Math.sqrt(r*r-j*j));
    box(x-half,y+j,2*half,1,base+(j<0?1:0));
  }
  for (let i=0;i<r*5;i++) {
    const dx=pick(r*2)-r, dy=pick(r*2)-r;
    if (dx*dx+dy*dy>r*r) continue;
    const c=base+(dy+dx/2+pick(4)<0 ? 1+pick(2) : pick(2));
    box(x+dx,y+dy,1+pick(4),1+pick(3),c);
  }
}
for(let x=0;x<width;x+=6) crown(x,51+pick(7),6+pick(7),26);
box(0,62,width,5,25);
box(0,64,width,1,14);
box(0,66,width,height,20);

// Arches in oblique light. The dark return of the arch is visible at left.
for (const cx of [16,179,342,505,668]) {
  for (let dx=-81;dx<=81;dx++) {
    const x=cx+dx;
    const curve=(u,r)=>Math.round(71-49*Math.sqrt(Math.max(0,1-(u/r)**2)));
    const edge=curve(dx,72);
    const inner=Math.max(edge,curve(dx-15,72));
    box(x,10,1,inner-9,8);
    box(x,10,1,edge-10,10);
    for(let y=10;y<edge;y++) {
      const row=Math.floor(y/5);
      const mortar=y%5===0 || (x+row*6)%14===0;
      const stone=(row*3+Math.floor((x+row*6)/14))%5;
      dot(x,y,mortar ? 9 : [10,11,11,12,11][stone]);
    }
    const rim=curve(dx,78)-6;
    if (Math.abs(dx)<78) {
      const seam=Math.round(Math.asin(dx/78)*104)%11===0;
      box(x,rim,1,edge-rim,seam?9:12);
      dot(x,rim,14);
      dot(x,edge-1,9);
    }
    if (Math.abs(dx)>68) {
      box(x,57,1,4,9);
      box(x,57,1,1,14);
      box(x,61,1,11,dx>0?10:9);
      box(x,68,1,5,24);
    }
  }
}
for (const [y,h,c] of [[5,5,10],[4,2,14],[10,2,8],[12,1,13]]) box(0,y,width,h,c);
for(let x=0;x<width;x+=15) box(x,4,1,6,9);
for (const x of [82,105,159,216,231,253,422,477,517,600]) {
  for(let i=0;i<9;i++) {
    const top=5+pick(24), left=x+pick(32)-15;
    line(left,0,left,top,25);
    for(let y=0;y<top;y+=4) crown(left,y,2+pick(3),25+pick(2));
  }
}
for(let x=0;x<width;x+=9) {
  if (x>265 && x<408) continue;
  crown(x,54+pick(10),5+pick(13),24+pick(3));
}

// Broken reflections of the bridge piers and the strip of bright sky.
for(let y=66;y<height;y++) {
  for(let x=0;x<width;x++) {
    const d=y-66;
    if (y<74 && pixels[y*width+x]!==20) continue;
    const u=x+Math.floor(Math.sin(y*0.69)*5)+pick(4);
    const shade=Math.abs(u-348);
    const c=shade<55 ? (d<13?22:21) : shade<77 ? 18 : (d<38?17:18);
    dot(x,y,c);
  }
}
for(let i=0;i<2700;i++) {
  const x=pick(width),y=68+pick(height-68);
  const c=pixels[y*width+x];
  if(c<17||c>23)continue;
  const light=pick(6);
  box(x,y,1+pick(4+Math.floor((y-65)/6)),1,light===0?16:light===1?Math.min(c+2,23):c-1);
}
for (let i=0;i<170;i++){
  const x=275+pick(125),y=68+pick(70);
  box(x,y,2+pick(6),1,pick(3)?23:38);
}
for (const x of [247,421]) {
  box(x,67,26,6,8);box(x,66,26,2,11);box(x+1,66,11,1,14);
  for(let i=0;i<46;i++) box(x-6+pick(28),73+pick(24),3+pick(11),1,pick(2)?16:3);
}

// A timber jetty cuts into the foreground. Rope turns around the front pile.
for (let j=0;j<52;j++){
  const end=224-j;
  box(0,83+j,end,1,8);
  box(0,83+j,end-2,1,j%7===0?9:j%7===1?14:12);
  box(end-2,83+j,2,13,9);
  if(j%7===0) line(end-3,84+j,end-3,94+j,11);
}
for(let i=0;i<180;i++) {
  const x=pick(222),y=84+pick(47);
  if (x+y<285) box(x,y,2+pick(15),1,pick(2)?11:13);
}
for (const [x,y] of [[143,56],[195,62],[169,86]]) {
  box(x,y,15,51,8);box(x+1,y,9,47,10);box(x+1,y,4,43,12);
  box(x,y,15,3,14);box(x+2,y,10,2,11);
  for(let j=0;j<3;j++) {
    line(x-1,y+8+j*3,x+15,y+6+j*3,9);
    line(x-1,y+9+j*3,x+15,y+7+j*3,14);
    line(x+10,y+9+j*3,x+15,y+8+j*3,11);
  }
}
for(let j=0;j<3;j++)for(let x=148;x<200;x++)
  dot(x,67+j+Math.round(12*Math.sin((x-148)/52*Math.PI)+(x-148)/9),[15,13,9][j]);

// Sedge and seed heads frame the water at the right edge.
for(let i=0;i<240;i++) {
  const x=435+pick(216),y=105+pick(36);
  const h=pick(46)+4,dx=pick(37)-18;
  line(x,y,x+dx,y-h,24+pick(5));
  if(i%6===0) line(x+dx,y-h,x+dx+Math.sign(dx),y-h-6,13+pick(3));
}
save('jetty');

// Two racks on the bridge parapet, one from each side of the crossing.
function survey() {
  const { pixels: scene, box, line, save }=canvas(384,144,palette);
  for(let y=0;y<144;y++) {
    const source=y*width+128;
    scene.set(pixels.subarray(source,source+384),y*384);
  }
  box(0,86,384,58,9);
  for(let y=86;y<144;y+=14) {
    box(0,y,384,12,11);
    box(0,y,384,2,13);
    for(let i=0;i<16;i++)box((17*i+y*11)%384,y+3+i%8,8+i,1,10);
  }
  for(const [x,cap] of [[85,34],[202,42]]) {
    box(x-3,90,110,7,8);
    box(x,65,99,28,1);
    box(x+2,67,95,24,3);
    for(let i=0;i<3;i++) {
      const left=x+8+30*i;
      box(left,53,22,34,1);box(left+2,54,18,31,43);
      box(left+3,56,16,6,44);box(left+3,63,16,20,19);
      box(left+4,55,2,26,45);
      box(left+3,48,16,8,1);box(left+4,50,14,4,43);
      box(left+1,43,20,9,1);box(left+2,44,18,6,cap);
      box(left+2,44,18,1,38);
      for(let j=0;j<4;j++)box(left+3+j*4,45,1,4,cap+1);
      box(left+2,66,18,11,38);
      box(left+5,69,11,1,9);box(left+5,72,6+i*2,1,9);
    }
    box(x,80,99,10,1);box(x+1,81,97,8,12);box(x+1,81,97,2,15);
    for(const post of [x+1,x+92]) {
      box(post,67,6,22,9);box(post,67,4,22,13);
      line(post,68,post+4,68,15);box(post+1,84,2,2,3);
    }
  }
  save('survey-racks');
}
survey();

// A three-quarter view. The open mesh conveyor runs between the floats.
// Origin (64, 56) is at the waterline directly below the mast.
function skimmer(running) {
  const { box, line, dot, save, pixels }=canvas(128,80,palette);
  for (let j=0;j<13;j++) {
    for(let k=0;k<6;k++) {
      const x=34+pick(64),y=56+j;
      box(x,y,2+pick(10),1,[16,17,18,19,17,16,19,20][pick(8)]);
    }
    if (j%3!==0) box(46+pick(15),57+j,6+pick(18),1,j<6?33:12);
  }
  if (running) {
    for (let i=0;i<60;i++) {
      const x=pick(51), y=49+Math.round((50-x)*.24)+pick(7);
      box(x,y,2+pick(8),1,[20,21,22,23][pick(4)]);
    }
    for (let i=0;i<16;i++) box(90+pick(17),52+pick(5),1+pick(5),1,23);
  }
  // Floats, rubber bumpers, diagonal bands and white pinstripes.
  function float(x,y) {
    for(let i=0;i<56;i++) {
      const rise=Math.floor(i/10), nose=Math.max(0,i-49);
      const top=y+rise+Math.max(0,3-i), bottom=y+rise+11-nose;
      box(x+i,top,1,bottom-top+1,1);
      if (i===0||i===55) continue;
      box(x+i,top+1,1,3,36);
      box(x+i,top+4,1,Math.max(0,bottom-top-5),i>=48?33:34);
      dot(x+i,top+1,37);
      if (i<47)dot(x+i,top+4,38);
      if(i===7||i===35||i===47)box(x+i,top,2,11,2);
    }
    line(x-1,y+12,x+22,y+14,22);line(x+32,y+15,x+45,y+16,23);
  }
  float(49,33);
  for(let i=0;i<20;i++) {
    const y=38+i;
    const x=70-Math.floor(i*.81);
    box(x,y,30,1,1);
    line(x+3,y,x+26,y, i%4===0 ? 5 : 3);
    dot(x+29,y,38);
  }
  for(let i=0;i<6;i++) line(71+i*5,39,56+i*5,56,1);
  line(98,39,82,57,38);line(100,39,84,57,42);
  line(84,58,98,56,23);
  // A cap at the back of the basket. The moving bottle is a separate layer.
  if(running) {
    box(69,47,5,3,35);box(70,47,4,1,38);
  }
  // Tilted electronics housing with a solar panel and two sensor lenses.
  for(let i=0;i<12;i++){
    const x=45-i;
    box(x,26+i,38,1,1);
    box(x+1,27+i,36,9,38);
    if(i>0&&i<11)box(x+3,26+i,31,1,i%4===0?43:41);
  }
  for(let i=0;i<5;i++)line(49+i*6,27,40+i*6,36,42);
  line(82,27,71,38,1);line(82,28,82,40,1);
  for(let j=0;j<10;j++)line(72,38+j,81,28+j, j>6?4:6);
  box(37,39,33,7,35);box(38,39,31,1,37);
  box(44,40,11,4,1);box(45,41,3,2,44);box(51,41,3,2,42);
  for(let x=58;x<67;x+=3)box(x,41,1,3,32);
  // Guard rail, mast, starboard lamp, short aerial.
  box(45,19,3,12,1);box(46,19,1,12,6);
  box(68,18,3,12,1);box(69,18,1,11,38);
  box(45,18,26,3,1);box(46,18,24,1,38);
  box(52,15,12,5,1);box(53,15,10,3,38);box(60,16,3,2,6);
  box(69,7,2,12,1);box(68,6,4,3,1);box(69,6,2,2,36);
  box(46,10,1,9,1);
  box(72,20,6,6,1);box(73,21,4,3,running?23:4);
  if(running) box(74,21,2,2,39);
  float(28,44);
  line(33,43,69,46,1);line(36,43,37,39,1);line(65,46,66,42,1);
  line(37,39,66,42,1);line(37,38,66,41,38);
  for(let i=0;i<4;i++) box(39+i*5,50+Math.floor(i/2),3,2,1);
  save(running?'skimming':'moored',true);
  return pixels;
}
const hull=skimmer(false);
skimmer(true);

// Upstream, looking through willow branches at the skimmer's first catch
// of the day. The boat is the same one; the bank and the light have changed.
for (let x=0;x<width;x++) {
  for (let y=0;y<height;y++) {
    if (y<49) dot(x,y,5);
    else if (y<68) dot(x,y,25);
    else if (x<236 || x>410) dot(x,y,18);
  }
}
for(let x=0;x<width;x+=9) crown(x,40+pick(15),13+pick(10),24+pick(3));
for(let i=0;i<1200;i++) {
  const x=pick(width),y=68+pick(94);
  if (x<265 || x>400) box(x,y,2+pick(14),1,[16,19,20,20,21,24,25][pick(7)]);
}
for(const x of [193,219,438,476]) {
  for (let y=0;y<79;y++) {
    const left=x+Math.round(10*Math.sin(y/22));
    box(left,y,17,1,8);box(left+4,y,10,1,9);box(left+10,y,3,1,11);
  }
  for (let i=0;i<60;i++) {
    const left=x+pick(108)-51;
    const length=75-Math.floor(Math.abs(left-x)*.65)-pick(32);
    for(let y=0;y<length;y++) {
      const dx=left+Math.round(Math.sin(y/17)*6);
      dot(dx,y,25);
      if (pick(4)) box(dx+pick(3)-1,y,2,2,26+pick(4));
    }
  }
  for (let j=0;j<52;j++)box(x-28+pick(58),77+pick(6),2+pick(9),1,44+pick(3));
}
for(let i=0;i<hull.length;i++){
  if(hull[i]) dot(251+i%128,26+Math.floor(i/128),hull[i]);
}
// Yellow rubber boot, dark sole, red trim, toe pointing out of the basket.
const boot=[
  '#############',
  '#RRRRRRRRRRR#',
  '#RRRRRRRRRRR#',
  '.#oooyyywwy#.',
  '.#oooyyywwy#.',
  '.#oooyyywwy#.',
  '.#oooyyywwy#.',
  '.#oooyyywwy#.',
  '.#oooyyywwy#.',
  '.#oooyyyywy#.',
  '.#oooyyyyyy#.',
  '.#oooyyyyyyy#.',
  '.#oooyyyyyyyy####.',
  '.#oooyyyyyyyywwww##',
  '.#ooyyyyyyyyyyyywww#',
  '.#ooyyyyyyyyyyyyyyy#',
  '.#ooooooooyyyyyyyyy#',
  '.###################',
  '.#RRRRR##RRRRRRRRR#.',
  '.######..#########..',
];
boot.forEach((row,y)=>[...row].forEach((key,x)=>{
  if(key!=='.') dot(330+x,55+y,{'#':1,R:33,o:36,y:37,w:38}[key]);
}));
// Frame the basket close enough for the toe of the boot to read on a laptop.
const closeUp=canvas(320,130,palette);
for(let y=0;y<130;y++) {
  const offset=(y+6)*width+160;
  closeUp.pixels.set(pixels.subarray(offset,offset+320),y*320);
}
closeUp.save('willow');
