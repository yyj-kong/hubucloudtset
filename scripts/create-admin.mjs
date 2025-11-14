import crypto from 'node:crypto';
import { PrismaClient, Role } from '@prisma/client';
import { createId } from '@paralleldrive/cuid2';

const prisma = new PrismaClient();

function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

async function run() {
    const [usernameArg, passwordArg] = process.argv.slice(2);
    const username = usernameArg || 'admin';
    const password = passwordArg || 'Admin@12345';

    const hashed = hashPassword(password);

    try {
        const existing = await prisma.user.findUnique({ where: { user: username } });
        if (existing) {
            const updated = await prisma.user.update({
                where: { id: existing.id },
                data: { role: Role.ADMIN, password: hashed, name: existing.name || username },
            });
            console.log(`✅ 已将用户 ${updated.user} 提升为管理员，并更新密码。`);
            console.log(`   用户名: ${updated.user}`);
            console.log(`   密码:   ${password}`);
        } else {
            const created = await prisma.user.create({
                data: {
                    id: createId(),
                    user: username,
                    password: hashed,
                    role: Role.ADMIN,
                    name: username,
                    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(username)}`,
                    phone: '未设置',
                    studentId: createId(),
                    major: '未设置',
                    grade: 2024,
                },
            });
            console.log(`✅ 管理员创建成功: ${created.user}`);
            console.log(`   用户名: ${created.user}`);
            console.log(`   密码:   ${password}`);
        }
    } catch (err) {
        console.error('❌ 操作失败:', err?.message || err);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

run();
