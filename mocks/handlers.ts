import { http, HttpResponse, delay } from 'msw'
import { getPexelsPhoto, isPexelsReady, getPexelsCacheSize, preloadPexels, loadMorePexels } from './pexels'

// ---- Local SVG placeholders ----

function svgPhoto(w: number, h: number, hue: number): string {
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    `<defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `<stop offset="0%" style="stop-color:hsl(${hue},65%,55%)"/>`,
    `<stop offset="50%" style="stop-color:hsl(${(hue + 20) % 360},60%,45%)"/>`,
    `<stop offset="100%" style="stop-color:hsl(${(hue + 40) % 360},55%,35%)"/>`,
    `</linearGradient></defs>`,
    `<rect width="${w}" height="${h}" fill="url(#g)"/>`,
    `</svg>`,
  ].join('')
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function svgAvatar(name: string, hue: number): string {
  const initial = name.charAt(0)
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">`,
    `<circle cx="40" cy="40" r="40" fill="hsl(${hue},50%,45%)"/>`,
    `<text x="40" y="40" text-anchor="middle" dominant-baseline="central" font-size="30" fill="white" font-family="sans-serif" font-weight="bold">${initial}</text>`,
    `</svg>`,
  ].join('')
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// ---- Metadata ----

type Category = '风光' | '人像' | '街头' | '建筑' | '航拍' | '纪实' | '夜景'

const PHOTOGRAPHERS: { name: string; title: string; category: Category }[] = [
  { name: '林柏宏', title: '风光摄影师', category: '风光' },
  { name: '陈漫', title: '人像摄影师', category: '人像' },
  { name: '张悦然', title: '街头摄影师', category: '街头' },
  { name: '王建新', title: '建筑摄影师', category: '建筑' },
  { name: '李明远', title: '航拍摄影师', category: '航拍' },
  { name: '赵晓楠', title: '纪实摄影师', category: '纪实' },
  { name: '周子涵', title: '夜景摄影师', category: '夜景' },
]

const CATEGORY_TITLES: Record<Category, string[]> = {
  '风光': ['废弃工厂的晨光','西湖·黄昏时分','极光之下的冰岛黑沙滩','京都枫叶季','雪山下的牧羊人','大漠孤烟直','海岸线的最后一抹余晖','晨雾中的梯田','高原上的星空轨迹','雪山倒影湖泊','夏日的向日葵花海','黄山的云海日出','九寨沟的秋色','桂林山水甲天下','梅里雪山的日照金山','泸沽湖的静谧清晨','张家界的奇峰异石','稻城亚丁的牛奶海','喀纳斯的秋日童话'],
  '人像': ['樱花树下的和服少女','胡同里的猫','老茶馆里的时光','地铁里的陌生人','毕业季的笑脸','街角咖啡店的橱窗','雨天的公交站','公园里的遛鸟人','菜市场的烟火气','弄堂里的理发店','广场上的舞者','夜市的小贩','图书馆的角落','候车室的等待','城市天际线的几何美学'],
  '街头': ['东京深夜霓虹','城市地铁路线图','雨后的老街巷弄','上海外滩的百年建筑','渔港的清晨集市','城市立交桥的几何线条','小巷里的猫影','夜市霓虹','过街天桥的黄昏','拆迁区的涂鸦墙','老城区的晾衣杆','十字路口的交警','人行道上的落叶'],
  '建筑': ['工业遗迹的钢铁森林','故宫的飞檐斗拱','现代美术馆的光影','螺旋楼梯的韵律','玻璃幕墙的反射','老厂房的涅槃重生','苏州博物馆的几何之美','土楼的圆形天空','水立方的气泡结构','鸟巢的钢铁编织','古村落的山墙马头'],
  '航拍': ['俯瞰城市脉络','航拍梯田曲线','云端之上的风车阵','俯瞰港口集装箱码头','盐田的色彩拼图','盘山公路的优美弧线','城市中轴线的对称之美','海岛的翡翠色海岸','稻田里的麦田怪圈'],
  '纪实': ['手工艺人的最后坚守','春运大潮中的回乡人','即将消失的村落','城市改造中的棚户区','古镇的清晨薄雾','运河上的船家','寺庙香客的虔诚','老街的最后一家铁匠铺','雪域高原的朝圣者'],
  '夜景': ['城市不眠夜','月光下的古桥','星空下的帐篷','烟火绽放的瞬间','深夜的便利店','霓虹灯下的情侣','灯光璀璨的维港','月光洒满的沙漠','深夜书房的台灯'],
}

