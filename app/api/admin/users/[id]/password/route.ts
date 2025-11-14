import crypto from 'crypto';

import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireHelper } from '@/lib/auth';
import { createAuditLog, AuditAction } from '@/lib/audit';

const DEFAULT_PASSWORD = '123456';

function hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireHelper(request);
        const { id } = await params;

        const existingUser = await db.user.findUnique({
            where: { id },
        });

        if (!existingUser) {
            return ResponseUtil.error('用户不存在', 404);
        }

        // 重置为默认密码
        const hashedPassword = hashPassword(DEFAULT_PASSWORD);

        await db.user.update({
            where: { id },
            data: {
                password: hashedPassword,
            },
        });

        // 记录审计日志
        await createAuditLog({
            action: AuditAction.USER_RESET_PASSWORD,
            operatorId: user.userId,
            targetId: id,
            targetName: existingUser.name,
            details: `重置了用户密码为默认密码`,
        });

        return ResponseUtil.success({
            message: '密码重置成功',
            defaultPassword: DEFAULT_PASSWORD,
        });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError('重置密码失败', error as Error);
    }
}
