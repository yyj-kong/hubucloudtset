import { PrismaClient } from '@prisma/client';
import { createId } from '@paralleldrive/cuid2';

const prisma = new PrismaClient();

const services = [
    {
        href: 'http://122.204.223.188/',
        icon: 'Wifi',
        title: '校园网登录',
        description: '校园网络认证',
        color: 'bg-sky-50 hover:bg-sky-100 text-sky-600',
        isExternal: true,
    },
    {
        href: 'https://sso.hubu.edu.cn/lyuapServer/login?service=https%3A%2F%2Fjwxt.hubu.edu.cn%2Fsso.jsp',
        icon: 'GraduationCap',
        title: '教务系统',
        description: '学生教务管理',
        color: 'bg-teal-50 hover:bg-teal-100 text-teal-600',
        isExternal: true,
    },
    {
        href: 'https://one.hubu.edu.cn/#/index51',
        icon: 'Building2',
        title: '智慧琴园',
        description: '校园服务平台',
        color: 'bg-cyan-50 hover:bg-cyan-100 text-cyan-600',
        isExternal: true,
    },
    {
        href: '/activity',
        icon: 'Calendar',
        title: '活动专区',
        description: '萧云活动',
        color: 'bg-rose-50 hover:bg-rose-100 text-rose-600',
        isExternal: false,
    },
    {
        href: '/forum',
        icon: 'MessageSquare',
        title: '论坛',
        description: '学术讨论与交流',
        color: 'bg-blue-50 hover:bg-blue-100 text-blue-600',
        isExternal: false,
    },
    {
        href: '/food',
        icon: 'UtensilsCrossed',
        title: '美食',
        description: '校园周边美食',
        color: 'bg-orange-50 hover:bg-orange-100 text-orange-600',
        isExternal: false,
    },
    {
        href: '/food-password',
        icon: 'Lock',
        title: '美食口令',
        description: '群内抽奖口令',
        color: 'bg-red-50 hover:bg-red-100 text-red-600',
        isExternal: false,
    },
    {
        href: '/life',
        icon: 'HomeIcon',
        title: '生活',
        description: '生活好物推荐',
        color: 'bg-amber-50 hover:bg-amber-100 text-amber-600',
        isExternal: false,
    },
    {
        href: '/entertainment',
        icon: 'Gamepad2',
        title: '娱乐',
        description: '放松身心好去处',
        color: 'bg-violet-50 hover:bg-violet-100 text-violet-600',
        isExternal: false,
    },
    {
        href: '/jobs',
        icon: 'Briefcase',
        title: '兼职',
        description: '校园兼职招聘',
        color: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600',
        isExternal: false,
    },
    {
        href: '/card',
        icon: 'Package',
        title: '黑卡',
        description: '黑卡相关服务',
        color: 'bg-purple-50 hover:bg-purple-100 text-purple-600',
        isExternal: false,
    },
    {
        href: '/drivingschool',
        icon: 'Car',
        title: '驾校',
        description: '驾校报名服务',
        color: 'bg-green-50 hover:bg-green-100 text-green-600',
        isExternal: false,
    },
    {
        href: '#',
        icon: 'Sparkles',
        title: '到梦空间',
        description: '校园活动',
        color: 'bg-pink-50 hover:bg-pink-100 text-pink-600',
        isComingSoon: true,
        isExternal: false,
    },
];

async function main() {
    console.log('开始初始化首页服务...');

    const existing = await prisma.homeService.count();
    if (existing > 0) {
        console.log(`数据库已有 ${existing} 条服务数据，是否清空重新导入？`);
        console.log('跳过导入（如需重置请手动删除后再运行）');
        return;
    }

    for (let i = 0; i < services.length; i++) {
        const service = services[i];
        await prisma.homeService.create({
            data: {
                id: createId(),
                title: service.title,
                href: service.href,
                icon: service.icon,
                description: service.description,
                color: service.color,
                order: i,
                enabled: true,
                isComingSoon: service.isComingSoon || false,
                isExternal: service.isExternal,
            },
        });
        console.log(`✓ 已添加: ${service.title}`);
    }

    console.log(`\n✅ 成功导入 ${services.length} 条服务数据`);
}

main()
    .catch((e) => {
        console.error('❌ 导入失败:', e.message || e);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
