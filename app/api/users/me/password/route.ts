import crypto from 'crypto';

import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireAuth } from '@/lib/auth';

function hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
}

export async function PUT(request: NextRequest) {
    try {
        const currentUser = await requireAuth(request);
        const body = await request.json();

        const { oldPassword, newPassword } = body;

        if (!oldPassword || !newPassword) {
            return ResponseUtil.error('请提供旧密码和新密码', 400);
        }

        if (newPassword.length < 6) {
            return ResponseUtil.error('新密码长度不能少于6位', 400);
        }

        const user = await db.user.findUnique({
            where: { id: currentUser.userId },
        });

        if (!user) {
            return ResponseUtil.clientError(ERROR_MESSAGES.USER_NOT_FOUND, 404);
        }

        // 验证旧密码
        const hashedOldPassword = hashPassword(oldPassword);
        if (user.password !== hashedOldPassword) {
            return ResponseUtil.error('旧密码不正确', 400);
        }

        // 更新密码
        const hashedNewPassword = hashPassword(newPassword);
        await db.user.update({
            where: { id: currentUser.userId },
            data: {
                password: hashedNewPassword,
            },
        });

        return ResponseUtil.success({ message: '密码修改成功' });
    } catch (error) {
        if (error instanceof Error && error.message === 'UNAUTHORIZED') {
            return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
        }
        return ResponseUtil.serverError('修改密码失败', error as Error);
    }
}
