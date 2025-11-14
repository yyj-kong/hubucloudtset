import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const now = new Date();

const restaurants = [
    // 校园食堂
    {
        name: '一食堂 - 学子餐厅',
        address: '湖北大学 一食堂',
        phone: '027-88888801',
        qq: '123456',
        wechat: 'xuezi_canting',
        description: '物美价廉，学生常去的校园食堂，主打家常菜与套餐。',
        type: 'campusfood',
        cover: '/card-images/page-1.webp',
        tags: ['校园', '实惠', '快餐'],
        preview: ['/card-images/page-1.webp', '/card-images/page-2.webp'],
        openTime: '07:00-21:00',
        rating: 4.3,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '一食堂一楼 靠近东门',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: false,
        menuText: '热菜、盖浇饭、面点、汤品等',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
    {
        name: '二食堂 - 风味小馆',
        address: '湖北大学 二食堂',
        phone: '027-88888802',
        qq: '223344',
        wechat: 'fengwei_shop',
        description: '地方特色小炒，椒香十足，适合三两朋友聚餐。',
        type: 'campusfood',
        cover: '/card-images/page-3.webp',
        tags: ['校园', '小炒', '麻辣'],
        preview: ['/card-images/page-3.webp', '/card-images/page-4.webp'],
        openTime: '10:30-20:30',
        rating: 4.2,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '二食堂二楼 楼梯右侧',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: false,
        menuText: '干锅、盖饭、炒菜',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
    // 主食
    {
        name: '热干面馆',
        address: '湖北大学 西门商业街 12号',
        phone: '027-88888803',
        qq: '998877',
        wechat: 'reganmian-001',
        description: '地道武汉风味热干面，搭配蛋酒更惬意。',
        type: 'mainfood',
        cover: '/card-images/page-5.webp',
        tags: ['武汉', '面食', '招牌'],
        preview: ['/card-images/page-5.webp', '/card-images/page-6.webp'],
        openTime: '06:30-21:30',
        rating: 4.6,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '西门小吃一条街入口处',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: true,
        menuText: '热干面、蛋酒、糯米鸡、豆皮',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
    // 饮品
    {
        name: '快乐奶茶',
        address: '湖北大学 北门美食城 2层',
        phone: '027-88888804',
        wechat: 'happytea',
        description: '鲜奶现煮，水果现切，招牌黑糖珍珠鲜奶。',
        type: 'drinks',
        cover: '/card-images/page-7.webp',
        tags: ['奶茶', '水果茶', '黑糖'],
        preview: ['/card-images/page-7.webp', '/card-images/page-8.webp'],
        openTime: '10:00-22:30',
        rating: 4.5,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '北门美食城二层电梯口',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: false,
        menuText: '现煮鲜奶、黑糖珍珠、鲜果茶',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
    // 甜品
    {
        name: '小甜甜甜品屋',
        address: '湖北大学 南区生活区 5号楼一层',
        phone: '027-88888805',
        qq: '567890',
        description: '每日新鲜烘焙，蛋糕、曲奇与慕斯甜而不腻。',
        type: 'dessert',
        cover: '/card-images/page-9.webp',
        tags: ['甜品', '烘焙', '下午茶'],
        preview: ['/card-images/page-9.webp', '/card-images/page-10.webp'],
        openTime: '11:00-21:00',
        rating: 4.4,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '南区生活区超市旁',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: false,
        menuText: '慕斯、拿破仑、曲奇、蛋挞',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
    // 娱乐
    {
        name: '七号台球俱乐部',
        address: '湖北大学 东门外文化广场 地下1层',
        phone: '027-88888806',
        wechat: 'billiards7',
        description: '标准台球桌、包厢休闲区，学生优惠。',
        type: 'entertainment',
        cover: '/card-images/page-11.webp',
        tags: ['台球', '休闲', '学生优惠'],
        preview: ['/card-images/page-11.webp', '/card-images/page-12.webp'],
        openTime: '10:00-24:00',
        rating: 4.6,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '东门外地下街B1层',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: false,
        menuText: '中式八球、斯诺克',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
    {
        name: '乐声KTV',
        address: '湖北大学 西门 华联广场 3层',
        phone: '027-88888807',
        qq: 'ktv-001',
        description: '音响专业调校，中小包到大包齐全，适合聚会。',
        type: 'entertainment',
        cover: '/card-images/page-13.webp',
        tags: ['KTV', '聚会', '夜生活'],
        preview: ['/card-images/page-13.webp', '/card-images/page-14.webp'],
        openTime: '13:00-02:00',
        rating: 4.3,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '西门华联广场三层电梯口',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: false,
        menuText: '曲目全、新歌快、包厢多',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
    {
        name: 'NEXT电竞馆',
        address: '湖北大学 北门 创客中心 2层',
        phone: '027-88888808',
        wechat: 'next-esports',
        description: '高配置主机，外设齐全，适合开黑与赛事观赛。',
        type: 'entertainment',
        cover: '/card-images/page-15.webp',
        tags: ['电竞', '网咖', '赛事'],
        preview: ['/card-images/page-15.webp', '/card-images/page-16.webp'],
        openTime: '10:00-02:00',
        rating: 4.7,
        latitude: 30.5951,
        longitude: 114.4086,
        locationDescription: '北门创客中心二层',
        orderQrCode: null,
        orderLink: null,
        blackCardAccepted: true,
        menuText: '电竞外设、主题包厢、赛事包场',
        menuImages: [],
        createdAt: now,
        updatedAt: now,
    },
];

async function main() {
    console.log('开始导入模拟餐饮/娱乐数据...');

    const countBefore = await prisma.restaurant.count();
    console.log(`当前已有 ${countBefore} 条餐厅/娱乐数据。`);

    for (const r of restaurants) {
        // 如果同名同类型存在，则跳过，避免重复
        const exists = await prisma.restaurant.findFirst({
            where: { name: r.name, type: r.type },
            select: { id: true },
        });
        if (exists) {
            console.log(`跳过已存在：${r.name} (${r.type})`);
            continue;
        }

        await prisma.restaurant.create({ data: r });
        console.log(`✓ 新增：${r.name} (${r.type})`);
    }

    const countAfter = await prisma.restaurant.count();
    console.log(`完成。现在共有 ${countAfter} 条数据。新增 ${countAfter - countBefore} 条。`);
}

main()
    .catch((e) => {
        console.error('导入失败：', e);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