const DESCRIPTIONS: Record<Category, string[]> = {
  '风光': ['清晨六点，阳光穿透废弃厂房破碎的窗户，在满是灰尘的空气中划出丁达尔效应。','拍摄于杭州西湖长桥，黄昏时分天空呈现出丰富的暖色调层次。','冰岛维克黑沙滩，零下二十度的深夜，极光在头顶舞动。40秒长曝光记录下了绿色光带的完整轨迹。','深秋的京都岚山，火红的枫叶与古老的寺庙相映成趣。','云南元阳梯田，清晨的雾气在山谷间流淌，层层叠叠的水田反射着天空的蓝色。'],
  '人像': ['京都清水寺，樱花盛开季节，穿着和服的女子在花雨中撑伞走过。85mm大光圈将背景虚化为粉色光斑。','在喧闹都市的角落，一张面孔诉说着千言万语。50mm定焦捕捉每一个微妙的表情变化。','逆光下的人物轮廓被阳光勾勒出金色的边缘。'],
  '街头': ['涩谷十字路口，午夜时分霓虹灯与车灯在潮湿的路面上反射出迷离的光影。','北京后海胡同，一只橘猫慵懒地趴在四合院的屋檐上晒太阳。','雨后半小时的老街，青石板路面还泛着水光。'],
  '建筑': ['站在金融中心的天台上，利用超广角镜头将玻璃幕墙的几何线条压缩进画面。','东北老工业基地，废弃的炼钢厂房里铁锈与野草共存。','外滩万国建筑群，用移轴镜头将百年历史建筑变为微缩模型效果。'],
  '航拍': ['从高空俯拍城市立交桥的复杂线路，对称构图加上蓝调时刻的路灯与车灯光轨交织。','新疆赛里木湖，五月的湖边积雪尚未消融，湖水倒映着天山的雪峰。','初夏的伊犁河谷，连绵起伏的山丘上开满了金黄色的向日葵。'],
  '纪实': ['舟山沈家门渔港，凌晨四点的海鲜早市已经人声鼎沸。渔船灯火在晨雾中闪烁。','西藏纳木错湖畔，帐篷外的星空璀璨如钻石。','内蒙古巴丹吉林沙漠，黄昏时分沙丘曲线在侧光下呈现出强烈的明暗对比。'],
  '夜景': ['厦门环岛路，日落后的蓝调时刻，海天交界处残留着一抹粉紫色的余晖。','夜上海的弄堂深处，昏黄的路灯在老墙上投下斑驳光影。'],
}

// ---- Lazy photo builder (waits for Pexels, then builds once) ----

let _photos: ReturnType<typeof buildPhotos> | null = null

