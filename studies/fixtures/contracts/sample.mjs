import {writeFileSync} from 'node:fs'
const bars=Buffer.alloc(320*180*3)
for(let y=0;y<180;y++) for(let x=0;x<320;x++){
  const color=7-Math.floor(x/40)
  for(let c=0;c<3;c++)
    bars[(y*320+x)*3+c]=y>=140 ? Math.floor(255*x/319) : (color & (4>>c)) ? 255 : 0
}
writeFileSync('bars.rgb',bars)
