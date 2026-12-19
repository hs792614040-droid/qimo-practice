// 星空、邮票和飞船共用矢量组件。每个容器的渐变和裁切路径使用独立的 ID。
const destinations = [
  ['蜜桃环星','#ffdf99','#ff9061','#aa405d','信到了！我在星环边留了两把椅子。等你下次来，一起看日落。'],
  ['薄荷海','#afffe7','#38ceba','#196099','你寄来的星光掉进海里，今晚整片沙滩都在发亮。'],
  ['莓果月','#ffd0db','#ec81bd','#7b3b92','月亮上的莓果熟了。我挑了最甜的那颗，放在你的回程口袋里。'],
  ['琥珀丘','#fff598','#efb535','#b85e25','风把你的信吹上了山顶。我追着它跑，正好赶上第一缕阳光。'],
  ['蓝鲸湾','#b5eaff','#6b91ff','#39449f','今晚的鲸群排成了一个箭头。它们说，那是你回家的方向。'],
  ['极光岛','#ecdbff','#bc8dff','#6043b4','六站的邮戳拼成了一片星空。抬头看，最亮的那颗就是你。']
]
function spacePlanet(index,id) {
  const [,light,mid,shadow]=destinations[index]
  const ring=index%3===0
  const stripe=`<path fill="${light}" opacity=".5" d="M-65 -30Q-12 -10 65 -31V-15Q-15 5 -65 -17ZM-65 -10Q-6 12 65 -9V-5Q0 14 -65 -5ZM-65 8Q-12 24 65 10V23Q-12 38 -65 17Z"/>`
  const sea=`<path fill="${light}" opacity=".65" d="M-58 -15Q-14 -50 3 -33T50 -12L55 6Q34 -12 16 2T-58 -6ZM-57 24Q-31 5 -9 12T60 24V37Q28 27 0 36T-57 29Z"/><path d="M-45 -11Q-15 -35 0 -23T48 -9M-42 19Q-23 8 0 19T50 16" stroke="#fff" opacity=".55" stroke-width="3" fill="none"/>`
  const craters=[[-25,-18,11],[12,-30,5],[15,14,16],[-20,26,6],[37,-12,7]].map(([x,y,r])=>
    `<circle cx="${x}" cy="${y+2}" r="${r}" fill="${light}" opacity=".6"/><circle cx="${x}" cy="${y}" r="${r}" fill="${shadow}" opacity=".58"/>`).join('')
  const orbit=`<ellipse rx="74" ry="16" fill="none" stroke="${light}" stroke-width="7"/><ellipse rx="83" ry="20" fill="none" stroke="${light}" stroke-width="1.6"/>`
  return `<defs><radialGradient id="${id}G" cx=".27" cy=".18" r=".88"><stop stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${shadow}"/></radialGradient>
    <clipPath id="${id}C"><circle r="50"/></clipPath></defs>
    <g transform="rotate(${[-19,20,-11,24,-12,18][index]})">${ring?orbit:''}
      <circle r="50" fill="url(#${id}G)"/><g clip-path="url(#${id}C)">${[stripe,sea,craters][index%3]}
      <path fill="#281450" opacity=".2" d="M-48 18Q30 57 45 -33L70 53H-55Z"/></g>
      <path d="M-44 -16A47 47 0 0 1 -9 -46" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>
      ${ring?`<path d="M-74 0a74 16 0 0 0 148 0" fill="none" stroke="${light}" stroke-width="7"/><path d="M-83 0a83 20 0 0 0 166 0" stroke="${light}" stroke-width="1.6" fill="none"/>`:''}
    </g>`
}
function spaceShip(id) {
  return `<defs>
    <linearGradient id="${id}Hull" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".53" stop-color="#fff8da"/><stop offset=".58" stop-color="#c8dafb"/><stop offset="1" stop-color="#887dbf"/></linearGradient>
    <linearGradient id="${id}Red" x2=".25" y2="1"><stop stop-color="#ffb450"/><stop offset=".5" stop-color="#ff6852"/><stop offset="1" stop-color="#bd3152"/></linearGradient>
    <radialGradient id="${id}Glass" cx=".25" cy=".16" r=".82"><stop stop-color="#c2ffff"/><stop offset="1" stop-color="#388cbf"/></radialGradient>
    </defs>
    <g transform="rotate(-14)" stroke="#302657" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
    <g class="flyFlame" stroke="none"><path d="M-80 3Q-113 -6 -156 25Q-127 19 -110 31L-131 39Q-99 55 -78 30Z" fill="#ff844e"/><path d="M-75 10Q-99 6 -130 23Q-117 21 -103 32L-80 28Z" fill="#fff29f"/></g>
    <path d="M-50 1Q-92 -48 -117 -26Q-99 -12 -97 11L-84 23" fill="url(#${id}Red)"/>
    <path d="M-66 31Q-78 64 -113 60L-89 24" fill="#e9464b"/>
    <path d="M-75 4L-96 6L-94 35L-74 34" fill="#74699b"/>
    <circle cx="-7" cy="-27" r="58" fill="url(#${id}Glass)" stroke-width="5"/>
    <circle cx="-7" cy="-27" r="54" fill="none" stroke="#bff7ff" stroke-width="3"/>
    <path d="M-50 -48Q-45 -64 -25 -71" stroke="#fff" opacity=".9" stroke-width="6" fill="none"/>
    <path d="M-57 -4Q-82 -16 -91 -45L-107 -37L-107 -55Q-79 -56 -56 -27" fill="#ff6741"/>
    <path d="M-45 -32L-41 -60Q-40 -65 -34 -62L-15 -50Q-3 -54 9 -49L28 -59Q34 -62 34 -54L34 -28Q48 0 13 12Q-38 20 -46 -5Q-52 -17 -45 -32Z" fill="#ffca7c"/>
    <path d="M-37 -53L-35 -38L-25 -45ZM27 -50L17 -44L28 -38Z" fill="#f17f72" stroke="none"/>
    <path d="M-35 0Q-27 -20 -14 -18L1 -28Q6 -30 11 -20Q24 -17 30 -3L20 13H-20" fill="#fff5d9" stroke="none"/>
    <path d="M-15 -48l3 8m10 -10 1 10m10 -7 -1 7" stroke="#ea8843" stroke-width="4"/>
    <g fill="#382c54" stroke="none"><ellipse cx="-19" cy="-24" rx="4" ry="6"/><ellipse cx="19" cy="-24" rx="4" ry="6"/><path d="M-3 -17h8l-4 4Z"/></g>
    <path d="M-6 -13Q-3 -8 1 -14Q5 -8 9 -13" fill="none" stroke-width="2.6"/>
    <path d="M-33 -14h7m52 0h5" stroke="#f88472" stroke-width="5"/>
    <path d="M-85 -2Q-33 -9 8 -7Q84 -6 117 22Q77 62 -10 53L-80 42Q-88 23 -85 -2Z" fill="url(#${id}Hull)"/>
    <path d="M69 3Q99 8 117 22Q99 41 61 48Q75 23 69 3Z" fill="url(#${id}Red)"/>
    <path d="M-59 -4L-55 46L-72 44L-76 -3Z" fill="#ff6252"/>
    <path d="M-14 23Q-43 48 -87 53Q-74 21 -38 18Z" fill="url(#${id}Red)"/>
    <rect x="8" y="8" width="37" height="25" rx="4" fill="#ffbf48"/><path d="M10 11l17 12 16 -12" stroke-width="2.8" fill="none"/>
    <path d="M81 11l14 6" stroke="#ffdc8b" stroke-width="4"/>
    </g>`
}
function spaceSky(count=68) {
  const dots=Array.from({length:count},(_,i)=>{
    const x=(i*137+31)%700, y=(i*i*17+37*i+19)%350
    return i%6?`<circle cx="${x}" cy="${y}" r="${.8+i%4*.38}" opacity=".${4+i%6}"/>`:
      `<path transform="translate(${x} ${y}) scale(${.5+i%5*.21})" d="M0 -9Q0 0 7 0Q0 0 0 9Q0 0 -7 0Q0 0 0 -9" fill="#ffe497"/>`
  }).join('')
  return `<svg class="spaceSky" aria-hidden="true" viewBox="0 0 700 350" preserveAspectRatio="xMidYMid slice"><g fill="white">${dots}</g>
    <g stroke="#f4ceff" stroke-linecap="round"><path d="M279 12l-60 32M560 47l-67 34M119 162l-32 16" opacity=".38"/><path d="M227 40l-8 4m282 33l-8 4m-399 93l-7 4" stroke-width="2.5"/></g></svg>`
}
function spaceCover(index) {
  return `<svg viewBox="0 0 700 360" aria-hidden="true" class="spaceCover">
    <g transform="translate(531 127) scale(1.6)">${spacePlanet(index,'arrival')}</g>
    <g stroke-linecap="round" fill="none">
      <path d="M-60 398Q96 246 275 236" stroke="#ff897e" stroke-width="27" opacity=".26"/>
      <path d="M-60 398Q96 246 275 236" stroke="#ffbb7d" stroke-width="11" opacity=".9"/>
      <path d="M-10 394Q112 264 275 248M85 269l38 -16m30 -12 35 -11" stroke="#fff4b6" stroke-width="3" opacity=".8"/>
    </g>
    <g transform="translate(360 179) scale(1.23)"><g class="flyBob">${spaceShip('postal')}</g></g>
    <g fill="#ffe777"><path d="M561 245l5 11 12 1 -9 8 2 12 -10 -6 -11 6 2 -12 -9 -8 12 -1Z"/><circle cx="183" cy="121" r="5"/><circle cx="606" cy="69" r="4"/></g>
    <path d="M-65 481Q373 208 850 340V500H-65" fill="#706ab9"/>
    <path d="M-65 495Q411 247 850 355V510H-65Z" fill="#46478b"/>
    <g transform="translate(591 291) rotate(8)"><path d="M-8 19V-10H8V19M0 -10V-61" stroke="#373461" fill="#373461" stroke-width="5"/><path fill="#ff9572" d="M3 -61H55L45 -48L55 -35H3Z"/><path stroke="#ffe6aa" fill="none" stroke-width="2" d="M10 -55h23v15H10ZM10 -55l12 9 11 -9"/></g></svg>`
}