function buildPhotos() {
  const total = isPexelsReady() ? getPexelsCacheSize() : 200

  return Array.from({ length: Math.max(total, 200) }, (_, i) => {
    const pexelsPhoto = getPexelsPhoto(i)
    const photographer = PHOTOGRAPHERS[i % PHOTOGRAPHERS.length]
    const titles = CATEGORY_TITLES[photographer.category]
    const descs = DESCRIPTIONS[photographer.category]
    const hue = (i * 47) % 360
    const w = pexelsPhoto?.width ?? [800, 800, 800, 800, 800, 600, 900][i % 7]
    const h = pexelsPhoto?.height ?? [533, 1200, 800, 600, 1000, 900, 600][i % 7]

    // Use real Pexels metadata when available, else fallback to Chinese fabrications
    const title = pexelsPhoto?.alt ?? titles[i % titles.length]
    const author = pexelsPhoto?.photographer ?? photographer.name
    const authorTitle = pexelsPhoto ? 'Pexels 摄影师' : photographer.title
    const category = pexelsPhoto ? guessCategory(pexelsPhoto.alt) : photographer.category
    const description = pexelsPhoto ? pexelsPhoto.alt : descs[i % descs.length]
    const avatar = pexelsPhoto
      ? svgAvatar(pexelsPhoto.photographer, (i * 73) % 360)
      : svgAvatar(photographer.name, (i * 73) % 360)

    return {
      id: `${i + 1}`,
      width: w,
      height: h,
      imageUrl: pexelsPhoto?.imageUrl ?? svgPhoto(w, h, hue),
      thumbUrl: pexelsPhoto?.thumbUrl ?? svgPhoto(30, Math.round(h * 30 / w), hue),
      title,
      category,
      author,
      authorTitle,
      avatar,
      likes: Math.floor(Math.random() * 2000) + 50,
      liked: false,
      description,
    }
  })
}

function guessCategory(alt: string): Category {
  const lower = alt.toLowerCase()
  if (/mountain|lake|landscape|sunset|ocean|sea|beach|forest|river|snow|sky|nature/i.test(lower)) return '风光'
  if (/people|woman|man|girl|boy|person|portrait|face/i.test(lower)) return '人像'
  if (/street|urban|city|building|architecture|bridge/i.test(lower)) return '建筑'
  if (/night|dark|neon|moon|light/i.test(lower)) return '夜景'
  return '纪实'
}

async function ensurePhotos() {
  await preloadPexels()
  if (!_photos) {
    _photos = buildPhotos()
  }
}

async function ensureEnoughPhotos(neededIndex: number) {
  await ensurePhotos()
  // If Pexels is available but cache not enough for current page, load more
  if (isPexelsReady() && getPexelsCacheSize() > 0 && getPexelsCacheSize() < neededIndex) {
    await loadMorePexels()
    _photos = buildPhotos()
  }
}

// ---- Handlers ----

export const handlers = [
  http.get('/api/posts', async ({ request }) => {
    await delay(400)

    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20')
    // Ensure enough Pexels photos for current page, load more if needed
    await ensureEnoughPhotos(page * pageSize)
    const keyword = (url.searchParams.get('keyword') || '').trim().toLowerCase()
    const category = (url.searchParams.get('category') || '').trim()

    let filtered = _photos!
    if (keyword) {
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(keyword) ||
          p.author.toLowerCase().includes(keyword) ||
          p.description.toLowerCase().includes(keyword),
      )
    }
    if (category && category !== '全部') {
      filtered = filtered.filter((p) => p.category === category)
    }

    const start = (page - 1) * pageSize
    const end = start + pageSize
    const list = filtered.slice(start, end)

    return HttpResponse.json({
      list,
      total: filtered.length,
      hasMore: end < filtered.length,
    })
  }),

  http.get('/api/posts/:id', async ({ params }) => {
    await delay(300)
    await ensurePhotos()

    const id = params.id as string
    const img = _photos![parseInt(id) - 1]
    if (!img) {
      return new HttpResponse(null, { status: 404 })
    }
    return HttpResponse.json({ ...img, liked: Math.random() > 0.5 })
  }),

  http.post('/api/posts/:id/like', async () => {
    await delay(200)
    return HttpResponse.json({ code: 0, message: 'success' })
  }),

  http.post('/api/posts/:id/favorite', async () => {
    await delay(200)
    return HttpResponse.json({ code: 0, message: 'success' })
  }),
]
